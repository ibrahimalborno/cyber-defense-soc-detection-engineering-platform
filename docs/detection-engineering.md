# Detection Engineering

## Approach

A detection is a small product: it has a data source, a logic, an owner
(the analyst who triages it, here, me), a severity, and a response. The
lifecycle used in this lab:

1. **Idea**: a behavior worth seeing (usually from ATT&CK, a log review,
   or a "could I even see X?" question).
2. **Data check**: confirm the lab actually collects the events needed.
   No data, no detection: write down the gap instead.
3. **Write**: SPL search or Suricata rule, with comments explaining intent.
4. **Test**: generate the behavior in the lab (against my own systems)
   and confirm it fires.
5. **Tune**: run it against normal lab activity; adjust thresholds and
   exclusions until the noise is manageable.
6. **Operationalize**: schedule it as an alert with a documented response
   (see `siem/splunk/alerts/alert-configurations.md`).

## Detection catalog

| Technique | Detection | Status |
| --- | --- | --- |
| T1018 Remote System Discovery | LAB IDS ICMP Sweep - Many Echo Requests from Single Source · SID 1000001 · icmp-sweep.yml | Lab run 2026-12-23: caught |
| T1046 Network Service Discovery | LAB IDS Possible Port Scan - Many SYN to Single Host · SID 1000002 · port-scan.yml | Lab run 2026-12-23: caught |
| T1046 Network Service Discovery | Slow scan search · local-rules-v2.txt | Lab run 2026-12-23: caught |
| Unmapped · test IP | LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP) · SID 1000003 · test-ip.yml | Lab run 2026-12-23: caught |
| Unmapped · test domain | LAB IDS DNS Query for LAB TEST Domain · SID 1000004 · test-dns.yml | Lab run 2026-12-23: caught |
| Unmapped · policy check | LAB IDS Telnet Connection Attempt (cleartext protocol) · SID 1000005 · telnet.yml | Lab run 2026-12-23: caught |
| Unmapped · exposure check | LAB IDS Inbound SMB Connection Attempt from External · SID 1000006 · inbound-smb.yml | Lab run 2026-12-23: caught |
| T1110 Brute Force | Failed Login Detection · failed-login-detection.spl · failed-logins.yml | Lab run 2026-12-23: caught |
| T1110 Brute Force | Successful logon after failure burst · success-after-failures.spl | Lab run 2026-12-23: caught |
| Unmapped · timing only | Beaconing · beaconing_search.spl | Lab run 2026-12-23: caught |

I use the two reporting searches for context. [Rule notes and next steps](session.md) cover the seven base cases.

## Tuning notes

- Start permissive in *logging*, strict in *alerting*: collect broadly,
  alert narrowly.
- Every exclusion gets a comment: what it excludes, why it's benign *here*,
  and when to revisit it.
- A detection that fires constantly on lab admin activity (e.g. my own
  Nmap scans during the network project) taught the difference between
  "malicious" and "unusual": scans from the management segment during
  documented testing are expected; the same pattern from a user segment
  is not.

[TODO: add your own tuning history: rule/search, what was noisy, what you
changed, what happened. This is prime interview material.]

## Testing detections

- Generate test behavior only against your own lab systems.
- Record test date, generating action, whether the detection fired, and
  time-to-fire in the alert configuration doc.
- For Suricata, validate rule syntax before loading:
  `suricata -T -c /etc/suricata/suricata.yaml` (adjust paths to your install).
- Never test with real malware in this lab. Safe simulators and manual
  actions (failed logins, `nmap` scans of your own hosts, `ping` sweeps)
  cover these detections.

## Detection gaps (honest list)

[TODO: keep a real list. Examples of the *kind* of gap to record:]

- Encrypted traffic limits Suricata content inspection: metadata and
  connection patterns still help.
- Any log source you intended to onboard but haven't yet: name it here
  rather than implying coverage.
