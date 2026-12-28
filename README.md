# Cyber Defense & SOC Detection Engineering Platform

A security operations (SOC) lab for centralized log monitoring and
detection engineering: logs are collected into a SIEM (Splunk / Elastic),
network intrusions are detected with Suricata rules and alerts, Nmap
generates the test port scan, and incidents are documented with a
consistent response process.

> **Author:** Ibrahim Alborno, Computer Science student, University of
> Missouri–Kansas City (BS Computer Science, Dec 2025; MS Computer Science
> in progress).
>
> **Purpose:** Educational portfolio project documenting how a small SOC
> pipeline is designed: collect → detect → triage → investigate → document.

---

## Status

This project was designed and built in a home lab environment. It covers
centralized log monitoring with Splunk and Elastic as the SIEM layer,
Suricata IDS detection rules and alerts, and a test port scan generated
with Nmap. Vulnerability scanning with OpenVAS is planned, with no scan
recorded yet. This repository documents the design, the detection
content, and the alert triage and incident response process. Templates
for findings and incident reports are included, and example values are
labeled as examples.

---

## Overview

Building a network (see the companion Enterprise Network & Cloud Security
Architecture lab) is only half the problem. The other half is *seeing* what
happens on it: failed logins, port scans, suspicious connections, and known
vulnerabilities, and having a repeatable process for deciding what matters.

This project builds that visibility layer as a small SOC platform:

1. **Collect**: endpoint, firewall, and network logs are centralized in a
   SIEM instead of living on individual machines.
2. **Detect**: Suricata rules watch network traffic; SIEM searches watch
   the logs. Detections are mapped to MITRE ATT&CK where a mapping is
   genuinely supported.
3. **Triage**: alerts follow a documented triage process so "an alert
   fired" becomes a decision: false positive, expected lab noise, or a
   real incident worth escalating.
4. **Investigate**: SIEM searches and Suricata detail show what else a
   system involved in an alert did. Vulnerability checks with OpenVAS are
   planned.
5. **Document**: incidents are written up with a standard template and
   tracked to closure, with remediation tracked separately.

## Objectives

1. Centralize logs from multiple sources into one searchable SIEM.
2. Write and tune network detection rules in Suricata.
3. Build SIEM searches and alert configurations for common detections
   (authentication abuse, suspicious network activity).
4. Practice a structured alert triage workflow.
5. Generate a test port scan with Nmap to check the port scan detection.
   Planned: add vulnerability scanning with OpenVAS and track remediation.
6. Document incidents with a consistent report format and playbooks.
7. Record lessons learned honestly, including false positives and tuning.

## Tools & Technologies

| Category | Tools |
| -------- | ----- |
| SIEM / log platform | Splunk, Elastic |
| Network IDS | Suricata |
| Test traffic | Nmap (generates the test port scan) |
| Log sources | Firewall logs, Windows/Linux authentication logs, Suricata EVE JSON |
| Frameworks | MITRE ATT&CK (for detection mapping where supported) |
| Scripting | Python (log sanitizer utility in `scripts/`) |
| Documentation | Markdown (runbooks, playbooks, incident templates) |

Planned, no scan recorded yet: vulnerability scanning with OpenVAS (Greenbone).

## Architecture

- Architecture diagram: [`diagrams/soc-architecture.mmd`](diagrams/soc-architecture.mmd)
  *Architecture diagram.*
- Full design: [`docs/soc-architecture.md`](docs/soc-architecture.md)

### Pipeline (conceptual)

Endpoints, firewall, and Suricata feed log collection (forwarders / syslog /
files) into the SIEM, whose searches and alerts drive analyst triage;
triage leads to investigation in the SIEM and/or an incident report,
with remediation tracked to closure. *Conceptual sketch only. The log
sources in this lab are listed in `docs/soc-architecture.md`.*

## Detection Engineering

All ten detections below caught their test in [one lab run on 2026-12-23](docs/lab-runs/2026-12-23.md). Each test ran once in a closed lab on one PC, so this is not a general detection rate.

