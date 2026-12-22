"""Prepare the Splunk searches for a run, then compare the results with the plan.

report.py prepare RUN   writes the search and time range for Splunk
report.py finish RUN    writes results.md, eve.json, splunk.csv and tests.csv to /out/RUN
"""
import csv
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

CASES = [  # case, name, what should fire, where it runs
    ("sweep", "Ping sweep", 1000001),
    ("scan", "Port scan", 1000002),
    ("ip", "Test IP connection", 1000003),
    ("dns", "Test DNS lookup", 1000004),
    ("telnet", "Telnet attempt", 1000005),
    ("smb", "SMB attempt", 1000006),
    ("login", "Failed logins", "Failed Login Detection"),
]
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


def prepare(run):
    start, end = span(windows(run))
    text = Path("/searches/failed-login-detection.spl").read_text(encoding="utf-8").replace("\r", "")
    body = text[text.index("\nindex="):].split("\n|====")[0].strip()
    body = body.replace("PLACEHOLDER_INDEX", "lab").replace("PLACEHOLDER_SOURCETYPE", "linux_secure")
    if "PLACEHOLDER" in body:
        raise SystemExit("The failed login search still has a placeholder in it.")
    # Unix seconds, because the dashboard needs a time without a zone name.
    (RUNS / f"{run}.spl").write_text(body + "\n| eval epoch=_time")
    (RUNS / f"{run}.env").write_text(
        f"FROM={start:.3f}\nTO={end:.3f}\n"
        f"AUTH_LINES={len(list(auth_lines(start, end)))}\nALERTS={len(list(alerts(start, end)))}\n")


def read_csv(path):
    with path.open(encoding="utf-8", newline="") as source:
        return list(csv.DictReader(source))


def finish(run):
    found = windows(run)
    start, end = span(found)
    fired = list(alerts(start, end))
    logins = read_csv(RUNS / f"{run}.login.csv")
    indexed = read_csv(RUNS / f"{run}.alerts.csv")
    out = Path("/out") / run
    out.mkdir(parents=True, exist_ok=True)

    def hits(case, kind, expected):
        w = found[case, kind]
        if case == "login":
            if kind == "control":  # one failure: the search needs ten to report
                n = sum("Failed password" in l for l in auth_lines(w["start"], w["end"]))
                return int(n >= 10)
            return sum(float(r["failed_attempts"]) >= 10 for r in logins)
        return sum(e["alert"]["signature_id"] == expected and w["start"] <= when(e["timestamp"]) <= w["end"]
                   for e in fired)

    table, outcomes, false_alarms = [], [], 0
    for case, name, expected in CASES:
        test, control = hits(case, "test", expected), hits(case, "control", expected)
        caught = "caught" if test else "missed"
        false_alarms += bool(control)
        outcomes.append((case, caught))
        label = f"SID {expected}" if isinstance(expected, int) else expected
        table.append(f"| {name} | {label} | {caught.capitalize()} | {test} | {'Fired' if control else 'Quiet'} |")
    caught = sum(o == "caught" for _, o in outcomes)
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

Suricata wrote {len(fired)} alerts and Splunk indexed {len(indexed)} of them.
Each test ran once, so this shows whether each detection works here. It is not a
general detection rate.
""", encoding="utf-8")

    with (out / "eve.json").open("w", encoding="utf-8", newline="\n") as target:
        for e in fired:
            keep = {k: e[k] for k in ("timestamp", "event_type", "src_ip", "dest_ip") if k in e}
            keep["alert"] = {k: e["alert"].get(k) for k in ("signature", "signature_id", "rev", "severity")}
            target.write(json.dumps(keep) + "\n")
    with (out / "splunk.csv").open("w", encoding="utf-8", newline="") as target:
        writer = csv.writer(target)
        writer.writerow(["_time", "rule_name", "src", "failed_attempts"])
        for r in logins:
            writer.writerow([r["epoch"], "Failed Login Detection", r["src"], r["failed_attempts"]])
    with (out / "tests.csv").open("w", encoding="utf-8", newline="") as target:
        csv.writer(target).writerows([("test_id", "outcome"), *outcomes])
    print((out / "results.md").read_text(encoding="utf-8"))


if __name__ == "__main__":
    {"prepare": prepare, "finish": finish}[sys.argv[1]](sys.argv[2])
