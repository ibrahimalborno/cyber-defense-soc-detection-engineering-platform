#!/bin/bash
# Runs the lab searches inside Splunk for one run and saves the results as CSV.
set -u
run=/logs/runs/$1
. "$run.env"   # FROM, TO and the record counts written by report.py
q() { /opt/splunk/bin/splunk search "$1" -auth "admin:$SPLUNK_PASSWORD" -output csv -maxout 0 \
        -earliest_time "$2" -latest_time "$3" 2>/dev/null; }
count() { q "$1 | stats count" "$FROM" "$TO" | tr -d '"\r' | grep -E '^[0-9]+$' | tail -1; }
for _ in $(seq 20); do
  a=$(count 'index=lab sourcetype=linux_secure ("password for labtest" OR "password for labtest2")')
  e=$(count 'index=lab sourcetype=suricata_eve event_type=alert')
  f=$(count 'index=lab sourcetype=suricata_eve event_type=connection_start protocol=tcp')
  [ "${a:-0}" -ge "$AUTH_LINES" ] && [ "${e:-0}" -ge "$ALERTS" ] && [ "${f:-0}" -ge "$CONNECTIONS" ] && break
  sleep 4
done
echo "Splunk received ${a:-0} of $AUTH_LINES login records, ${e:-0} of $ALERTS alerts and ${f:-0} of $CONNECTIONS connections."
while read -r name from to; do
  q "$(cat "$run.$name.spl")" "$from" "$to" > "$run.$name.csv" < /dev/null
done < "$run.searches"
q 'index=lab sourcetype=suricata_eve event_type=alert | rename alert.signature_id AS sid | table _time sid src_ip dest_ip' "$FROM" "$TO" > "$run.alerts.csv"
