#!/usr/bin/env bash
# Test 5: Telnet attempt. Suricata SID 1000005.
# This script generates traffic only inside my own lab, against my own hosts.
# Nothing needs to be listening on port 23. The rule fires on the SYN.
# Ready to run. It has not been run yet. Fill in the variables in the session.

set -u

TARGET_HOST="[FILL FROM RUN: one lab host IP]"
CONTROL_PORT="[FILL FROM RUN: one normal port on the target, e.g. 22]"

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Target: $TARGET_HOST"

echo "Control: one single connect to a normal port. This should not fire SID 1000005."
nc -vz -w 3 "$TARGET_HOST" "$CONTROL_PORT"

echo "Test: one connect attempt to port 23 on the lab host."
nc -vz -w 3 "$TARGET_HOST" 23

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Result: [FILL FROM RUN]"
