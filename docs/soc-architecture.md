# SOC Architecture

## Purpose

Describe how logs and alerts flow through the lab SOC: which sources exist,
how they reach the SIEM, where network detection happens, and how an analyst
works with the result. If a component is planned rather than running, this
document says so.

## Components

| Layer | Component | Role |
| ----- | --------- | ---- |
| Sources | Linux login server, Suricata sensor | Generate authentication and IDS events |
| Sources (planned) | Windows endpoints, firewall (pfSense) | Windows and firewall events. Not collected yet |
| Collection | Splunk file inputs | Move logs from sources into the SIEM reliably, with timestamps intact |
| SIEM | Splunk | Indexing, search, dashboards, scheduled alerts |
| Network detection | Suricata | Rule-based IDS inspection; alerts and EVE JSON output feed the SIEM |
| Test traffic | Nmap | Generates the test port scan that the port scan rule is checked against |
| Investigation (planned) | OpenVAS | Vulnerability context for hosts in an alert. No scan recorded yet |
| Response | Playbooks, incident reports, remediation tracker | The human process layer (this repo's `incident-response/`) |

> [TODO: list your actual log sources and collection methods: e.g. which
> forwarders/agents you installed, and which syslog feeds you configured.
> Splunk is the SIEM in this lab. Do not claim a
> source you did not actually onboard.]

## Data flow

```
[Linux]     ──login logs────────┐
[Windows, pfSense] (planned) ───┼──► [SIEM index] ──► searches ──► alerts
[Suricata]  ──EVE JSON/alerts───┘         │
                                          └──► dashboards (analyst view)
Analyst ──► triage (docs/alert-triage-process.md)
        ──► investigation in the SIEM (OpenVAS context is planned)
        ──► incident report + remediation tracking
```

## Design decisions

1. **Centralize first, detect second.** Detections are only as good as the
   data. Onboarding effort went to: correct time sync (NTP everywhere),
   consistent hostnames, and confirming events were searchable end-to-end
   before writing a single alert.
2. **IDS output goes to the SIEM too.** Suricata alerts are far more useful
   next to the firewall and authentication logs for the same host and time
   window than alone on the sensor.
3. **Keep the SIEM on a restricted segment.** The platform sees everything;
   its management interface is not reachable from general user segments.
4. **Retention sized for a lab.** [TODO: state your actual retention /
   index sizing choices.] Acknowledge the trade-off: longer retention
   helps investigations and eats disk.

## Time is a security control

- All sources sync to the same time source; correlation across logs is
  meaningless if clocks disagree by minutes.
- Record the timezone your SIEM displays in, and note it in incident
  reports (timestamps in templates here ask for it explicitly).

## Failure modes to plan for

| Failure | Symptom | Mitigation |
| ------- | ------- | ---------- |
| Forwarder stops | One host goes silent in the SIEM | Heartbeat/last-event dashboard or alert on source silence |
| Sensor placement gap | IDS sees nothing for a segment | Document which segments the sensor actually monitors: honesty over coverage theater |
| Clock drift | Events correlate wrong | NTP on every source; check drift during triage |
| Alert flood | Analyst ignores the queue | Thresholds + tuning (see detection-engineering.md) |

## What this architecture does not do

- It does not claim 24/7 monitoring: this is a student lab, and the docs
  say so. The *process* is SOC-shaped; the staffing is one student.
- It does not automate response (no SOAR auto-blocking). Actions are
  manual and documented, which is the right scope for a lab.
