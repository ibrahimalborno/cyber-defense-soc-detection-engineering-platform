#!/bin/bash
# Runs the lab searches inside Splunk for one run and saves the results as CSV.
set -u
run=/logs/runs/$1
. "$run.env"   # FROM, TO, AUTH_LINES, ALERTS written by report.py
q() { /opt/splunk/bin/splunk search "$1" -auth "admin:$SPLUNK_PASSWORD" -output csv -maxout 0 \
        -earliest_time "$FROM" -latest_time "$TO" 2>/dev/null; }
count() { q "$1 | stats count" | tr -d '"\r' | grep -E '^[0-9]+$' | tail -1; }
for _ in $(seq 20); do
  a=$(count 'index=lab sourcetype=linux_secure "password for labtest"')
  e=$(count 'index=lab sourcetype=suricata_eve event_type=alert')
  [ "${a:-0}" -ge "$AUTH_LINES" ] && [ "${e:-0}" -ge "$ALERTS" ] && break
  sleep 4
done
echo "Splunk received ${a:-0} of $AUTH_LINES login records and ${e:-0} of $ALERTS alerts."
q "$(cat "$run.spl")" > "$run.login.csv"
q 'index=lab sourcetype=suricata_eve event_type=alert | rename alert.signature_id AS sid | table _time sid src_ip dest_ip' > "$run.alerts.csv"
