"""Prepare the Splunk searches for a run, then compare the results with the plan.

report.py prepare RUN   writes the searches and time ranges for Splunk
report.py finish RUN    writes results.md, eve.json, splunk.csv and tests.csv to /out/RUN
"""
import csv
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

CASES = [  # case, name, what should report it
    ("sweep", "Ping sweep", 1000001),
    ("scan", "Port scan", 1000002),
    ("ip", "Test IP connection", 1000003),
    ("dns", "Test DNS lookup", 1000004),
    ("telnet", "Telnet attempt", 1000005),
    ("smb", "SMB attempt", 1000006),
    ("login", "Failed logins", "Failed Login Detection"),
    ("success", "Successful login after failures", "Successful logon after failure burst"),
    ("beacon", "Beaconing", "Beaconing"),
    ("slowscan", "Slow port scan", "Slow scan search"),
]
SEARCHES = {  # case: file, sourcetype
    "login": ("/searches/failed-login-detection.spl", "linux_secure"),
    "success": ("/searches/success-after-failures.spl", "linux_secure"),
    "beacon": ("/beaconing/beaconing_search.spl", "suricata_eve"),
    "slowscan": ("/evasion/local-rules-v2.txt", "suricata_eve"),
}
SEVERITY = {"login": "Medium", "success": "High", "beacon": "Medium", "slowscan": "Medium"}
# These two cases run beside their normal action, so the address tells them apart.
TARGETS = {
    ("beacon", "test"): "203.0.113.20", ("beacon", "control"): "203.0.113.30",
    ("slowscan", "test"): "10.77.10.10", ("slowscan", "control"): "10.77.10.2",
}
RUNS = Path("/logs/runs")


def when(text):
    return datetime.fromisoformat(re.sub(r"([+-]\d\d)(\d\d)$", r"\1:\2", text)).timestamp()


def windows(run):
    found = {}
    for line in (RUNS / f"{run}.jsonl").read_text().splitlines():
        row = json.loads(line)
        found[row["case"], row["kind"]] = row
    missing = [f"{c[0]} {k}" for c in CASES for k in ("control", "test") if (c[0], k) not in found]
    if missing:
        raise SystemExit("These steps did not finish: " + ", ".join(missing))
    return found


def verdict_for(event, found, outcomes):
    """Caught if a caught test set off this alert. Review if a normal action did, or nothing explains it."""
    at, sid = when(event["timestamp"]), event["alert"]["signature_id"]
    inside = lambda case, kind: found[case, kind]["start"] <= at <= found[case, kind]["end"]
    if any(sid == expected and inside(case, "control") for case, _, expected in CASES):
        return "Review"
    return "Caught" if any(outcome == "caught" and inside(case, "test") for case, outcome in outcomes) else "Review"


def alerts(start, end):
    with open("/logs/eve.json", encoding="utf-8") as source:
        for line in source:
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue  # a line Suricata is still writing
            if event.get("event_type") == "alert" and start <= when(event["timestamp"]) <= end:
                yield event


def auth_lines(start, end):
    for line in Path("/logs/auth.log").read_text().splitlines():
        if "password for labtest" in line and start <= when(line.split()[0]) <= end:
            yield line


def span(found):
    return min(r["start"] for r in found.values()), max(r["end"] for r in found.values())


def connections(start, end):
    """TCP connection records that Suricata has written for this run, by start time."""
    with open("/logs/eve.json", encoding="utf-8") as source:
        for line in source:
            if '"event_type":"flow"' in line and '"proto":"TCP"' in line:
                try:
                    event = json.loads(line)
                except json.JSONDecodeError:
                    continue
                if start <= when(event["flow"]["start"]) <= end:
                    yield event


def search_text(case):
    path, sourcetype = SEARCHES[case]
    text = Path(path).read_text(encoding="utf-8").replace("\r", "")
    if path.endswith("beaconing_search.spl"):
        body = text  # its comments are part of the search language
    else:
        body = text[text.index("\nindex="):].split("\n|====")[0]
    body = body.strip().replace("PLACEHOLDER_INDEX", "lab").replace("PLACEHOLDER_SOURCETYPE", sourcetype)
    if "PLACEHOLDER" in body:
        raise SystemExit(f"The {case} search still has a placeholder in it.")
    # Unix seconds, because the dashboard needs a time without a zone name.
    return body + "\n| eval epoch=_time"


def prepare(run):
    found = windows(run)
    start, end = span(found)
    # Suricata writes a connection record a few seconds after the connection ends.
    need = {"203.0.113.20": 11, "203.0.113.30": 11, "10.77.10.2": 24}
    for _ in range(18):
        seen = [e["dest_ip"] for e in connections(start, end)]
        ports = {e["dest_port"] for e in connections(start, end) if 8001 <= e["dest_port"] <= 8024 and e["dest_ip"] == "10.77.10.10"}
        if all(seen.count(ip) >= n for ip, n in need.items()) and len(ports) == 24:
            break
        time.sleep(5)
    else:
        raise SystemExit("Suricata did not write all the connection records in time.")
    lines = []
    for case in SEARCHES:
        for kind in ("control", "test"):
            name, w = f"{case}-{kind}", found[case, kind]
            (RUNS / f"{run}.{name}.spl").write_text(search_text(case))
            lines.append(f"{name} {w['start']:.3f} {w['end']:.3f}\n")
    (RUNS / f"{run}.searches").write_text("".join(lines))
    (RUNS / f"{run}.env").write_text(
        f"FROM={start:.3f}\nTO={end:.3f}\n"
        f"AUTH_LINES={len(list(auth_lines(start, end)))}\nALERTS={len(list(alerts(start, end)))}\n"
        f"CONNECTIONS={len(list(connections(start, end)))}\n")


