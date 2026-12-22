# Suricata Rule Documentation: local.rules

One entry per rule in `local.rules`. If a rule isn't explained here, it
doesn't ship: unexplained detection content is unmaintainable.

---

## SID 1000001: ICMP sweep

- **Message:** LAB IDS ICMP Sweep - Many Echo Requests from Single Source
- **Intent:** Make ping sweeps (host discovery) visible.
- **Logic:** ICMP echo request (`itype:8`), thresholded by source:
  20 in 60 seconds (`detection_filter`).
- **ATT&CK:** T1018: Remote System Discovery (partial: this observes the
  network-discovery behavior, not the whole technique's variations).
- **Expected false positives:** My own connectivity testing, monitoring
  tools that ping many hosts, lab scripts. Known sources should be noted
  here as they are identified: [TODO: add yours]
- **Tuning history:** [TODO: rev/date/what changed; keep this real]

## SID 1000002: Possible port scan

- **Message:** LAB IDS Possible Port Scan - Many SYN to Single Host
- **Intent:** Catch a scanner probing many ports on one lab host.
- **Logic:** TCP SYNs counted per destination: 30 in 60 seconds.
- **ATT&CK:** T1046: Network Service Discovery.
- **Expected false positives:** My own Nmap runs from the network project
  (expected; disposition as benign lab activity when the source is the
  documented test machine), vulnerability scans I schedule myself.
  A scan-shaped hit from an *unexpected* source or segment is the real
  signal.
- **Tuning history:** rev 2, 2026-12-22, in `tuned.rules`. One alert per
  target per 60 seconds instead of one for every SYN past the 30th. The
  trigger point is unchanged. Replaying synthetic packets offline through
  Suricata 7.0.3, a 1,000-port scan gave 970 alerts with rev 1 and 1 with
  rev 2. In the lab run on
  2026-12-22, rev 2 raised 1 alert for the scan. `local.rules` keeps rev 1. Load
  both files to use rev 2.

## SID 1000003: Outbound to LAB TEST indicator

- **Message:** LAB IDS Outbound Connection to LAB TEST Indicator
- **Intent:** Practice the "host talked to a known-bad destination"
  workflow end-to-end (alert → SIEM → triage) with zero real-world risk.
- **Logic:** Any outbound TCP to `203.0.113.10`, an RFC 5737
  *documentation* address (TEST-NET-3). It is not malicious and cannot be
  routed on the public internet; in the lab, substitute an address/VM you
  control to actually exercise the rule.
- **ATT&CK:** None claimed for the test version. The *workflow* mirrors
  C2-destination triage; the test indicator itself is not C2 evidence.
- **Expected false positives:** None expected on the documentation IP.
- **Tuning history:** [TODO]

## SID 1000004: DNS query for LAB TEST domain

- **Message:** LAB IDS DNS Query for LAB TEST Domain
- **Intent:** Verify DNS visibility: prove that a DNS query from a lab host
  is seen by the sensor and lands in the SIEM.
- **Logic:** DNS query containing `lab-test-indicator.example`
  (reserved `.example` TLD, safe by construction).
- **Expected false positives:** Only if I query it deliberately (which is
  the test).
- **Tuning history:** [TODO]

## SID 1000005: Telnet connection attempt

- **Message:** LAB IDS Telnet Connection Attempt (cleartext protocol)
- **Intent:** Policy visibility: Telnet should not be used in this lab.
- **Logic:** TCP SYN from a lab host to port 23 on another lab host.
- **ATT&CK:** None claimed: this is a policy/hygiene detection, and
  forcing an ATT&CK label on it would be exactly the kind of dishonest
  mapping this project avoids.
- **Expected false positives:** A deliberate legacy-device test, if I ever
  run one, document it here if so.
- **Tuning history:** [TODO]

## SID 1000006: Inbound SMB attempt from external

- **Message:** LAB IDS Inbound SMB Connection Attempt from External
- **Intent:** File-sharing exposure from outside the lab is never expected.
- **Logic:** TCP SYN from `$EXTERNAL_NET` to TCP/445 in `$HOME_NET`.
- **ATT&CK:** None claimed for the rule alone; in an incident it would be
  context for possible lateral-movement preparation (T1021.002 is about
  *using* SMB shares: an attempted inbound connection is not that, so it
  is not mapped).
- **Expected false positives:** Internet background scanning noise if the
  sensor sees a WAN interface, which is itself useful visibility, and a
  good argument for the firewall block that should accompany it.
- **Tuning history:** [TODO]

---

## Rule-writing standards used

1. SIDs from the local range (1000001+), `rev` bumped on logic changes.
2. Messages start with `LAB IDS` so custom rules are obvious in the SIEM.
3. Every rule states its intent above it in `local.rules` comments.
4. Thresholds (`detection_filter`) are starting points for a lab baseline,
   not magic numbers: tune and record.
5. Test procedure: `suricata -T` for syntax, then generate the behavior
   against my own hosts and confirm the alert reaches the SIEM.
