# Lessons Learned: SOC Detection Engineering Lab

## The big ones

### 1. Data onboarding is the project

Writing a search takes minutes. Getting a log source into the SIEM with
correct timestamps, a stable hostname, and fields you can actually search
on takes the real effort. Every detection problem I hit traced back to a
data problem first.

### 2. Firing is not finishing

A new detection that fires feels like a win. It isn't one until it has been
tested against the bad behavior, run against normal activity, tuned, and
paired with a response an analyst can follow at 2 a.m. The catalog in
`detection-engineering.md` exists because "I wrote a rule once" is not a
detection program.

### 3. Your own lab is your noisiest attacker

Port scans, ping sweeps, failed logins: in a home lab, most of them are
*you*, from the other project, twenty minutes ago. Triage context
(documented test windows, knowing the management segment's patterns) is
what separates a SOC process from an alert-shaped anxiety machine.

### 4. Honest ATT&CK mapping beats impressive mapping

Mapping a detection to an ATT&CK technique it doesn't actually observe is
easy to do and worthless. Mapping only what the data supports made the
catalog smaller and much more defensible in conversation.

### 5. Write it down during, not after

Triage notes taken live became good incident reports. Reports written
from memory at the end were thinner and slower. The templates feel like
overhead exactly until the second time the same alert fires.

[TODO: add your own specific lessons: name the rule you tuned three times,
the log source that sent timestamps in the wrong timezone, the dashboard
panel that lied to you. Specific > generic.]

## What I would do differently

- Set up a "golden" test routine (a small set of safe actions: failed
  logins, a scan, a ping sweep) to re-run after every detection change,
  instead of improvising tests each time.
- Version-control rules and searches from the first day (this repo:
  done) and note *why* each change was made in the commit message.
- Decide retention and disk budgeting for the SIEM before onboarding
  everything, not after the disk fills.

## Skills this project demonstrates

- SIEM administration and search (Splunk SPL)
- IDS rule writing and tuning (Suricata)
- Log analysis and correlation across sources
- Alert triage and incident documentation
- Generating a test port scan (Nmap) to check a detection
- MITRE ATT&CK mapping for detections
- Defensive scripting (Python log sanitizer)
- Security documentation: runbooks, playbooks, and post-incident reviews

## Connection to the network lab

The companion **Enterprise Network & Cloud Security Architecture** project
built the segmented network and its firewall logging. Sending those
firewall logs into this SOC is planned.
Building the network first made the detection work concrete: I knew what
the segments were supposed to do, so I could detect when they didn't.
