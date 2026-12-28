# SOC architecture diagram content

This file lists the nodes and flows for the architecture diagram.
It comes from `docs/soc-architecture.md`. The diagram source is in
`diagrams/soc-architecture.mmd`. A rendered PNG still has to be
captured in a session. Nothing here adds a source that the
architecture doc does not list.

## Nodes

### Log sources

- Firewall logs: pfSense firewall. It generates firewall events.
- Windows auth: Windows endpoints. They generate authentication and
  system events.
- Linux auth: Linux endpoints. They generate authentication and
  system events.
- Suricata EVE: the Suricata sensor. It outputs EVE JSON and alerts.

### Collection path

- Collection: forwarders, syslog, and file inputs. They move logs from
  the sources into the SIEM, with timestamps intact.

### SIEM

- Splunk: indexing, search, dashboards, and scheduled alerts.
  Splunk is the SIEM in this lab.

### Network detection

- Suricata sensor: rule-based IDS inspection of network traffic.
  Its alerts and EVE JSON feed the SIEM.

### Test traffic

- Nmap: generates the test port scan that Suricata watches for.

### Investigation (planned)

- OpenVAS: vulnerability context for a host in an alert. No scan recorded yet.

### Analyst and response

- Analyst: me. I work from the Splunk searches, alerts, and dashboards.
- Triage: the process in `docs/alert-triage-process.md`.
- Incident reports: files in `incident-response/incident-reports/`.
- Playbooks: files in `incident-response/playbooks/`.
- Remediation tracker:
  `vulnerability-assessment/openvas/remediation-tracking.md`.

## Flows

1. Windows endpoints send auth and system logs to collection.
2. Linux endpoints send auth and system logs to collection.
3. pfSense sends firewall logs to collection.
4. Suricata sends EVE JSON and alerts to collection. The architecture
   doc also shows Suricata feeding the SIEM index with the other sources.
5. Collection sends the logs into the Splunk index.
6. Splunk runs searches on the indexed logs.
7. Searches produce alerts.
8. Splunk shows dashboards to the analyst.
9. The analyst does triage when an alert fires.
10. Planned: triage leads to an OpenVAS check when a host needs
    vulnerability context. Nmap only sends the test port scan to the
    network that Suricata watches.
11. Triage and investigation lead to an incident report when the alert
    is worth escalating.
12. Findings and fixes go into the remediation tracker and are tracked
    to closure.

## Notes from the architecture doc

- The SIEM sits on a restricted segment. Its management interface is
  not reachable from general user segments.
- All sources use the same time source. Correlation fails if clocks
  disagree.
- Response is manual. There is no SOAR auto-blocking in this lab.
- This is a student lab. It does not claim 24/7 monitoring.
- The sensor placement matters. I only claim coverage for the segments
  the sensor actually sees: [FILL FROM RUN]
- Retention and index settings: [FILL FROM RUN]