| Detection | Source | Sigma |
| --- | --- | --- |
| LAB IDS ICMP Sweep - Many Echo Requests from Single Source | SID 1000001 | [icmp-sweep.yml](detections/sigma/icmp-sweep.yml) |
| LAB IDS Possible Port Scan - Many SYN to Single Host | SID 1000002 | [port-scan.yml](detections/sigma/port-scan.yml) |
| LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP) | SID 1000003 | [test-ip.yml](detections/sigma/test-ip.yml) |
| LAB IDS DNS Query for LAB TEST Domain | SID 1000004 | [test-dns.yml](detections/sigma/test-dns.yml) |
| LAB IDS Telnet Connection Attempt (cleartext protocol) | SID 1000005 | [telnet.yml](detections/sigma/telnet.yml) |
| LAB IDS Inbound SMB Connection Attempt from External | SID 1000006 | [inbound-smb.yml](detections/sigma/inbound-smb.yml) |
| Failed Login Detection | failed-login-detection.spl | [failed-logins.yml](detections/sigma/failed-logins.yml) |
| Successful logon after failure burst | success-after-failures.spl | |
| Beaconing | beaconing_search.spl | |
| Slow scan search | local-rules-v2.txt | |

### Sigma
I wrote [seven Sigma files](detections/sigma/README.md). I keep the packet fields and the login fields separate.

### Evasion and tuning
A slow port scan stays under the limit of the port scan rule. I wrote a [second search](tests/evasion/evasion-test-plan.md) for it and tested both in the lab.

### Beaconing
I wrote [beaconing_search.spl](detections/beaconing/beaconing.md). I compare regular and irregular event times for each pair of hosts.

### SOC dashboard
I use [my SOC dashboard](dashboard/dashboard.md) to review Suricata alerts and Splunk results from one live run. I regenerate the dashboard and the website together after I review the evidence.

### Coverage
I track each detection in [my coverage map](docs/attack-coverage.md). I leave indicators unmapped when they cannot identify a technique.

I use these supporting entries during review:

- Authentication Monitoring · authentication-monitoring.spl
- Network Activity Review · network-activity.spl

