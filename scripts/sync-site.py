"""Refresh offline site data. Run with --check to detect drift."""
import sys, re, json
from pathlib import Path
from html import escape, unescape

root = Path(__file__).resolve().parents[1]
def read(path):
    return (root / path).read_text(encoding="utf-8")

def save(path, content):
    if read(path) == content:
        return
    if "--check" in sys.argv:
        raise SystemExit("Out of sync: " + path)
    (root / path).write_text(content, encoding="utf-8", newline="\n")

def integer(pattern, source):
    return int(re.search(pattern, source).group(1))

rules = read("ids/suricata/rules/local.rules")
login = read("siem/splunk/searches/failed-login-detection.spl")
beacon = read("detections/beaconing/beaconing_search.spl")
candidate = read("tests/evasion/local-rules-v2.txt")
session = read("docs/session.md")
notes = read("docs/browser-lab.md")
page = read("site/index.html")
script = read("site/script.js")
readme = read("README.md")
coverage = read("docs/attack-coverage.md")
keys = ["ping","scan","ip","dns","telnet","smb","login"]
files = ["icmp-sweep","port-scan","test-ip","test-dns","telnet","inbound-smb","failed-logins"]
lab = {}
lines = re.findall(r'^alert .*', rules, re.M)
assert len(lines) == 6
for key, line in zip(keys, lines):
    name, sid = re.search(r'msg:"([^"]+)".*sid:(\d+);', line).groups()
    rule = lab[key] = dict(name=name, id="SID " + sid)
    if key in ("ping", "scan"):
        rule.update(count=integer(r'count (\d+)', line), seconds=integer(r'seconds (\d+)', line))
assert "$EXTERNAL_NET any -> $HOME_NET 445" in lines[5]
lab["domain"] = re.search(r'content:"([^"]+)"', lines[3])[1]
lab["login"] = dict(name=re.search(r'^\| (Failed Login Detection)',login,re.M)[1],
    id="failed-login-detection.spl",count=integer(r'failed_attempts >= (\d+)',login),
    minutes=integer(r'span=(\d+)m',login))
lab["v2"] = dict(id="local-rules-v2.txt",count=integer(r'distinct_ports >= (\d+)',candidate),
    minutes=integer(r'span=(\d+)m',candidate))
lab["beacon"] = dict(name="Beaconing",id="beaconing_search.spl",count=integer(r'intervals>=(\d+)',beacon),
    max=float(re.search(r'variation<=([.\d]+)',beacon)[1]))
lab["period"] = integer(r'regular"\?(\d+)',read("detections/beaconing/beacon.sh"))
script = re.sub(r'^const lab = .*',lambda _: "const lab = "+json.dumps(lab,ensure_ascii=False),script,flags=re.M)
cards = re.findall(r'<article>.*?</article>',page.split('id="rules"')[1].split('</section>')[0],re.S)
assert len(cards)==7
assets = ["ids/suricata/rules/local.rules","siem/splunk/searches/failed-login-detection.spl",
          "siem/splunk/searches/success-after-failures.spl",
          "detections/beaconing/beaconing_search.spl","detections/beaconing/beacon.sh",
          "tests/evasion/local-rules-v2.txt"]
