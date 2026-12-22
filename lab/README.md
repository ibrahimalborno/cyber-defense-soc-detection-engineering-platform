# Run the lab on a Windows PC

This starts a small closed network on one PC, runs the seven tests from
[the run sheet](../scripts/test-traffic/README.md) and collects what Suricata
and Splunk saw. Docker Desktop is the only program to install.

## Steps

1. Double-click `Start-Lab.cmd`. It checks the PC first. If Docker Desktop is
   missing, it says how to get it and stops.
2. The first time, read Splunk's terms and type `yes` to accept them.
3. Wait. The first run downloads several GB. After that, the tests take a few
   minutes.
4. Read the summary on screen. It is also saved as `out/<run>/results.md`.
5. If the results look right, open a terminal in this folder and run
   `.\Start-Lab.cmd -Publish`. This puts them in the dashboard pages on this
   PC. Nothing is uploaded.

| Command | What it does |
| --- | --- |
| `Start-Lab.cmd -Check` | Only checks what is installed |
| `Start-Lab.cmd -Stop` | Stops the lab and keeps its data |
| `Start-Lab.cmd -Publish` | Puts the newest results in the dashboard pages |

To remove the lab and all its data, run `docker compose down -v` here.

## What is in the lab

```
outside 10.77.50.5 ──┐
                     ├── router + Suricata ── server 10.77.10.10 (SSH, DNS)
workstation 10.77.11.20 ─┘         │
                                   └── logs ── Splunk (http://localhost:8000)
```

The router has no route to the internet, so test traffic stays inside. The
"outside" machine is there because three rules only look at traffic from
outside the lab network. Splunk opens only on this PC. Its password is in
`.env`, which git ignores.

Suricata loads `local.rules` and `tuned.rules`. Splunk runs the search from
`failed-login-detection.spl` with this lab's index and sourcetype filled in.

## What the results mean

Each test has a normal action beside it that should stay quiet. "Caught"
means the expected rule or search reported something during the test. Every
test runs once with scripted traffic on one PC, so the result shows whether a
detection works in this lab. It is not a general detection rate.

The failed login search counts in fixed five-minute blocks. The script starts
that test early in a block. Failures split across two blocks can go unseen,
which is a real limit of the search.
