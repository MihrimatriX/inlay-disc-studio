#!/bin/sh
# Three virtual DVD writers, each with a blank DVD+R, offered over iSCSI by tgt (needs root; used by virtual-burner.ps1).
set -e
command -v tgtd >/dev/null || { apt-get update -qq; DEBIAN_FRONTEND=noninteractive apt-get install -y -qq tgt >/dev/null; }
mkdir -p /run/inlay-discs
pgrep tgtd >/dev/null || { tgtd --iscsi portal=0.0.0.0:3260; sleep 1; }
for n in 1 2 3; do
  image=/run/inlay-discs/$n.img
  rm -f "$image"
  tgtimg --op new --device-type cd --type dvd+r --file "$image"
  tgtadm --lld iscsi --mode target --op new --tid $n --targetname iqn.2026-12.test.inlay:dvd$n
  tgtadm --lld iscsi --mode logicalunit --op new --tid $n --lun 1 --device-type cd --backing-store "$image"
  tgtadm --lld iscsi --mode target --op bind --tid $n --initiator-address ALL
done
