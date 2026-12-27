# Gives this PC three virtual DVD writers with blank DVD+R discs, so burning can be tested without hardware: tgt in WSL
# emulates the drives and Windows' own iSCSI initiator attaches them. Needs administrator rights; used by disc.yml.
param([string] $Distro = "Ubuntu-24.04")
$ErrorActionPreference = "Stop"
$env:WSL_UTF8 = "1"
if ((wsl --list --quiet) -notcontains $Distro) {
    # The list of distributions and the image come from the network, which sometimes answers 503.
    for ($try = 1; $try -le 4; $try++) {
        wsl --install --distribution $Distro --no-launch --web-download
        if ($LASTEXITCODE -eq 0) { break }
        Start-Sleep (15 * $try)
    }
    if ($LASTEXITCODE -ne 0) { throw "WSL could not install $Distro" }
}
# WSL stops a distribution, and tgtd with it, once nothing holds it open.
Start-Process wsl -ArgumentList "-d", $Distro, "-u", "root", "--", "sleep", "infinity" -WindowStyle Hidden
# PowerShell ends what it pipes with CR LF, which sh would take for a command.
Get-Content -Raw (Join-Path $PSScriptRoot "virtual-burner.sh") | wsl -d $Distro -u root -- sh -c "tr -d '\r' > /tmp/burner.sh"
$patch = (wsl -d $Distro -u root -- wslpath -a (Join-Path $PSScriptRoot "virtual-burner.patch").Replace("\", "/")).Trim()
wsl -d $Distro -u root -- sh /tmp/burner.sh $patch
if ($LASTEXITCODE -ne 0) { throw "tgt did not start" }
$address = (wsl -d $Distro -u root -- hostname -I).Trim().Split(" ")[0]

Start-Service MSiSCSI
New-IscsiTargetPortal -TargetPortalAddress $address | Out-Null
Get-IscsiTarget | Where-Object NodeAddress -like "iqn.2026-12.test.inlay:*" | Connect-IscsiTarget | Format-Table TargetNodeAddress, IsConnected
for ($i = 0; $i -lt 30 -and @(Get-CimInstance Win32_CDROMDrive | Where-Object Name -like "*VIRTUAL*").Count -lt 6; $i++) { Start-Sleep 1 }
Get-CimInstance Win32_CDROMDrive | Format-Table Drive, Name, MediaLoaded, Status