rows = [[v.strip() for v in r.split("|")[1:-1]] for r in coverage.splitlines() if r.startswith("|")][2:]
assert all(re.fullmatch(r"Written|Lab run \d{4}-\d{2}-\d{2}: (caught|missed)",row[2]) for row in rows), "Unknown coverage status"
for key, file, card in zip(keys, files, cards):
    rule = lab[key]
    path = "detections/sigma/"+file+".yml"
    assets.append(path)
    sigma = read(path)
    name = rule["name"]
    assert all(name in src and rule["id"] in src and file+".yml" in src for src in (readme,coverage))
    assert name == json.loads(re.findall(r'^title: (.+)',sigma,re.M)[-1])
    if "count" in rule:
        correlation = json.loads(re.search(r'^correlation: (.+)',sigma,re.M)[1])
        assert correlation["condition"] == {("gte" if key=="login" else "gt"):rule["count"]}
        assert correlation["timespan"] == (str(rule["minutes"])+"m" if key=="login" else str(rule["seconds"])+"s")
    trigger = json.loads(re.findall(r'^description: (.+)',sigma,re.M)[-1])
    assert trigger in session
    body = session.split("### "+name+" · "+rule["id"]+"\n\n")[1].split("\n")[0]
    status = next(row[2] for row in rows if name in row[1])
    check, follow = body.removeprefix(trigger).strip().split(". I ",1)
    new = f'<article><small>{rule["id"]} / {status}</small><h3>{escape(name)}</h3>'
    new += f'<p><b>Trigger</b> · {escape(trigger)}</p><p><b>Check</b> · {escape(check)}.</p><p><b>Next</b> · I {escape(follow)}</p>'
    new += f'<details><summary>Also written in Sigma</summary><pre>{escape(sigma)}</pre></details><small>{file}.yml</small></article>'
    page = page.replace(card,new)
for paragraph in readme.split("\n\n")[:2]:
    assert " ".join(paragraph.lstrip("# ").split()) in unescape(re.sub("<[^>]+>","",page))
tools = [row.split("|")[2].strip().replace(chr(96),"") for row in readme.split("## Tools & Technologies")[1].split("## Architecture")[0].splitlines() if row.startswith("|")][2:]
assert tools == re.findall(r'<span>(.*?)</span>',unescape(page.split('class="tools">')[1].split("</div>")[0]))
tbody = "".join("<tr>"+"".join(f'<td data-label="{key}">{escape(v)}</td>' for key,v in zip(["Technique","Detection","Status"],r))+"</tr>" for r in rows)
page = re.sub(r'<tbody>.*?</tbody>',lambda _: "<tbody>"+tbody+"</tbody>",page,flags=re.S)
for gap in coverage.split("## Known gaps")[1].splitlines():
    if gap.startswith("- "):
        assert escape(gap[2:]) in page
cases = re.findall(r'^\d+\. (.+?) · (.+?) Evidence and verdict',session,re.M)
commands = session.split("```spl\n")[1].split("```")[0].strip().splitlines()
assert len(commands)==7
rule_for = lambda command: re.search(r'signature_id"=(\d+)',command)
sources = ["SID "+rule_for(c)[1] if rule_for(c) else "failed-logins.yml" for c in commands]
# The last three cases show their saved search instead of a one-line command.
for name in ("success-after-failures.spl","beaconing_search.spl","local-rules-v2.txt"):
    text = read(next(path for path in assets if path.endswith("/"+name)))
    commands.append(re.split(r'^\|=+$',text,flags=re.M)[2].strip() if "|====" in text else text.strip())
    sources.append(name)
assert len(commands)==len(cases)==page.count('class="panel"')==10
replica = '<section id="replicate"><small>Reproduction / Closed lab</small><h2>Replicate this lab</h2>'
intro,review,safety = notes.split("## Reproduction")[1].strip().split("\n\n")
replica += f'<p>{intro}</p><p>{session.split("## 1. Configuration")[1].split("## 2.")[0].strip().replace(chr(96),"")}</p><p>{review}</p>'
replica += '<details><summary>Download the rules and searches</summary><div id="downloads"></div></details>'
for n, ((title,action),command,source) in enumerate(zip(cases,commands,sources),1):
    result = next(row[2] for row in rows if source in row[1])
    replica += f'<details><summary>{n:02} / {title}</summary><p>{action}</p><pre>{escape(command)}</pre><p>Result · {result}</p></details>'
replica += f'<p><strong>{safety}</strong></p></section>'
page = re.sub(r'<section id="replicate">.*?</section>',lambda _:replica,page,flags=re.S)
files = {path.split("/")[-1]:read(path) for path in assets}
script = re.sub(r'^const downloads = .*',lambda _: "const downloads = "+json.dumps(files),script,flags=re.M)
save("site/script.js",script)
save("site/index.html",page)
print("Checked 10 cases, 13 source downloads, coverage, rule parameters, hero and tools.")