[Project page](site/index.html) · [GitHub](https://github.com/ibrahimalborno/cyber-defense-soc-detection-engineering-platform) · [Session checklist](docs/session.md)

Detection content in this repo is written to be read and reused:

- **SIEM searches**: `siem/splunk/searches/` contains Splunk SPL searches
  for failed-login detection, authentication monitoring, and network
  activity review. Each file comments its index/sourcetype at
  the top; the values shown are samples, set per environment.
- **Alert configurations**: `siem/splunk/alerts/alert-configurations.md`
  documents how the searches become scheduled alerts (schedule, threshold,
  severity, and what the analyst should do).
- **Suricata rules**: `ids/suricata/rules/local.rules` contains harmless,
  documented lab rules (SIDs 1000001–1000006) aimed at lab visibility: scans,
  ICMP sweeps, and suspicious connection patterns. Rule-by-rule notes are
  in `ids/suricata/rules/rule-documentation.md`.
- **Detection catalog**: `docs/detection-engineering.md` lists the
  detections, their data sources, and MITRE ATT&CK technique IDs **only
  where the mapping is genuinely supported** (e.g. brute force → T1110).

## Alert Triage Process (summary)

1. **Acknowledge** the alert and note the time.
2. **Contextualize:** what host/user, what else happened around that time
   in the SIEM, is this a known lab activity?
3. **Classify:** true positive / false positive / benign-but-noisy.
4. **Investigate** if needed: pivot in the SIEM and review Suricata
   detail. OpenVAS context for the host is planned.
5. **Act:** escalate to an incident report, tune the detection, or close
   with a documented reason.

Full process: [`docs/alert-triage-process.md`](docs/alert-triage-process.md).
Playbook example: [`incident-response/playbooks/suspicious-login.md`](incident-response/playbooks/suspicious-login.md).

## Vulnerability Management (planned)

No OpenVAS scan is recorded for this project yet. The process and blank
templates are ready for when one is.

- OpenVAS scans will be used to *investigate and prioritize*, not to
  generate vanity counts.
- Findings will be recorded with the template in
  `vulnerability-assessment/openvas/findings-template.md` and tracked to
  remediation in `remediation-tracking.md`.
- Process: [`docs/vulnerability-management.md`](docs/vulnerability-management.md).

> No findings are pre-filled anywhere in this repo. The templates will
> be completed from sanitized scan output.

## Incident Response

- Process overview: [`docs/incident-response-process.md`](docs/incident-response-process.md)
  (preparation, detection & analysis, containment/eradication/recovery,
  lessons learned, aligned to common IR lifecycle models).
- Report template: [`incident-response/incident-reports/incident-report-template.md`](incident-response/incident-reports/incident-report-template.md)
- Playbook: [`incident-response/playbooks/suspicious-login.md`](incident-response/playbooks/suspicious-login.md)

## Utilities

```bash
# Redact IPv4/IPv6 addresses and email addresses from a log before sharing it
python3 scripts/log-sanitizer.py raw.log -o sanitized.log
```

The sanitizer replaces IPs with `[REDACTED-IP]` and emails with
`[REDACTED-EMAIL]` (customizable), and prints a count of what it changed.
Always eyeball sanitized output before publishing it anyway.

## Security Considerations

- **The SIEM is a high-value target:** it concentrates logs from
  everything. Restrict its admin interface, use strong unique credentials,
  and keep it patched: in this lab it sits on a restricted segment.
- **Lab safety:** detection testing happens only against systems I own in
  an isolated lab. Suricata rules here are written for *detection*, and
  the example detections are defensive in nature.
- **Sanitization before sharing:** raw logs, scan outputs, and pcaps are
  gitignored; anything committed is a template, a rule, or sanitized.
- **Tuning is security work:** an alert nobody reads is worse than no
  alert: false-positive tuning is documented, not hidden.

## Challenges & Lessons Learned

Full write-up: [`docs/lessons-learned.md`](docs/lessons-learned.md).
Highlights:

- Getting logs *in* is easy; getting them in with correct timestamps,
  hostnames, and field extraction is the real work.
- A detection is not done when it fires: it's done when it fires on the
  bad thing, stays quiet for the normal thing, and an analyst knows what
  to do next.
- MITRE ATT&CK mapping is useful only when it's honest: map what the
  detection actually sees, not what sounds impressive.
- Documentation during triage feels slow and pays for itself the first
  time the same alert fires twice.

Specific tuning problems, noisy rules, and false positives from the lab
work are recorded in [`docs/lessons-learned.md`](docs/lessons-learned.md).

## Future Improvements

- Run a first OpenVAS scan of the lab and record sanitized findings.
- Forward pfSense logs from the companion network lab into this SIEM and
  document the integration end-to-end.
- Add dashboards for authentication trends and top talkers, with sanitized
  screenshots.
- Practice a full tabletop incident using the playbooks and write it up
  (clearly labeled as a lab exercise).

## Repository Structure

```
cyber-defense-soc-detection-engineering-platform/
├── README.md
├── detections/
├── tests/
├── site/
├── LICENSE
├── docs/
│   ├── soc-architecture.md
│   ├── detection-engineering.md
│   ├── alert-triage-process.md
│   ├── vulnerability-management.md
│   ├── incident-response-process.md
│   └── lessons-learned.md
├── siem/splunk/
│   ├── searches/            (4 .spl searches)
│   └── alerts/alert-configurations.md
├── ids/suricata/rules/
│   ├── local.rules
│   └── rule-documentation.md
├── vulnerability-assessment/openvas/
│   ├── findings-template.md
│   └── remediation-tracking.md
├── incident-response/
│   ├── incident-reports/incident-report-template.md
│   └── playbooks/suspicious-login.md
├── scripts/
│   └── log-sanitizer.py
├── diagrams/          (architecture diagrams)
└── .gitignore
```

## Related Project

This repository is one of a matched set of three:

- **Repo 1: Enterprise Network & Cloud Security Architecture** ([enterprise-network-cloud-security-lab](https://github.com/ibrahimalborno/enterprise-network-cloud-security-lab)): builds and secures on-prem-style infrastructure (segmentation, firewall policy, VPN, cloud networking).
- **Repo 2: this repo, Cyber Defense & SOC Detection Engineering Platform** ([cyber-defense-soc-detection-engineering-platform](https://github.com/ibrahimalborno/cyber-defense-soc-detection-engineering-platform)): monitors and defends that kind of infrastructure (SIEM monitoring, IDS detection, incident response).
- **Repo 3: Enterprise Hybrid Cloud Security Engineering Lab** ([hybrid-cloud-security-engineering](https://github.com/ibrahimalborno/hybrid-cloud-security-engineering)): extends the same approach into hybrid AWS + Azure cloud with IaC and DevSecOps (Terraform, Ansible, GitHub Actions), the flagship of the set.

Together they show the full arc: build the infrastructure, detect on it, then rebuild and secure it in hybrid cloud.

## Browser exercises

I open [the project page](site/index.html) locally. I use [synthetic cases](docs/browser-lab.md) to compare detection decisions and practice isolation. I keep the simulated report separate from [live evidence](docs/session.md).

I run `python scripts/sync-site.py` after changing the rules or searches. I run `python scripts/sync-site.py --check` to check the generated content without writing it.

## Analyst workspace

I use the [browser exercise](site/index.html#simulation) for synthetic triage and the [live dashboard](dashboard/index.html) for imported records. I track [rule history, evidence and review decisions](docs/analyst-review.md). My [automated checks](.github/workflows/detections.yml) use temporary records only.
