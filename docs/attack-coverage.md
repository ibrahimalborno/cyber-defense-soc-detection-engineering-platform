# ATT&CK coverage

Each status comes from a real lab run, written as `Lab run YYYY-MM-DD: caught` or `missed`. `Written` means there is no run yet. Simulated results never go in this table. A match does not prove an attack: a scan or a failed login can have an ordinary cause.

| Technique | Detection | Status |
| --- | --- | --- |
| T1018 Remote System Discovery | LAB IDS ICMP Sweep - Many Echo Requests from Single Source · SID 1000001 · icmp-sweep.yml | Lab run 2026-12-23: caught |
| T1046 Network Service Discovery | LAB IDS Possible Port Scan - Many SYN to Single Host · SID 1000002 · port-scan.yml | Lab run 2026-12-23: caught |
| T1046 Network Service Discovery | Slow scan search · local-rules-v2.txt | Lab run 2026-12-23: caught |
| Unmapped · test IP | LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP) · SID 1000003 · test-ip.yml | Lab run 2026-12-23: caught |
| Unmapped · test domain | LAB IDS DNS Query for LAB TEST Domain · SID 1000004 · test-dns.yml | Lab run 2026-12-23: caught |
| Unmapped · policy check | LAB IDS Telnet Connection Attempt (cleartext protocol) · SID 1000005 · telnet.yml | Lab run 2026-12-23: caught |
| Unmapped · exposure check | LAB IDS Inbound SMB Connection Attempt from External · SID 1000006 · inbound-smb.yml | Lab run 2026-12-23: caught |
| T1110 Brute Force | Failed Login Detection · failed-login-detection.spl · failed-logins.yml | Lab run 2026-12-23: caught |
| T1110 Brute Force | Successful logon after failure burst · success-after-failures.spl | Lab run 2026-12-23: caught |
| Unmapped · timing only | Beaconing · beaconing_search.spl | Lab run 2026-12-23: caught |

## Known gaps

- I cannot tell whether an encrypted session carries commands.
- I have no host rule for credential dumping.
- I have no rule for lateral movement over RDP.
