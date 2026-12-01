#!/usr/bin/env bash
# Test 2: TCP port scan. Suricata SID 1000002. ATT&CK T1046.
# This script generates traffic only inside my own lab, against my own hosts.
# It does not scan anything outside the lab target set below.
# Ready to run. It has not been run yet. Fill in the variables in the session.

set -u

# Fill these in during the session.
TARGET_HOST="[FILL FROM RUN: one lab target IP]"
CONTROL_PORT="[FILL FROM RUN: one open port on the target, e.g. 22]"

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Target: $TARGET_HOST"

echo "Control: one single connect to one port. This should not fire SID 1000002."
nc -vz -w 3 "$TARGET_HOST" "$CONTROL_PORT"

echo "Test: Nmap SYN scan. Enough ports to pass 30 SYNs to the target in 60 seconds."
nmap -sS -Pn "$TARGET_HOST"

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Result: [FILL FROM RUN]"
