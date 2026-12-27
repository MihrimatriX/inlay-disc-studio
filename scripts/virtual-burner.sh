#!/bin/sh
# Three virtual DVD writers, each with a blank DVD+R, offered over iSCSI by tgt with virtual-burner.patch (needs root;
# used by virtual-burner.ps1). The log, $discs/tgtd.log, has every command Windows sent.
# Usage: virtual-burner.sh <path of virtual-burner.patch>
set -e
patch=$1 discs=/run/inlay-discs version=1.0.95
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq --no-install-recommends gcc make libc6-dev patch curl ca-certificates >/dev/null
rm -rf /tmp/tgt && mkdir -p /tmp/tgt "$discs"
curl -fsSL "https://github.com/fujita/tgt/archive/refs/tags/v$version.tar.gz" -o /tmp/tgt/tgt.tar.gz
echo "3584370a7e983404cac7782c6d35f36c75f01498fd2c5d01b3b5f74e66928b90  /tmp/tgt/tgt.tar.gz" | sha256sum -c -
tar xzf /tmp/tgt/tgt.tar.gz -C /tmp/tgt
cd "/tmp/tgt/tgt-$version"
tr -d '\r' < "$patch" | patch -p1
make -s -j4 programs
PATH=$PWD/usr:$PATH
setsid tgtd -f --iscsi portal=0.0.0.0:3260 > "$discs/tgtd.log" 2>&1 &
sleep 1
for n in 1 2 3 4 5 6; do
  image=$discs/$n.img
  rm -f "$image"
  tgtimg --op new --device-type cd --type dvd+r --file "$image"
  tgtadm --lld iscsi --mode target --op new --tid $n --targetname iqn.2026-12.test.inlay:dvd$n
  tgtadm --lld iscsi --mode logicalunit --op new --tid $n --lun 1 --device-type cd --backing-store "$image"
  tgtadm --lld iscsi --mode target --op bind --tid $n --initiator-address ALL
done
