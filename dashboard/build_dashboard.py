"""Build both static views from one sanitized SOC run. Python 3.10+."""
import csv
import json
from datetime import datetime, timezone
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
SITE = HERE.parent / "site" / "index.html"
START = "<!-- SOC dashboard start -->"
END = "<!-- SOC dashboard end -->"
EMPTY = "This dashboard is generated from the live run's alert logs. It populates after the run."
MISSING = "—"


def timestamp(value):
    text = str(value).strip()
    try:
        return datetime.fromtimestamp(float(text), timezone.utc)
    except ValueError:
        pass
    dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        raise ValueError("Include the UTC offset or use Unix seconds")
    return dt.astimezone(timezone.utc)


def pick(row, *keys, default=MISSING):
    for key in keys:
        if row.get(key) is not None and str(row[key]).strip():
            return str(row[key]).strip()
    return default


def records(filename, required=()):
    path = DATA / filename
    if not path.exists():
        return
    with path.open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source, strict=True)
        if not reader.fieldnames or not set(required).issubset(reader.fieldnames):
            raise ValueError(f"Check the header in {filename}")
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"Check {filename} line {reader.line_num}")
            yield row


def severity(raw, eve=False):
    levels = {"high": "High", "critical": "High", "medium": "Medium", "low": "Low"}
    if eve:
        levels.update({"1": "High", "2": "Medium", "3": "Low"})
    return levels.get(str(raw).strip().lower(), "Unknown")


def events():
    path = DATA / "eve.json"
    if path.exists():
        with path.open(encoding="utf-8-sig") as source:
            for line in source:
                if not line.strip():
                    continue
                event = json.loads(line)
                if event.get("event_type") != "alert":
                    continue
                alert = event["alert"]
                yield (timestamp(event["timestamp"]), str(alert["signature"]),
                       str(alert["signature_id"]), pick(event, "src_ip"),
                       pick(event, "dest_ip"), pick(event, "verdict", default="Unreviewed"),
                       "Suricata", severity(alert.get("severity"), True), True)

    seen = set()
    for row in records("splunk.csv"):
        sid = pick(row, "sid", "signature_id", "alert.signature_id")
        name = pick(row, "rule_name", "rule", "signature", "search_name", "savedsearch_name")
        if name == MISSING and row.get("failed_attempts"):
            name = "Failed Login Detection"
        if name == MISSING:
            raise ValueError("Include rule_name in the Splunk export")
        flag = pick(row, "is_alert", default="").lower()
        if flag not in ("", "1", "true", "yes", "0", "false", "no"):
            raise ValueError("Invalid is_alert in splunk.csv")
        event_id = pick(row, "alert_id", default="")
        if event_id and event_id in seen:
            continue
        seen.add(event_id)
        confirmed = flag in ("1", "true", "yes") or (not flag and bool(event_id))
        yield (timestamp(pick(row, "_time", "time", "timestamp", "first_seen")),
               name, sid, pick(row, "src", "src_ip", "source"),
               pick(row, "dest", "dest_ip", "destination"),
               pick(row, "verdict", default="Unreviewed"),
               "Splunk alert" if confirmed else "Splunk result", severity(row.get("severity")), confirmed)


def outcomes():
    results = {}
    for row in records("tests.csv", ("test_id", "outcome")):
        key, status = row["test_id"].strip(), row["outcome"].strip().lower()
        if not key or key in results or status not in ("caught", "missed", "pending"):
            raise ValueError("Check test_id and outcome in tests.csv")
        results[key] = status
    return list(results.values())


