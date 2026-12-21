# Sigma rules

I use Sigma to describe the events I want to find in YAML. I use [sigma-cli](https://sigmahq.io/docs/guide/getting-started.html) and the pySigma Splunk backend to translate them. I run these commands from the repository root in a separate Python environment.

```sh
python -m pip install sigma-cli pysigma-backend-splunk
mkdir -p /tmp/soc-spl
for file in detections/sigma/*.yml; do
  sigma convert -t splunk --without-pipeline "$file" > "/tmp/soc-spl/$(basename "$file" .yml).spl" || exit 1
done
```

I map firewall events to one row per packet with src_ip, dest_ip, protocol (tcp or icmp), numeric dest_port and icmp_type, and flags (S for SYN only). I derive src_zone and dest_zone from the sensor networks using home and external. DNS needs query and src_zone. Authentication needs src and one of EventCode, message, action or status. I scope each search to the matching index and sourcetype. Flow summaries and alert-only logs cannot reproduce packet counts.

The sweep, scan and login files pair a selection with an [event count correlation](https://sigmahq.io/docs/meta/correlations.html). I compare the backend's time boundaries and grouping with the original before relying on it. Sigma status test means a draft here. All seven are Written and await a run. For the four unmapped rows in the coverage map, the ATT&CK links give context only. A destination or port alone cannot establish the technique.

| Rule | Source |
| --- | --- |
| [LAB IDS ICMP Sweep - Many Echo Requests from Single Source](icmp-sweep.yml) | SID 1000001 |
| [LAB IDS Possible Port Scan - Many SYN to Single Host](port-scan.yml) | SID 1000002 |
| [LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP)](test-ip.yml) | SID 1000003 |
| [LAB IDS DNS Query for LAB TEST Domain](test-dns.yml) | SID 1000004 |
| [LAB IDS Telnet Connection Attempt (cleartext protocol)](telnet.yml) | SID 1000005 |
| [LAB IDS Inbound SMB Connection Attempt from External](inbound-smb.yml) | SID 1000006 |
| [Failed Login Detection](failed-logins.yml) | failed-login-detection.spl |
