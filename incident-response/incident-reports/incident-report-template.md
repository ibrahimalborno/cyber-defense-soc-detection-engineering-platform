# Incident Report: Template

Copy this file for each incident: `IR-YYYY-MM-DD-###.md`. Write it during
the response, not from memory afterwards. Sanitize before committing
anywhere public: hostnames/IPs of anything you don't own outright, no
credentials, no raw personal data.

> This template has never been pre-filled with a fictional incident in
> this repository, on purpose. If you complete one from a lab exercise,
> label it clearly: **"Lab exercise: simulated/test activity."**

---

## Header

- **Incident ID:** IR-[TODO: YYYY-MM-DD-###]
- **Date/time opened:** [TODO: include timezone]
- **Reported by / detected by:** [TODO: alert name, dashboard, manual observation]
- **Analyst:** Ibrahim Alborno
- **Severity:** [TODO: High / Medium / Low; per docs/incident-response-process.md]
- **Status:** [TODO: Open / Contained / Closed]
- **Lab exercise?** [TODO: Yes (simulated/test) / No]

## Summary

[TODO: 2–4 sentences. What happened, what is affected, what is the current
state. Write this so a reader gets the point in 20 seconds.]

## Timeline

All times in [TODO: timezone]. Evidence source noted per row (SIEM search,
Suricata alert, firewall log, etc.).

| Time | Event | Evidence / source |
| ---- | ----- | ----------------- |
| [TODO] | [TODO: first observed activity] | [TODO] |
| [TODO] | [TODO: alert fired] | [TODO] |
| [TODO] | [TODO: triage started] | [TODO] |
| [TODO] | [TODO: containment action] | [TODO] |

## Scope / impact

- **Hosts involved:** [TODO: sanitized]
- **Accounts involved:** [TODO: no passwords, ever]
- **Data involved:** [TODO: or "None identified"]
- **Services affected:** [TODO]

## Analysis

[TODO: What the evidence shows, in order. Separate what you *know*
(log line, timestamp) from what you *infer* (likely explanation), and say
which is which. Note the ATT&CK mapping only if the evidence supports it.]

- Detection(s) that fired: [TODO: names/SIDs]
- Vulnerability context (from vuln tracker, if any): [TODO]
- Root cause (if determined): [TODO: or "Undetermined"; that's a valid answer]

## Actions taken

| Time | Action | By | Result |
| ---- | ------ | -- | ------ |
| [TODO] | [TODO: containment] | | [TODO] |
| [TODO] | [TODO: eradication] | | [TODO] |
| [TODO] | [TODO: recovery / verification] | | [TODO] |

## Lessons learned & follow-ups

- What detected this well: [TODO]
- What was missing or slow: [TODO]
- Follow-up tasks (detection to add/tune, vuln to remediate, doc to fix):
  - [ ] [TODO]

## Attachments / references

- Sanitized screenshots: `screenshots/[TODO]`
- Related alert config: [TODO]
- Related findings record: [TODO]

## Campaign exercise only

I label this report as simulated and keep it separate from live evidence.

- Stage and decision (Detected / Missed / Stopped) [FILL FROM SIMULATION]
- Time from start to first detection [FILL FROM SIMULATION]
- Host isolation and exfiltration outcome [FILL FROM SIMULATION]
