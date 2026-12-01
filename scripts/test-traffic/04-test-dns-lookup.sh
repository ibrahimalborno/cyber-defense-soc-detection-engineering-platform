#!/usr/bin/env bash
# Test 4: DNS query for test domain. Suricata SID 1000004.
# This script generates traffic only inside my own lab, against my own hosts.
# lab-test-indicator.example uses the reserved .example name. It cannot
# resolve on the real internet. I only need the query to happen where
# Suricata can see the DNS traffic.
# Ready to run. It has not been run yet. Fill in the variables in the session.

set -u

TEST_DOMAIN="lab-test-indicator.example"
CONTROL_DOMAIN="[FILL FROM RUN: one normal name I use in the lab]"
DNS_SERVER="[FILL FROM RUN: lab DNS server IP, or leave blank to use the default resolver]"

echo "Start time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Test host: $(hostname)  Test domain: $TEST_DOMAIN"

echo "Control: one lookup of a normal name. This should not fire SID 1000004."
if [ -n "$DNS_SERVER" ] && [ "${DNS_SERVER#\[}" = "$DNS_SERVER" ]; then
  nslookup "$CONTROL_DOMAIN" "$DNS_SERVER"
else
  nslookup "$CONTROL_DOMAIN"
fi

echo "Test: one lookup of the test domain."
if [ -n "$DNS_SERVER" ] && [ "${DNS_SERVER#\[}" = "$DNS_SERVER" ]; then
  nslookup "$TEST_DOMAIN" "$DNS_SERVER"
else
  nslookup "$TEST_DOMAIN"
fi

echo "End time: $(date '+%Y-%m-%d %H:%M:%S %Z')"
echo "Result: [FILL FROM RUN]"
