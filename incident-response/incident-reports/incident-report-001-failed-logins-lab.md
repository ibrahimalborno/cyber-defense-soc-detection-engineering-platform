# Incident Report 001: Failed Logins, Lab Exercise

This is a lab exercise report on lab run 20261223-000142. The failed-login
test has run and was caught. The facts below come from
[the run record](../../docs/lab-runs/2026-12-23.md), its
[saved results](../../dashboard/data) and the lab scripts in `lab/`.
Fields marked [ANALYST TO FILL] are not in those records.

## Header

- **Incident ID:** IR-[ANALYST TO FILL: YYYY-MM-DD-###]
- **Date/time opened:** [ANALYST TO FILL: include timezone]
- **Reported by / detected by:** Splunk search "Failed Login Detection",
  run by the lab script after the tests
- **Analyst:** Ibrahim Alborno
- **Severity:** Medium for the failed logins, as recorded in the run
- **Status:** [ANALYST TO FILL: Open / Contained / Closed]
- **Lab exercise?** Yes. Simulated/test activity by me, on my own lab.

## Summary

The lab script made 12 failed SSH logins to a test account on the lab
server from one source host. The Splunk failed-login search reported the
source with 12 failures in one 5-minute block, above its threshold of 10.
A single mistyped password, run first as the normal action, did not set it
off. The activity was scripted and stayed inside a closed container lab on
one computer.

## Timeline

All times in UTC. In US Central time it was the evening of 2026-12-22.
Evidence source noted per row. The run record gives the start and end of the
whole run, not of each login.

| Time | Event | Evidence / source |
| ---- | ----- | ----------------- |
| 2026-12-23 00:01:42 | Lab run started | Run record |
| Exact time not recorded | Control: one failed login from the test host | `lab/net/act.sh`; the run record shows it stayed quiet |
| In the block 00:00:00 to 00:05:00 | 12 failed logins from the test host | `dashboard/data/splunk.csv`. The search shows the start of its 5-minute block, not the time of each login |
| Exact time not recorded | The script then tried one login with the correct password | `lab/net/act.sh`. The saved results do not show whether it succeeded |
| 2026-12-23 00:06:49 | Lab run ended | Run record |
| After the run | Failed-login search reported the source | Run record: Caught, 1 result |
| [ANALYST TO FILL] | Triage started, playbook opened | [ANALYST TO FILL] |
| [ANALYST TO FILL] | Containment or close-out action | [ANALYST TO FILL] |

## Scope / impact

- **Hosts involved:** Test host 10.77.50.5 and lab server 10.77.10.10. Both
  are private lab addresses.
- **Accounts involved:** Test account only. Name: labtest.
  No passwords in this file, ever.
- **Data involved:** [ANALYST TO FILL: or "None identified"]
- **Services affected:** SSH logins on the lab server
- **Scope:** One source host, one target host, one test account, and all 12
  failures inside one 5-minute block.

## Test steps that ran

These come from the `login` test in `lab/net/act.sh`.

1. One failed login as the control.
2. 12 failed logins against the test account from one source.
3. One login with the correct password from the same source, right after the
   failures.

## Review steps

The run record does not show whether these were done.

- [ ] Open `authentication-monitoring.spl` and check for a success after the
      failures for the same source and user.
- [ ] Open `network-activity.spl` for context on the source.
- [ ] Work the playbook below and record each step.

## Playbook that applies

`incident-response/playbooks/suspicious-login.md`

- Step 1: Confirm the alert data. Source, user, host, count, window.
  Check if a success followed. Note brute force shape or spray shape.
- Step 2: Context. Is the source expected. What else did the source do.
  Is the account real, disabled, or made up. Check open findings for
  the target host.
- Step 3: Decide. In this exercise the activity is my own documented
  test, so the expected call is benign/expected if the evidence matches.
  Decision: [ANALYST TO FILL]
- Step 4: Respond. This step is for a real success from an unexplained
  source. If I practice any part of it, I write down exactly what I did:
  [ANALYST TO FILL]
- Step 5: Close out. Finish this report, note tuning follow-ups,
  remove any temporary block I added or write down why it stays.

Related alert content:

- Search: `siem/splunk/searches/failed-login-detection.spl`
  (threshold in the search is 10 or more failures in a 5-minute bin,
  grouped by source)
- Alert 1: Failed login burst, in
  `siem/splunk/alerts/alert-configurations.md`
- Alert 2: Successful logon after failure burst, in the same file. It is
  not saved as a scheduled alert. It is run by hand during triage.

## MITRE ATT&CK mapping

- T1110: Brute Force. The failure burst against one test account is the
  behavior this mapping is based on.
- A success after the failures raises the question of valid account use.
  The saved results do not show a success for this source and account, so it
  is not written down as a finding here. A separate test in the same run
  covered that pattern: 10.77.11.20 logged in at 00:03:46 UTC after 12
  failures, and the "Successful logon after failure burst" search caught it.

## Analysis

- What the records show: one source, 12 failed logins in one 5-minute block,
  and one result from the failed-login search.
- What I infer: [ANALYST TO FILL]
- Detection(s) that fired: Failed Login Detection, a Splunk search. It has
  no SID, because it is not a Suricata rule.
- Control result: Quiet. One failed login did not set off the search.
- Vulnerability context: None recorded. No vulnerability scan is recorded
  for this project.
- Root cause: The lab script's own test activity, not an attack.

## Actions taken

| Time | Action | By | Result |
| ---- | ------ | -- | ------ |
| [ANALYST TO FILL] | [ANALYST TO FILL: containment] | [ANALYST TO FILL] | [ANALYST TO FILL] |
| [ANALYST TO FILL] | [ANALYST TO FILL: eradication, if any] | [ANALYST TO FILL] | [ANALYST TO FILL] |
| [ANALYST TO FILL] | [ANALYST TO FILL: recovery / verification] | [ANALYST TO FILL] | [ANALYST TO FILL] |

## Lessons learned & follow-ups

- What detected this well: The failed-login search counted all 12 failures
  and ignored the single mistyped password.
- What was missing or slow: The search shows the start of its 5-minute block
  instead of the exact first and last login times. The lab did not measure how
  quickly the result appeared.
- Follow-up tasks:
  - [ ] Show the exact first and last login times in the failed-login search.

## Attachments / references

- Sanitized screenshots: [ANALYST TO FILL: or "None"]
- Run record: `docs/lab-runs/2026-12-23.md`
- Related alert config: `siem/splunk/alerts/alert-configurations.md`
- Related findings record: None. No vulnerability scan is recorded.
- Script used: `lab/net/act.sh`, the `login` test
- Run sheet for running it by hand: `scripts/test-traffic/README.md`
