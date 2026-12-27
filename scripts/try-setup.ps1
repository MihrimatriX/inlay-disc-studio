# Installs artifacts\InlaySetup-<version>.exe quietly, makes an ISO with the installed Inlay.exe, mounts it, opens its
# menu with the Baslat.exe on the disc, and uninstalls. Needs scripts/make-sample.mjs artifacts/sample/src first.
$ErrorActionPreference = "Stop"
$repo = Split-Path $PSScriptRoot -Parent
$dir = Join-Path $env:LOCALAPPDATA "Programs\Inlay Disc Studio"
$entry = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\InlayDiscStudio"
if (Test-Path $entry) { throw "Inlay is installed on this PC; this script would replace and then remove it" }
$setup = Get-ChildItem "$repo\artifacts\InlaySetup-*.exe" | Sort-Object LastWriteTime | Select-Object -Last 1

function Run([string] $file, [string[]] $arguments) {
    $p = Start-Process $file -ArgumentList $arguments -PassThru -Wait -NoNewWindow
    if ($p.ExitCode -ne 0) { throw "$(Split-Path $file -Leaf) ended with $($p.ExitCode)" }
}

Run $setup.FullName @("--quiet")
"installed: $((Get-ItemProperty $entry).DisplayName) $((Get-ItemProperty $entry).DisplayVersion)"

$iso = Join-Path $repo "artifacts\sample\installed.iso"
$source = (Get-ChildItem "$repo\artifacts\sample\src" -Directory -Filter "Kuzey*").FullName
$env:INLAY_ROOT = Join-Path $repo "artifacts\sample\data"
Run "$dir\Inlay.exe" @("--iso", "`"$iso`"", "--title", "`"Kurulum Denemesi`"", "`"$source`"")

$volume = Mount-DiskImage -ImagePath $iso -PassThru | Get-Volume
try {
    "mounted: $($volume.DriveLetter): $($volume.FileSystemLabel) ($($volume.FileSystem))"
    $menu = node "$repo\scripts\cdp-probe.mjs" "$($volume.DriveLetter):\Baslat.exe" - "{ title: disc.manifest.disc.title, view: [...document.querySelectorAll('.view')].find(v => !v.hidden)?.id }" | Out-String | ConvertFrom-Json
    if ($menu.title -ne "Kurulum Denemesi") { throw "the menu did not open: $($menu | ConvertTo-Json -Compress)" }
    "menu opened: $($menu.title) ($($menu.view))"
}
finally { Dismount-DiskImage -ImagePath $iso | Out-Null }

Run "$dir\Uninstall.exe" @("--uninstall", "--quiet")
for ($i = 0; $i -lt 60 -and ((Test-Path $dir) -or (Test-Path $entry)); $i++) { Start-Sleep 1 }
if ((Test-Path $dir) -or (Test-Path $entry)) { throw "the uninstaller left $dir or its entry in Settings › Apps" }
"uninstalled"
