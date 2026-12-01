# Splunk Alert Configurations

How the searches in `../searches/` are operationalized as alerts in this
lab. Values below are the **documented starting configuration pattern**:
record your actual saved values where marked [TODO], and keep this file in
sync when you tune something (an undocumented tuning change is a future
false positive waiting to happen).

## Alert 1: Failed login burst

| Field | Value |
| ----- | ----- |
| Source search | `searches/failed-login-detection.spl` |
| Schedule | Every 5 minutes, over the trailing 10–15 minutes *(starting pattern: [TODO: your actual])* |
| Trigger | Results count > 0 (search already applies its threshold) |
| Severity | Medium (High if a success follows; see Playbook) |
| Throttle / suppress | Suppress repeat alerts for the same `src` for 60 minutes *(starting pattern)* |
| Analyst action | Open `authentication-monitoring.spl`, check for a following success, then follow `incident-response/playbooks/suspicious-login.md` |
| ATT&CK | T1110: Brute Force |

## Alert 2: Successful logon after failure burst

| Field | Value |
| ----- | ----- |
| Source search | Correlation of the two searches: failure burst for a `src`/`user`, then an `EventCode=4624` (or Linux "Accepted") for the same pair shortly after |
| Schedule | Every 5–10 minutes *(starting pattern)* |
| Trigger | Results count > 0 |
| Severity | High |
| Analyst action | Treat as a potential account compromise: `playbooks/suspicious-login.md`, open an incident report |
| ATT&CK | T1110: Brute Force (success stage) |

> [TODO: if you have not built Alert 2 as a separate saved search yet, say
> so here and describe how you check for it manually during triage. An
> honestly manual step beats a documented-but-nonexistent alert.]

## Reporting searches (not alerts)

| Search | Use | Suggested cadence |
| ------ | --- | ----------------- |
| `authentication-monitoring.spl` | Triage context + baseline review | Open during triage; skim per study session |
| `network-activity.spl` | Triage context + top-talker review | Open during triage; skim per study session |

Alerting on reporting searches is an anti-pattern in this lab: they exist
to give context, and their "results" are not, by themselves, suspicious.

## Alert hygiene rules used here

1. Every alert has: an owner (me), a severity, and a written next step.
   An alert with no next step gets deleted or demoted to a report.
2. Threshold changes are committed to git with the reason in the commit
   message ("raised failed-login threshold 5→10: backup service account
   noise on LAB-HOST-01" style: specific beats vague).
3. If an alert is disabled for testing, that fact is written here with a
   re-enable date. Silent disabled alerts are how SOCs die.
4. Test each alert after any change using the lab's safe test actions
   (repeated failed logins on a test account, etc.) and record the test
   in the tuning notes of `docs/detection-engineering.md`.

## Notification

In this lab, alerts surface in the Splunk UI / triggered-alerts view
during study sessions. [TODO: state if you configured email or another
notification, and to where, without committing any real email password
or webhook secret, obviously.]
