# My lab session

I keep the SIEM private. I share sanitized copies only. I use a separate folder for each case. The latest run is in [lab-runs/2026-12-23.md](lab-runs/2026-12-23.md). The [first run](lab-runs/2026-12-22.md) covered seven of the ten tests.

## 1. Configuration

I check that Suricata accepts every rule with `suricata -T`. I check that Splunk received every alert before I trust a quiet result. I keep the sensor clock in UTC, so both tools show the same time. In another network, I first set HOME_NET, the index, the sourcetype and the field names to match it.

## 2. Base cases

I use approved saved telemetry in a separate index for replay. I label replay separately from live observations. For each case I record the source, UTC range, action, original record, alert or absence, screenshot, verdict and next step. I check ingestion and rule scope before treating silence as a finding. I record an unavailable outside segment as a limitation. I use raw authentication timestamps because the login search buckets time before calculating first and last seen.

### LAB IDS ICMP Sweep - Many Echo Requests from Single Source · SID 1000001

External echo requests to my lab, grouped by source. The filter uses 20 requests in 60 seconds. I compare the destination list with my monitoring schedule. I document repeated checks separately from discovery across hosts.

### LAB IDS Possible Port Scan - Many SYN to Single Host · SID 1000002

External TCP SYN packets to one lab host. The filter uses 30 packets in 60 seconds. It counts packets, not distinct ports. I group by source and check the ports and scheduled maintenance. I review replies and document any unexpected access.

### LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP) · SID 1000003

A lab host sends TCP traffic to 203.0.113.10, a documentation address. I check the source host and whether the firewall allowed the attempt. I record the attempt separately from a completed session.

### LAB IDS DNS Query for LAB TEST Domain · SID 1000004

A DNS query from my lab contains lab-test-indicator.example, ignoring case. I compare the full query with my test name and check the resolver. I save the query and response together.

### LAB IDS Telnet Connection Attempt (cleartext protocol) · SID 1000005

A lab host sends a TCP SYN to another lab address on port 23. I check the client, destination and any reply. I check for a legacy service and record why it is needed.

### LAB IDS Inbound SMB Connection Attempt from External · SID 1000006

An external source sends a TCP SYN to a lab address on port 445. I confirm the network boundary and look for a firewall decision. I review exposure and escalate unexpected access.

### Failed Login Detection · failed-login-detection.spl

At least 10 failures from one source in a five-minute bucket, across accounts. I look for a later success for the same user and source in the raw events. I follow the suspicious login playbook and record my verdict.

### Evidence order

1. Port scan · I review incoming SYN events for one destination. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
2. Failed logins · I review a batch of failed authentication records. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
3. Ping sweep · I review echo requests from one source. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
4. Test IP · I check an outbound TCP attempt to the test address. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
5. DNS indicator · I check a query containing the test domain. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
6. Telnet · I check an internal SYN to TCP port 23. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
7. SMB · I check a SYN from the outside lab segment to TCP port 445. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
8. Login after failures · I look for a successful login after many failures for the same account. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
9. Beaconing · I measure how regular the gaps between connections are. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)
10. Slow port scan · I count different ports over five minutes. Evidence and verdict in the [2026-12-23 run](lab-runs/2026-12-23.md)

## 3. Timing and tuning

I follow the [offline comparison](../tests/evasion/evasion-test-plan.md) in order. I keep the original revision, candidate search, sample labels, time ranges, output and false positives together.

## 4. Beaconing

I use the [regular fixture, then the random control](../detections/beaconing/beaconing.md). I keep the search, input labels, interval counts, mean, spread and decision. I review live connection records separately and document any missing fields.

## 5. Closeout

I complete the failed-login incident report and link each case to its evidence. I redact names, addresses, account identifiers, tokens and screenshots by hand after using the log sanitizer. I replace only the corresponding demo slots and update the coverage status in both files after review.

## Saved-event review commands

I check the configuration and time picker first. I run each line separately in Splunk on my saved events. I use the failed-login search body for the authentication case. I record an empty result as well as any match.

```spl
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE "alert.signature_id"=1000002
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE (EventCode=4625 OR "Failed password" OR action=failure OR status=failure) | bin _time span=5m | stats count AS failed_attempts BY _time src | where failed_attempts >= 10
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE "alert.signature_id"=1000001
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE "alert.signature_id"=1000003
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE "alert.signature_id"=1000004
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE "alert.signature_id"=1000005
index=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE "alert.signature_id"=1000006
```

I compare the original sensor record with the indexed event, then save a sanitized excerpt and screenshot. For authentication I compare the source and raw event times with the five-minute bucket.
