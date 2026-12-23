# Analyst review

I keep synthetic training separate from my run evidence. I use the scored exercise to compare an approved maintenance window with a disputed login. I get one point for each collected record and each correct decision. I can download my decisions, notes and campaign outcome. The campaign uses a simulated clock only. The tilted network view is a perspective illustration.

## Rule history

| Revision | Scope | Change | Evidence |
| --- | --- | --- | --- |
| 1 | Suricata SIDs 1000001–1000006 | Original sensor rules | [Lab run](lab-runs/2026-12-23.md), except the port scan rule, which ran as revision 2 |
| 2 | Suricata SID 1000002 | One alert per target per minute | [Lab run](lab-runs/2026-12-23.md) |
| Search | tests/evasion/local-rules-v2.txt | Separate distinct-port search in Splunk | [Lab run](lab-runs/2026-12-23.md) |

I use Git history for individual revisions. I keep the sensor and candidate search separate. I run `python tests/defensive/check.py` with the dependencies listed in the workflow. It checks conversion, grouping and count boundaries on synthetic records and verifies dashboard import. It does not execute SPL or emulate a sensor.

## Live comparison

| Case | Detection | Evidence | Result |
| --- | --- | --- | --- |
| Fast port scan | SID 1000002, revision 2 | [Lab run](lab-runs/2026-12-23.md) | Caught |
| Slow port scan | SID 1000002, revision 2 | [Lab run](lab-runs/2026-12-23.md) | Stayed quiet, as expected |
| Slow port scan | Slow scan search | [Lab run](lab-runs/2026-12-23.md) | Caught |

The original revision did not run in the lab. I did not measure latency.

I save redacted screenshots and reports only after review. I record my decisions here because browser notes are temporary.
