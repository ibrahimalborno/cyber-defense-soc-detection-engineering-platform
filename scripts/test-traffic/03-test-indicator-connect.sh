#!/usr/bin/env bash
# Test 3: Outbound connection to test indicator. Suricata SID 1000003.
# This script generates traffic only inside my own lab, plus one connection
# attempt to the documentation address below from a lab host.
# 203.0.113.10 is from TEST-NET-3 (RFC 5737). It is not a real bad IP and
# nothing will answer. The attempt is what the rule looks for.
# Ready to run. It has not been run yet. Fill in the variables in the session.

set -u

# Fill these in during the session if the lab uses a test VM instead.
TEST_INDICATOR="203.0.113.10"
TEST_PORT="[FILL FROM RUN: port to attempt, e.g. 443]"
CONTROL_HOST="[FILL FROM RUN: one normal lab host IP]"
CONTROL_PORT="[FILL FROM RUN: one normal port, e.g. 443]"

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Indicator: $TEST_INDICATOR"

echo "Control: one single connect to a normal lab host. This should not fire SID 1000003."
nc -vz -w 3 "$CONTROL_HOST" "$CONTROL_PORT"

echo "Test: one connect attempt to the test indicator. Watch for the alert, not a connection."
nc -vz -w 3 "$TEST_INDICATOR" "$TEST_PORT"

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Result: [FILL FROM RUN]"
