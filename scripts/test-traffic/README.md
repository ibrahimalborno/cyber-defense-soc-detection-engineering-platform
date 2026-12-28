# Test traffic run sheet

This is the run sheet for running the tests by hand. The automated lab in
[`lab/`](../../lab/README.md) has since run the same seven tests and three
more on 2026-12-23 UTC. All ten were caught. The results are in
[`docs/lab-runs/2026-12-23.md`](../../docs/lab-runs/2026-12-23.md). The
blanks and checkboxes below are for a run by hand.

I generate each behavior myself, on my own lab hosts only. I check the
rule or search fires. I save the output before I move to the next test.

Source plan: the test traffic plan dated Nov 27, 2026. Part 1 is set for
Sun Nov 29. The failed-login write-up is part 2, on Fri Dec 4.

## Before any traffic

- [ ] Check `$HOME_NET` in `suricata.yaml` matches the lab network.
- [ ] Run `suricata -T` and save the full output: [FILL FROM RUN]
- [ ] Write down the real Splunk index and sourcetype names here:
      [FILL FROM RUN]
- [ ] Replace the placeholder values in the three `.spl` files if the
      session calls for it.
- [ ] Fill in the variables at the top of each script in this folder.
- [ ] Note the test host, the target host, and the start time for each test.

## Order of tests

| Order | Script | Test | Watch for |
| ----- | ------ | ---- | --------- |
| 1 | `01-ping-sweep.sh` | ICMP ping sweep, SID 1000001, T1018 | One ping should not fire it. The sweep should. Note if SID 1000001 fired or the internal variant SID 1000011 fired. |
| 2 | `02-port-scan.sh` | TCP port scan, SID 1000002, T1046 | One connect to one port should not fire it. The Nmap SYN scan should pass 30 SYNs in 60 seconds. |
| 3 | `03-test-indicator-connect.sh` | Outbound connect to 203.0.113.10, SID 1000003 | Watch for the alert, not a successful connection. Nothing answers at that address. |
| 4 | `04-test-dns-lookup.sh` | DNS query for `lab-test-indicator.example`, SID 1000004 | The query has to happen where Suricata can see the DNS traffic. The name does not resolve. |
| 5 | `05-telnet-attempt.sh` | Telnet attempt to port 23, SID 1000005 | This is internal to internal. The rule fires on the SYN. Nothing needs to listen on port 23. |
| 6 | `06-smb-attempt.sh` | SMB attempt to TCP 445, SID 1000006 | The rule as written needs a source outside `$HOME_NET`. If there is no outside segment, write that down as the result. |
| 7 | `07-failed-logins.sh` | Failed logins, Splunk failed-login search, T1110 | At least 10 failures against a test account from one source inside 5 minutes. Then one success from the same source. Failures spread out over a long time will not reach the threshold. |
| 8 | No script | Review searches, not alerts | Open `authentication-monitoring.spl` after test 7 and check the counts match what I did. Open `network-activity.spl` after tests 1 and 2 and check the test host shows in top talkers and denied traffic. |

## Evidence capture checklist

For each test, save these before moving to the next one:

- [ ] Start and end time of the test, test host, target host
- [ ] The exact command I ran (copy it, do not retype it from memory)
- [ ] Suricata result: the alert line from EVE JSON or fast.log,
      with SID, message, source, and destination
- [ ] Splunk result: screenshot of the search result, sanitized,
      plus the search as actually run (with real index/sourcetype)
- [ ] Control result: what happened when I did the normal version
      (single ping, single connect, one failed login)
- [ ] One or two plain sentences: fired as expected, fired late,
      did not fire, or fired on the control too

For the session as a whole:

- [ ] `suricata -T` output
- [ ] Screenshot of one triggered Splunk alert, sanitized,
      for `screenshots/`
- [ ] Screenshot of the Splunk dashboard if I get one built,
      sanitized, for `screenshots/`
- [ ] Notes for `docs/detection-engineering.md`: any rule that
      needed tuning and why
- [ ] Notes for `ids/suricata/rules/rule-documentation.md`:
      first tuning-history entry per rule I touch
- [ ] Input for one incident report: test 7 is the source.
      Failed logins, then a success, then the suspicious-login
      playbook, written up from the template and labeled as a
      lab exercise

## Safety and cleanup

- All test traffic stays inside my lab, against my own hosts.
- Run shared log excerpts through `scripts/log-sanitizer.py` first,
  then read them myself before saving them to the pack.
- Before anything goes to GitHub, check no raw logs or captures are in:
  `git ls-files | grep -E "pcap|evtx|eve\.json|\.log$"` should return nothing.
- If a rule does not fire, I write down what I checked (`$HOME_NET`,
  rule loaded, traffic path) instead of just lowering the threshold.
