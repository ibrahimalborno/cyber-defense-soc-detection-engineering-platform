# ATT&CK coverage

Written means I have no run evidence yet. After a real lab run, the status is `Lab run YYYY-MM-DD: caught` or `missed`. Simulated results never go in this table. Discovery and brute force are possible explanations. Alert 2 is a design in the alert configuration.

| Technique | Detection | Status |
| --- | --- | --- |
| T1018 Remote System Discovery | LAB IDS ICMP Sweep - Many Echo Requests from Single Source · SID 1000001 · icmp-sweep.yml | Lab run 2026-12-22: caught |
| T1046 Network Service Discovery | LAB IDS Possible Port Scan - Many SYN to Single Host · SID 1000002 · port-scan.yml | Lab run 2026-12-22: caught |
| Unmapped · test IP | LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP) · SID 1000003 · test-ip.yml | Lab run 2026-12-22: caught |
| Unmapped · test domain | LAB IDS DNS Query for LAB TEST Domain · SID 1000004 · test-dns.yml | Lab run 2026-12-22: caught |
| Unmapped · policy check | LAB IDS Telnet Connection Attempt (cleartext protocol) · SID 1000005 · telnet.yml | Lab run 2026-12-22: caught |
| Unmapped · exposure check | LAB IDS Inbound SMB Connection Attempt from External · SID 1000006 · inbound-smb.yml | Lab run 2026-12-22: caught |
| T1110 Brute Force | Failed Login Detection · failed-login-detection.spl · failed-logins.yml | Lab run 2026-12-22: caught |
| T1110 Brute Force | Successful logon after failure burst · Alert 2 (configuration only) | Written |
| Unmapped · timing only | Beaconing · beaconing_search.spl | Written |

## Not covered yet

- I cannot tell whether an encrypted session carries commands.
- I have no host rule for credential dumping.
- I have no rule for lateral movement over RDP.