def view(rows, tests):
    confirmed = sum(row[-1] for row in rows)
    unconfirmed = len(rows) - confirmed
    metrics = [
        ("Tests run", len(tests) if tests else MISSING),
        ("Alerts fired", confirmed if confirmed or ((DATA / "eve.json").exists() and not unconfirmed) else MISSING),
        ("Caught", tests.count("caught") if tests else MISSING),
        ("Missed", tests.count("missed") if tests else MISSING),
    ]
    tiles = "".join(f"<div><dt>{label}</dt><dd>{count}</dd></div>" for label, count in metrics)
    notes = []
    if not rows and not tests:
        notes.append(EMPTY)
    else:
        if not tests:
            notes.append("Test totals need the reviewed run sheet.")
        if unconfirmed:
            notes.append(f"Alerts fired counts Suricata alerts. The table also lists {unconfirmed} Splunk search result{'s' if unconfirmed != 1 else ''}.")
        if "pending" in tests:
            notes.append(f"Awaiting review: {tests.count('pending')}.")
    headings = ("Time · UTC", "Rule name", "SID", "Source", "Destination", "Verdict")
    headers = "".join(f'<th scope="col">{h}</th>' for h in headings)
    body, timeline = [], []
    for dt, name, sid, src, dest, verdict, origin, level, _ in rows:
        when = dt.strftime("%Y-%m-%d %H:%M:%S")
        body.append(f'<tr data-level="{escape(level)}">' + "".join(
            f'<td data-label="{key}">{escape(value)}' +
            (f"<small>{origin}</small>" if key == "Rule name" else "") + "</td>"
            for key, value in zip(headings, (when, name, sid, src, dest, verdict))) + "</tr>")
        timeline.append(f'<li><time datetime="{dt.isoformat()}">{when}</time>'
                        f'<span>{origin} · {escape(name)}</span></li>')
    if not body:
        body.append('<tr><td colspan="6">No alert records imported.</td></tr>')
        timeline.append("<li>Waiting for timestamped records.</li>")
    return f"""<div class="soc-board">
<small>Live run / {"Suricata and Splunk records" if rows or tests else "Awaiting evidence"}</small>
<h2>SOC dashboard</h2>
{"".join("<p>"+note+"</p>" for note in notes)}
<div class="soc-console">
<dl>{tiles}</dl>
<h3>Alert table</h3>
<div class="soc-scroll"><table aria-label="Live run alerts and search results">
<thead><tr>{headers}</tr></thead><tbody class="soc-rows">{"".join(body)}</tbody></table></div>
<h3>Run timeline <small>UTC</small></h3>
<ol>{"".join(timeline)}</ol>
</div></div>"""


def main():
    rows = sorted(events(), key=lambda row: row[0])
    tests = outcomes()
    fragment = view(rows, tests)
    css = (HERE / "console.css").read_text(encoding="utf-8")
    client = (HERE / "workspace.js").read_text(encoding="utf-8")
    fragment += "<script>" + client + "</script>"
    page = SITE.read_text(encoding="utf-8")
    block = START + '\n<section id="dashboard">' + fragment + '</section>\n' + END
    if START not in page:
        anchor = '<section id="replicate">'
        if page.count(anchor) != 1:
            raise ValueError("Dashboard insertion point missing")
        page = page.replace(anchor, block + "\n" + anchor)
    else:
        if page.count(START) != 1 or page.count(END) != 1 or page.index(END) < page.index(START):
            raise ValueError("Check dashboard markers")
        page = page.split(START)[0] + block + page.split(END)[1]
    style = '<style id="dashboard-css">' + css + '</style>'
    marker = '<style id="dashboard-css">'
    if marker in page:
        page = page.split(marker)[0] + style + page.split(marker)[1].split("</style>", 1)[1]
    else:
        page = page.replace("</head>", style + "</head>", 1)
    standalone = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SOC dashboard</title>
<style>body{{margin:0;background:#e1e9e6;color:#0b1a23}}main{{width:min(88%,1240px);margin:7vh auto}}</style>
{style}</head><body><main>{fragment}</main></body></html>
"""
    for target, content in ((HERE / "index.html", standalone), (SITE, page)):
        if not target.exists() or target.read_text(encoding="utf-8") != content:
            target.write_text(content, encoding="utf-8", newline="\n")
    print(f"Dashboard updated in both pages. Imported {len(rows)} records and {len(tests)} tests.")


if __name__ == "__main__":
    main()
