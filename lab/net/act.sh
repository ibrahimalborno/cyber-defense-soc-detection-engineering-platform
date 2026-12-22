#!/bin/bash
# Runs one test, or its normal control, and records when it happened.
# usage: act.sh RUN_ID CASE control|test|both
# Same actions as scripts/test-traffic, with this lab's addresses filled in.
set -u
run=$1 case=$2 kind=$3
S=10.77.10.10
if [ "$kind" = both ]; then   # slow cases run side by side to save time
  "$0" "$run" "$case" control & "$0" "$run" "$case" test & wait; exit
fi
tcp() { nc -z -w 2 "$1" "$2" || true; }
login() {   # password, account
  sshpass -p "$1" ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR \
    -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 "${2:-labtest}@$S" true || true
}
if [ "$case$kind" = logintest ] || [ "$case" = slowscan ]; then
  # These searches count in fixed 5-minute blocks. Start early enough to fit in one.
  left=$((300 - $(date +%s) % 300)); [ $left -lt 90 ] && sleep $((left + 1))
fi
start=$(date -u +%s.%N)
case "$case-$kind" in
  sweep-control)  ping -c 1 -W 1 $S ;;
  sweep-test)     for i in $(seq 1 25); do ping -c 1 -W 1 10.77.10.$i & done; wait ;;
  scan-control)   tcp $S 22 ;;
  scan-test)      nmap -sS -Pn -n $S ;;
  ip-control)     tcp $S 22 ;;
  ip-test)        tcp 203.0.113.10 443 ;;
  dns-control)    nslookup web.lab.example $S ;;
  dns-test)       nslookup lab-test-indicator.example $S ;;
  telnet-control) tcp $S 22 ;;
  telnet-test)    tcp $S 23 ;;
  smb-control)    tcp $S 22 ;;
  smb-test)       tcp $S 445 ;;
  login-control)  login wrong-password ;;
  login-test)     for _ in $(seq 12); do login wrong-password; done; login "$LAB_PASSWORD" ;;
  success-control) login wrong-password labtest2; login "$LAB_PASSWORD" labtest2 ;;
  success-test)    for _ in $(seq 12); do login wrong-password labtest2; done; login "$LAB_PASSWORD" labtest2 ;;
  beacon-control)  for _ in $(seq 11); do nc -z -w 1 203.0.113.30 443; sleep $((RANDOM % 15 + 2)); done ;;
  beacon-test)     for _ in $(seq 11); do nc -z -w 1 203.0.113.20 443; sleep 9; done ;;
  # The router answers here. Suricata would see traffic to the workstation twice.
  slowscan-control) for _ in $(seq 24); do nc -z -w 1 10.77.10.2 8001; sleep 2.5; done ;;
  slowscan-test)   for p in $(seq 8001 8024); do nc -z -w 1 $S "$p"; sleep 2.5; done ;;
  *) echo "Unknown case $case $kind" >&2; exit 2 ;;
esac > /dev/null 2>&1
sleep 2
printf '{"case":"%s","kind":"%s","host":"%s","start":%s,"end":%s}\n' \
  "$case" "$kind" "$(hostname -I | tr -d ' ')" "$start" "$(date -u +%s.%N)" >> "/logs/runs/$run.jsonl"
