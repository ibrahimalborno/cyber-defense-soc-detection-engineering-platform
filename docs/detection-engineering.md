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

MITRE ATT&CK IDs are listed **only where the detection's observable
genuinely matches the technique**. Mappings are a reading aid, not a claim
that the full technique was simulated.

| Detection | Type | Data source | Logic (summary) | ATT&CK | Severity (suggested) |
| --------- | ---- | ----------- | --------------- | ------ | -------------------- |
| Multiple failed logins from one source | Splunk search/alert | Authentication logs (Windows Security / Linux auth) | ≥ [threshold] failed logons for one user/source in a short window | T1110: Brute Force | Medium |
| Successful login after many failures | Splunk search/alert | Authentication logs | Success event following a burst of failures for the same account/source | T1110: Brute Force | High |
| Authentication activity monitoring (reporting search) | Splunk search | Authentication logs | Volume of successes/failures by user, host, source: analyst review, not an alert by itself | - (supporting search; no direct mapping claimed) | Informational |
| Network activity review (reporting search) | Splunk search | Firewall / network logs | Top talkers, new destinations, denied-connection spikes | - (supporting search; no direct mapping claimed) | Informational |
| ICMP sweep / ping sweep pattern | Suricata rule (SID 1000001) | Network traffic (Suricata) | Many ICMP echo requests from one source in a short window | T1018: Remote System Discovery *(partial: network discovery behavior)* | Low |
| Port-scan pattern (many ports, one target) | Suricata rule (SID 1000002) | Network traffic (Suricata) | Threshold of connection attempts to many ports on one host | T1046: Network Service Discovery | Medium |
| Connection to a known-bad / test IOC domain or IP | Suricata rule (SID 1000003) | DNS / connection logs + Suricata | Match against a *lab test* indicator list | T1071: Application Layer Protocol *(only if the traffic is actually C2-like; otherwise treat as a lab mechanics test)* | Medium |

> Thresholds are written as `[threshold]` because the right number depends
> on your lab's baseline. [TODO: record the thresholds you actually chose
> and why.] Publishing someone else's threshold as your tuning is exactly
> the kind of thing this repo avoids.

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
