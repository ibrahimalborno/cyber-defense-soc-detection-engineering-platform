

# Browser lab

I use fictional roles called Internet, Firewall, Server, Workstation A and Workstation B. The map represents a scenario. It does not describe my actual inventory. The server is the host I can isolate after the modeled login stage.

1. Recon. I compare external echo requests and SYN packets. Fast and slow are saved synthetic patterns. The fast case groups a burst in one window. The slow case spreads distinct ports across several windows in the candidate bucket. I keep the source and destination fixed for the port comparison.
2. Initial access. I compare failed logins from one source in one bucket. I assume compromise for the story. Failed logins alone do not prove access.
3. Persistence. I compare regular and irregular connection starts. Timing cannot prove persistence.
4. Lateral movement. I model an internal SMB attempt. The external-source rule does not cover it.
5. Exfiltration. I show synthetic long DNS labels under a different example domain. I count fictional bytes and show an eight-second decision window. I never send data or encode a payload. A long label alone does not match the test-domain rule.

I use these as story stages, not as confirmed ATT&CK findings. Detection does not block a connection. I record a stage as Detected if at least one rule matches. Missed means no match. Stopped means containment prevented completion. My first detection timer uses the simulated clock, so pausing or changing the speed does not change the result. Reduced motion skips playback. The final decision clock stays visible.

The full-screen campaign and the manual controls run the same simulation. The simulated dashboard, the coverage colors and the tuning comparison use browser data only. They never read or write the imported lab evidence.

## Reproduction

I use my Windows and Linux endpoints, pfSense firewall, Suricata sensor and Splunk. I check which forwarders, syslog feeds or file inputs I actually enabled. The run on 2026-12-22 used a closed container lab on one PC, with Suricata 7.0.3 and Splunk. Its hosts and settings are in the lab folder.

I use approved saved records for the seven checks. I set the time picker and substitute my own index, sourcetype and mapped fields. I search EVE alert records by signature ID. A match in an old record only confirms what I can retrieve. It does not validate the sensor. I keep replay, simulation and live results separate.

I run this only in my own isolated lab. I never use networks or systems I do not own.
