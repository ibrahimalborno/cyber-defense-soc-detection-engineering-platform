# Playbook: Suspicious Login Activity

**Trigger:** Splunk failed-login alert fires, or a successful logon is
observed immediately after a burst of failures for the same account/source.
**Severity:** Medium on failures alone → High if a success followed.
**ATT&CK:** T1110 (Brute Force) for the failure pattern; a following success
raises the question of valid-account misuse: assess from evidence, don't
assume.
**Scope:** My lab environment and my own accounts/systems.

## Step 0: Before you start

- Open the incident notes section of a fresh incident report (template in
  `../incident-reports/`) and record times as you go.
- Note the timezone you're working in.

## Step 1: Confirm the alert data (5 min)

- [ ] Alert details: source IP, target user(s), target host(s), count and
      window of failures.
- [ ] In `authentication-monitoring.spl`: did a **success** follow for the
      same source/user? When, and onto which host?
- [ ] One user hammered (brute force shape) or many users, few tries each
      (spray shape)? Note which: it changes the account scope to check.

## Step 2: Context (5–10 min)

- [ ] Is the source *expected*: my own workstation, a documented test, a
      mistyped password on my own phone/laptop? (In a home lab: check
      yourself first. Seriously.)
- [ ] What else did that source do in the SIEM around the same window?
      (Firewall view: `network-activity.spl`. IDS view: any Suricata
      alerts for the source?)
- [ ] Is the target account a real account, a disabled one, or a made-up
      name? Attempts against nonexistent accounts are information, not
      compromise.
- [ ] Any open vulnerability findings for the target host? Check
      `vulnerability-assessment/openvas/remediation-tracking.md`.

## Step 3: Decide

| Situation | Disposition |
| --------- | ----------- |
| Explained by my own documented activity | Close at triage: classification *Benign/expected*, reason recorded |
| Failures only, source unexplained, no success | Keep monitoring; consider source block at the firewall if it continues; tune/record |
| Success followed failures from an unexplained source | **Treat as potential compromise → Step 4** |
| Evidence is inconclusive | Record what data is missing; that gap becomes a detection task |

## Step 4: Respond (potential compromise, lab scope)

1. **Contain the account:** disable or lock the affected account; force a
   password change from a *clean* host. End active sessions for it.
2. **Contain the source:** block the source IP at pfSense if it is external
   or unexpected; note the rule so you can review/remove it later.
3. **Check the host:** what else happened in the session after that logon?
   (Process/log review on the host; new accounts? new services? Use the
   SIEM timeline for the host, ± the full session.)
4. **Check the blast radius:** same source or same password pattern
   against other hosts/accounts in the window.
5. **Preserve evidence:** export the relevant log slices (sanitized copies
   for the repo; raw stays local).

## Step 5: Close out

- [ ] Complete the incident report (timeline, scope, actions, root cause
      or "undetermined").
- [ ] If the account was compromised in a *test*, write that plainly:
      lab honesty applies to playbooks too.
- [ ] Follow-ups: threshold tuning? New detection (success-after-failures
      as its own alert)? Password policy change on lab accounts (unique
      passwords + MFA where supported is the real fix)?
- [ ] Remove any temporary firewall block that is no longer needed, or
      document why it stays.

## Quick reference: what good evidence looks like

- Failure burst: timestamps, source, user(s), count.
- The success event: exact timestamp, logon type, host.
- Post-logon activity: at least a first look, even if the answer is
  "nothing else observed in the SIEM."
