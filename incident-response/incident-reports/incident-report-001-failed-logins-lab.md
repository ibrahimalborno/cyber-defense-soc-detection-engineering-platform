# Incident Report 001: Failed Logins, Lab Exercise

This is a lab exercise report. It is waiting on the Dec 4 run.
I planned the activity myself on my own lab hosts. No result in this
file is real yet. Every result field is marked [FILL FROM RUN].

## Header

- **Incident ID:** IR-[FILL FROM RUN: YYYY-MM-DD-###]
- **Date/time opened:** [FILL FROM RUN: include timezone]
- **Reported by / detected by:** [FILL FROM RUN: alert name or manual observation]
- **Analyst:** Ibrahim Alborno
- **Severity:** [FILL FROM RUN: Medium on failures alone, High if a success followed, per the playbook]
- **Status:** [FILL FROM RUN: Open / Contained / Closed]
- **Lab exercise?** Yes. Simulated/test activity by me, on my own lab.

## Summary

[FILL FROM RUN: 2 to 4 sentences. What happened, what is affected,
what the current state is.]

Planned summary, not a result: I plan to make at least 10 failed login
attempts against a test account from one source host inside 5 minutes,
then one successful login from the same source. I will check if the
Splunk failed-login search and the alerts fire, then work the
suspicious-login playbook.

## Timeline

All times in [FILL FROM RUN: timezone]. Evidence source noted per row.

| Time | Event | Evidence / source |
| ---- | ----- | ----------------- |
| [FILL FROM RUN] | Control: one failed login from the test host | [FILL FROM RUN] |
| [FILL FROM RUN] | Failed login attempts started | [FILL FROM RUN] |
| [FILL FROM RUN] | Failed login attempts ended, count: [FILL FROM RUN] | [FILL FROM RUN] |
| [FILL FROM RUN] | Successful login from the same source | [FILL FROM RUN] |
| [FILL FROM RUN] | Alert fired, or note that it did not | [FILL FROM RUN] |
| [FILL FROM RUN] | Triage started, playbook opened | [FILL FROM RUN] |
| [FILL FROM RUN] | Containment or close-out action | [FILL FROM RUN] |

## Scope / impact

- **Hosts involved:** Test host and target host in my lab. IPs and
  hostnames: [FILL FROM RUN: sanitized values]
- **Accounts involved:** Test account only. Name: [FILL FROM RUN].
  No passwords in this file, ever.
- **Data involved:** [FILL FROM RUN: or "None identified"]
- **Services affected:** [FILL FROM RUN]
- **Planned scope limit:** One source host, one target host, one test
  account, one short window inside 5 minutes for the failures.

## Planned actions

These are the planned steps from test 7 in the test traffic plan and
from `scripts/test-traffic/07-failed-logins.sh`. They are not results.

1. One failed login as the control.
2. At least 10 failed logins against the test account from one source
   inside 5 minutes.
3. One successful login from the same source, right after the failures.
4. Open `authentication-monitoring.spl` and check for the success after
   the failures for the same source and user.
5. Open `network-activity.spl` for context on the source.
6. Work the playbook below and record each step as I do it.

## Playbook that applies

`incident-response/playbooks/suspicious-login.md`

- Step 1: Confirm the alert data. Source, user, host, count, window.
  Check if a success followed. Note brute force shape or spray shape.
- Step 2: Context. Is the source expected. What else did the source do.
  Is the account real, disabled, or made up. Check open findings for
  the target host.
- Step 3: Decide. In this exercise the activity is my own documented
  test, so the expected call is benign/expected if the evidence matches
  the plan. Record it that way only if the run matches: [FILL FROM RUN]
- Step 4: Respond. This step is for a real success from an unexplained
  source. If I practice any part of it, I write down exactly what I did:
  [FILL FROM RUN]
- Step 5: Close out. Finish this report, note tuning follow-ups,
  remove any temporary block I added or write down why it stays.

Related alert content:

- Search: `siem/splunk/searches/failed-login-detection.spl`
  (threshold in the search is 10 or more failures in a 5-minute bin,
  grouped by source)
- Alert 1: Failed login burst, in
  `siem/splunk/alerts/alert-configurations.md`
- Alert 2: Successful logon after failure burst, in the same file.
  [FILL FROM RUN: state if Alert 2 is a saved alert or a manual triage check]

## MITRE ATT&CK mapping

- T1110: Brute Force. The failure burst against one test account is the
  behavior this mapping is based on.
- A success after the failures raises the question of valid account use.
  I will only write that down as a finding if the run evidence supports
  it: [FILL FROM RUN]

## Analysis

[FILL FROM RUN: what the evidence shows, in order. Separate what I know
from log lines from what I infer, and say which is which.]

- Detection(s) that fired: [FILL FROM RUN: names and SIDs if any]
- Control result: [FILL FROM RUN]
- Vulnerability context: [FILL FROM RUN]
- Root cause: [FILL FROM RUN: planned answer is my own test activity,
  but I confirm it from the evidence after the run]

## Actions taken

| Time | Action | By | Result |
| ---- | ------ | -- | ------ |
| [FILL FROM RUN] | [FILL FROM RUN: containment] | [FILL FROM RUN] | [FILL FROM RUN] |
| [FILL FROM RUN] | [FILL FROM RUN: eradication, if any] | [FILL FROM RUN] | [FILL FROM RUN] |
| [FILL FROM RUN] | [FILL FROM RUN: recovery / verification] | [FILL FROM RUN] | [FILL FROM RUN] |

## Lessons learned & follow-ups

- What detected this well: [FILL FROM RUN]
- What was missing or slow: [FILL FROM RUN]
- Follow-up tasks:
  - [ ] [FILL FROM RUN]

## Attachments / references

- Sanitized screenshots: `screenshots/[FILL FROM RUN]`
- Related alert config: `siem/splunk/alerts/alert-configurations.md`
- Related findings record: [FILL FROM RUN]
- Run sheet: `scripts/test-traffic/README.md`
- Script used: `scripts/test-traffic/07-failed-logins.sh`
