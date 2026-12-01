#!/usr/bin/env bash
# Test 7: Failed logins. Splunk failed-login search. ATT&CK T1110.
# This script generates traffic only inside my own lab, against my own hosts.
# It uses a test account only. I do not use a real account I depend on.
# Ready to run. It has not been run yet. Fill in the variables in the session.
#
# I run the failed attempts by hand at the login prompt or with the SSH
# command below so I can stop at any point. I do not store a password
# in this script.

set -u

TARGET_HOST="[FILL FROM RUN: lab host IP with SSH or a login prompt]"
TEST_ACCOUNT="[FILL FROM RUN: test account name only, no password]"

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Target: $TARGET_HOST  Account: $TEST_ACCOUNT"

echo "Control: one failed login only. This should not reach the search threshold."
echo "Run this once and type a wrong password for the test account:"
echo "  ssh ${TEST_ACCOUNT}@${TARGET_HOST}"
read -r -p "Press Enter after the one control attempt is done: " _

echo "Test: at least 10 failed logins from this one source inside 5 minutes."
echo "Run this 10 times in a row and type a wrong password each time:"
echo "  ssh ${TEST_ACCOUNT}@${TARGET_HOST}"
read -r -p "Press Enter after the 10 failed attempts are done: " _

echo "Then: one successful login from this same source, right after the failures."
echo "Run this once and type the correct password for the test account:"
echo "  ssh ${TEST_ACCOUNT}@${TARGET_HOST}"
read -r -p "Press Enter after the successful login is done: " _

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Result: [FILL FROM RUN]"
echo "Next: open authentication-monitoring.spl and network-activity.spl for test 8 in the run sheet."
