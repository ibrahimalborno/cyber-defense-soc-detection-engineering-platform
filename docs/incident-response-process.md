# Incident Response Process

## Scope

This process covers incidents in my own lab environment. It follows the
common IR lifecycle (preparation → detection & analysis → containment,
eradication & recovery → post-incident activity), scaled honestly to a
one-student SOC: the goal is consistent, documented handling, not the
appearance of a 24/7 enterprise SOC.

## Phase 1: Preparation

- Playbooks and templates live in this repo *before* they are needed.
- Know your assets: which hosts exist, what they run, what "normal" looks
  like in the SIEM.
- Keep this repo's triage process and contact/ownership notes current.
  In a lab, "ownership" is simple: it's my equipment, my call.

## Phase 2: Detection & Analysis

- Incidents start as alerts (see `alert-triage-process.md`) or as manual
  observations (something odd noticed in logs/dashboards).
- Open an incident report from
  `incident-response/incident-reports/incident-report-template.md` as soon
  as an alert is classified as a plausible true positive.
- Analysis questions:
  - What happened, in a timeline, with log evidence for each step?
  - What is affected (hosts, accounts, data)?
  - Is it still happening?
  - Was a known vulnerability involved? (Check the vuln tracker.)

## Phase 3: Containment, Eradication & Recovery

Scaled to a lab, in order of increasing disruption: use the least
disruptive step that stops the harm:

1. **Contain:** isolate the affected host at the firewall/switch (move it
   to a quarantine segment or block its traffic), disable a compromised
   account, block an offending source at pfSense.
2. **Preserve:** before wiping anything, save the logs/evidence you will
   need for the write-up (sanitized copies; raw data stays local).
3. **Eradicate:** remove the cause: patch the vulnerability, remove the
   unauthorized account/access, correct the misconfiguration.
4. **Recover:** rebuild or restore the host if trust is in doubt (in a
   lab, rebuilding a VM is cheap and often the right answer), return it
   to service, and watch it closely in the SIEM for recurrence.
5. **Verify:** confirm the behavior that triggered the incident no longer
   succeeds, and that normal function is restored.

> In a real organization these steps involve management, legal, and
> communications processes. In this lab they are deliberately technical
> and self-contained: the documentation says which is which.

## Phase 4: Post-Incident Activity

- Finish the incident report while the details are fresh.
- Lessons learned: what detection worked, what was missing, what was slow.
- Create follow-ups as concrete tasks: a new/tuned detection, a log source
  to onboard, a vulnerability to remediate, a playbook edit.
- If the incident exposed a detection gap, record it in
  `docs/detection-engineering.md` under Detection gaps.

## Severity & examples (lab)

| Severity | Lab example | Handling |
| -------- | ----------- | -------- |
| High | Account compromise pattern (failures → success) on a server | Full process; playbook `suspicious-login.md` |
| Medium | Scan pattern from an unexpected segment | Triage + investigation; report if unexplained |
| Low | Isolated IDS informational alert, explained by lab activity | Document disposition at triage; no full report needed |

## Roles

- **Analyst / responder / documenter:** Ibrahim Alborno (all three, it's
  a student lab, and the report template has a field for who did what so
  the habit forms anyway).
