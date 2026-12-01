#!/usr/bin/env bash
# Test 1: ICMP ping sweep. Suricata SID 1000001. ATT&CK T1018.
# This script generates traffic only inside my own lab, against my own hosts.
# It does not scan or ping anything outside the lab subnet set below.
# Ready to run. It has not been run yet. Fill in the variables in the session.

set -u

# Fill these in during the session. Do not guess them ahead of time.
LAB_SUBNET_PREFIX="[FILL FROM RUN: first three octets of lab subnet, e.g. 192.168.10]"
CONTROL_HOST="[FILL FROM RUN: one lab host IP]"
SWEEP_FIRST=1
SWEEP_LAST=25

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Target range: ${LAB_SUBNET_PREFIX}.${SWEEP_FIRST}-${SWEEP_LAST}"

echo "Control: one single ping to one host. This should not fire SID 1000001."
ping -c 1 "$CONTROL_HOST"

echo "Test: ping sweep. More than 20 hosts in under 60 seconds."
for i in $(seq "$SWEEP_FIRST" "$SWEEP_LAST"); do
  ping -c 1 -W 1 "${LAB_SUBNET_PREFIX}.${i}" >/dev/null 2>&1 &
done
wait

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Note which rule version fired, SID 1000001 or the internal variant SID 1000011: [FILL FROM RUN]"