def read_csv(path):
    with path.open(encoding="utf-8", newline="") as source:
        return list(csv.DictReader(source))


def finish(run):
    found = windows(run)
    start, end = span(found)
    fired = list(alerts(start, end))
    indexed = read_csv(RUNS / f"{run}.alerts.csv")
    out = Path("/out") / run
    out.mkdir(parents=True, exist_ok=True)

    def during(case, kind, sid):
        w = found[case, kind]
        return [e for e in fired if e["alert"]["signature_id"] == sid and w["start"] <= when(e["timestamp"]) <= w["end"]]

    def hits(case, kind, expected):
        if case not in SEARCHES:
            return during(case, kind, expected)
        rows = read_csv(RUNS / f"{run}.{case}-{kind}.csv")
        target = TARGETS.get((case, kind))
        return [r for r in rows if not target or r["dest"] == target]

    table, outcomes, reported, caught, false_alarms = [], [], [], 0, 0
    for case, name, expected in CASES:
        test, control = hits(case, "test", expected), hits(case, "control", expected)
        caught += bool(test)
        false_alarms += bool(control)
        outcomes.append((case, "caught" if test else "missed"))
        label = f"SID {expected}" if isinstance(expected, int) else expected
        table.append(f"| {name} | {label} | {'Caught' if test else 'Missed'} | {len(test)} | {'Fired' if control else 'Quiet'} |")
        if case in SEARCHES:
            for r in test:
                reported.append([r.get("epoch") or f"{found[case, 'test']['start']:.0f}", expected, r["src"], r.get("dest") or "",
                                 r.get("failed_attempts") or r.get("recent_failures") or "",
                                 SEVERITY[case], "Caught"])
    details = []
    for kind in ("test", "control"):
        for r in hits("beacon", kind, None):
            details.append(f"- Beaconing search, {kind}: {r['intervals']} intervals, {float(r['mean_seconds']):.1f} seconds apart on average, "
                           f"varying by {float(r['variation']):.1%}.")
    gaps = sorted(when(e["flow"]["start"]) for e in connections(start, end) if e["dest_ip"] == "203.0.113.30")
    gaps = [b - a for a, b in zip(gaps, gaps[1:])]
    mean = sum(gaps) / len(gaps)
    spread = (sum((g - mean) ** 2 for g in gaps) / (len(gaps) - 1)) ** 0.5
    details.append(f"- Irregular connections beside it: {len(gaps)} intervals, {mean:.1f} seconds apart on average, varying by {spread / mean:.1%}.")
    for r in hits("slowscan", "test", None):
        details.append(f"- Slow scan search: {r['distinct_ports']} different ports in one five-minute block.")
    details.append(f"- During the slow scan, the port scan rule (SID 1000002) fired {len(during('slowscan', 'test', 1000002))} times.")
    for r in hits("success", "test", None):
        details.append(f"- Login after failures: {r['recent_failures']} failures in the 5 minutes before the success.")

    version = Path("/logs/suricata.log").read_text(errors="replace")
    version = re.search(r"Suricata version (\S+)", version)
    stamp = lambda t: datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    (out / "results.md").write_text(f"""# Lab run {run}

From {stamp(start)} to {stamp(end)} UTC. Suricata {version[1] if version else 'version unknown'}.
This ran in a closed container lab on one computer, with scripted traffic.

**Caught {caught} of {len(CASES)} tests. {false_alarms} of {len(CASES)} normal actions set off a false alarm.**

| Test | Should fire | Result | Times fired | Normal action |
| --- | --- | --- | --- | --- |
{chr(10).join(table)}

{chr(10).join(details)}

Suricata wrote {len(fired)} alerts and Splunk indexed {len(indexed)} of them.
Each test ran once, so this shows whether each detection works here. It is not a
general detection rate.
""", encoding="utf-8")

    with (out / "eve.json").open("w", encoding="utf-8", newline="\n") as target:
        for e in fired:
            keep = {k: e[k] for k in ("timestamp", "event_type", "src_ip", "dest_ip") if k in e}
            keep["alert"] = {k: e["alert"].get(k) for k in ("signature", "signature_id", "rev", "severity")}
            keep["verdict"] = verdict_for(e, found, outcomes)
            target.write(json.dumps(keep) + "\n")
    with (out / "splunk.csv").open("w", encoding="utf-8", newline="") as target:
        csv.writer(target).writerows([("_time", "rule_name", "src", "dest", "failed_attempts", "severity", "verdict"), *reported])
    with (out / "tests.csv").open("w", encoding="utf-8", newline="") as target:
        csv.writer(target).writerows([("test_id", "outcome"), *outcomes])
    print((out / "results.md").read_text(encoding="utf-8"))


if __name__ == "__main__":
    {"prepare": prepare, "finish": finish}[sys.argv[1]](sys.argv[2])
