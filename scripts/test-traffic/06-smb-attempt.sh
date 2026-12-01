#!/usr/bin/env bash
# Test 6: Inbound SMB attempt. Suricata SID 1000006.
# This script generates traffic only inside my own lab, against my own hosts.
# The rule as written needs a source outside HOME_NET. If the lab has no
# outside segment, I will write down that this rule could not be tested as
# written instead of changing the test quietly.
# Ready to run. It has not been run yet. Fill in the variables in the session.

set -u

TARGET_HOST="[FILL FROM RUN: one lab host IP]"
CONTROL_PORT="[FILL FROM RUN: one normal port on the target, e.g. 22]"
SOURCE_NOTE="[FILL FROM RUN: where this test host sits, inside or outside HOME_NET]"

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Target: $TARGET_HOST  Source position: $SOURCE_NOTE"

echo "Control: one single connect to a normal port. This should not fire SID 1000006."
nc -vz -w 3 "$TARGET_HOST" "$CONTROL_PORT"

echo "Test: one connect attempt to TCP 445 on the lab host."
nc -vz -w 3 "$TARGET_HOST" 445

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Result, or note that it could not be tested as written: [FILL FROM RUN]"
