# Alert Triage Process

## Purpose

Triage turns an alert into a decision. This process keeps that decision
consistent, fast, and documented: the same alert should get the same
handling on a tired day as on a fresh one.

## The workflow

### 1. Acknowledge

- Note the alert name, time fired, and your start time.
- Work one alert at a time; don't let a flood silently age out.

### 2. Gather context (5–10 minutes)

Answer these before judging:

- **Who/what:** which host, which user, which source IP?
- **What else:** what other events exist for that host/user ±30 minutes
  in the SIEM? (Authentication + firewall + IDS views together.)
- **Known activity:** is there documented lab work at that time: my own
  scans, updates, backups, testing? Check before escalating your own
  Nmap run into an "incident."
- **History:** has this fired before? How was it dispositioned last time?

### 3. Classify

| Classification | Meaning | Next step |
| -------------- | ------- | --------- |
| True positive | The detected behavior really happened and matters | Investigate (step 4); open an incident report if impact is possible |
| False positive | The detection fired on something that is not the behavior it targets | Tune the detection; document the tuning |
| Benign / expected | The behavior happened but is authorized lab activity | Close with the reason recorded (who/what/when made it expected) |
| Needs more data | Can't decide with current logs | Note the missing data source: that's a detection-engineering task, not a shrug |

### 4. Investigate (for true positives / unclear cases)

- Pivot in the SIEM: same source → other hosts; same host → other users;
  before/after timeline.
- Check the host's exposure: recent Nmap service view and OpenVAS context
  (was there a known, unremediated vulnerability that matches?).
- Review Suricata detail for the involved IPs (other rules fired?).
- Preserve notes as you go: the incident report template is your friend.

### 5. Act & close

- **Escalate:** behavior is malicious or unexplained and the host matters →
  open `incident-response/incident-reports/` report, follow the relevant
  playbook (e.g. `playbooks/suspicious-login.md`).
- **Tune:** the detection needs a threshold/exclusion change → make it,
  note it in the detection doc, link the alert.
- **Close:** record disposition, one-line rationale, and time spent.
  "Closed, no note" is not a disposition.

## Severity guide (lab scale)

| Severity | Examples | Response target (lab) |
| -------- | -------- | --------------------- |
| High | Successful login after a failure burst; detection on a server segment | Same session: investigate now |
| Medium | Port-scan pattern; repeated failures without success | Same day review |
| Low | Single ICMP sweep in a lab full of my own testing | Review in batch; tune if recurring |

*These are lab working targets for one student, not an SLA: label them
that way if you reuse this doc.*

## Quality checks

- Every closed alert has a classification and a reason.
- Every false positive produces either a tuning change or a written
  decision to accept the noise (with a revisit condition).
- Weekly (or per study session) glance at: which detections fired, which
  never fire (broken? or just quiet?), and what went silent (source down?).

## Common triage mistakes

- Judging an alert from the alert alone, with no pivot.
- Forgetting your own testing is the #1 source of "attacks" in a home lab.
- Tuning by deleting a noisy detection instead of narrowing it.
- Writing the report at the end from memory instead of during triage.
