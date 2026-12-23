let monitor, studio
// Campaign time can pause or change speed. It never touches the real evidence view.
const simClock = (() => {
  let rate = 1, paused = false, base = performance.now(), held = 0
  const now = () => paused ? held : held+(performance.now()-base)*rate
  return {
    now,
    get paused() {return paused},
    get rate() {return rate},
    set(next) {
      held = now()
      base = performance.now()
      rate = next.rate ?? rate
      paused = next.paused ?? paused
    }
  }
})()
const announce = (name, detail={}) => document.dispatchEvent(new CustomEvent('sim:'+name,{detail}))
const choices = document.querySelectorAll('.choices button')
for (const choice of choices) {
  choice.addEventListener('click', () => {
    for (const button of choices) {
      const active = button === choice
      button.setAttribute('aria-pressed', String(active))
      document.getElementById(button.getAttribute('aria-controls')).hidden = !active
    }
  })
}

if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('hide');observer.unobserve(e.target)}}))
 document.querySelectorAll('section').forEach(s=>{if(s.getBoundingClientRect().top>innerHeight){s.classList.add('hide');observer.observe(s)}})
}

// Generated from the lab sources by scripts/sync-site.py
const lab = {"ping": {"name": "LAB IDS ICMP Sweep - Many Echo Requests from Single Source", "id": "SID 1000001", "count": 20, "seconds": 60}, "scan": {"name": "LAB IDS Possible Port Scan - Many SYN to Single Host", "id": "SID 1000002", "count": 30, "seconds": 60}, "ip": {"name": "LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP)", "id": "SID 1000003"}, "dns": {"name": "LAB IDS DNS Query for LAB TEST Domain", "id": "SID 1000004"}, "telnet": {"name": "LAB IDS Telnet Connection Attempt (cleartext protocol)", "id": "SID 1000005"}, "smb": {"name": "LAB IDS Inbound SMB Connection Attempt from External", "id": "SID 1000006"}, "domain": "lab-test-indicator.example", "login": {"name": "Failed Login Detection", "id": "failed-login-detection.spl", "count": 10, "minutes": 5}, "v2": {"id": "local-rules-v2.txt", "count": 20, "minutes": 5}, "beacon": {"name": "Beaconing", "id": "beaconing_search.spl", "count": 8, "max": 0.1}, "period": 30}
const el = id => document.getElementById(id)
const stages = [...el('stages').children]
const names = stages.map(item => item.textContent)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const samples = [...document.querySelectorAll('#samples button')]
const controls = [...document.querySelectorAll('.settings input,.settings select')]
const narrow = matchMedia('(max-width:760px)')
function fitMap() {
  el('network').querySelector('svg').setAttribute('viewBox',narrow.matches?'0 0 410 375':'0 0 900 235')
}
fitMap()
narrow.addEventListener('change',fitMap)
const advance = el('advance')
const isolate = el('isolate')
const label = key => lab[key].name + ' · ' + lab[key].id
let stage, active, busy, generation = 0, start, first, results, deadline, clock
el('attempts').value = lab.login.count
el('limits').textContent = 'I compare more than '+lab.scan.count+' SYN packets per destination in '+lab.scan.seconds+'s or more than '+lab.ping.count+' echoes per source in '+lab.ping.seconds+'s. Rule v2 adds a separate review for '+lab.v2.count+' distinct ports per pair in '+lab.v2.minutes+' min. I check '+lab.login.count+' failures per source in a '+lab.login.minutes+' min bucket. For beaconing I use at least '+lab.beacon.count+' gaps with relative spread ≤ '+lab.beacon.max+'.'

function write(id, line) {
  const box = el(id)
  if (id==='feed') box.classList.add('hit')
  box.textContent += (box.textContent ? '\n' : '') + line
  box.scrollTop = box.scrollHeight
}
function buttons() {
  if(document.querySelector('.pin[aria-pressed=true]')) el('tryPeak').textContent=active||busy?'View current simulation →':'Simulate '+document.querySelector('.pin[aria-pressed=true]').title.toLowerCase()+' →'
  advance.disabled = busy || stage === 5
  isolate.disabled = !active || stage < 2
  const shortcut=document.querySelector('.signal-sheet .contain')
  if(shortcut)shortcut.hidden=isolate.disabled
  controls.forEach(input => input.disabled = busy)
  samples.forEach(button => button.disabled = active || busy)
  advance.textContent = busy ? 'Injecting…' : stage === 5 ? 'Campaign complete' :
    active ? 'Inject '+names[stage] : 'Start the campaign'
  monitor?.controls()
}
function highlight(...ids) {
  if (!ids.length) routePackets(null)
  el('network').querySelectorAll('.node').forEach(node => node.classList.toggle('lit',ids.includes(node.id)))
  el('network').classList.toggle('flow',!!ids.length)
}
function reset() {
  if (el('network').closest('.telemetry')) traceEvent('reset')
  generation++
  simClock.set({paused:false})
  el('network').classList.remove('isolated','risk')
  el('feed').classList.remove('hit')
  clearInterval(clock)
  stage = 0
  active = busy = false
  results = []
  first = deadline = null
  el('progress').value = 0
  el('report').hidden = true
  el('stream').textContent = 'Waiting for input…'
  el('feed').textContent = 'No alerts yet.'
  el('host').textContent = 'Server · Ready'
  el('bytes').textContent = '0 B simulated'
  el('guide').textContent = 'Start, then inject each stage. I can isolate the server after initial access.'
  stages.forEach(item => item.className = '')
  highlight()
  buttons()
}
function sample(kind) {
  const rule = lab[kind]
  if (kind === 'scan' || kind === 'ping') {
    const slow = kind === 'scan' && el('speed').value === 'Slow'
    const total = rule.count + 1
    const windows = slow ? lab.v2.minutes*60/rule.seconds : 1
    const peak = Math.ceil(total/windows)
    const hit = peak > rule.count
    const review = kind === 'scan' && el('v2').checked && total >= lab.v2.count
    const alerts = hit ? [label(kind)] : []
    if (review) alerts.push('Rule v2 · '+lab.v2.id+' · review')
    return {logs:[kind === 'ping' ? 'ICMP / external → lab hosts' : 'TCP SYN / external → server',
      'Sample · '+total+' events / peak '+peak+' in '+rule.seconds+'s',
      ...(kind==='scan' ? [total+' distinct ports / one host pair'] : [])],
      metrics:{peak,total,v2:el('v2').checked}, alerts, reason:slow ? 'No alert — evaded in this synthetic sample' : 'No alert'}
  }
  if (kind === 'login') {
    const attempts = Number(el('attempts').value)
    return {attempts,logs:['AUTH / one source → server',attempts+' failures in one '+rule.minutes+' min bucket'],
      alerts:attempts >= rule.count ? [label(kind)] : [],reason:'No alert · below login threshold'}
  }
  if (kind === 'beacon') {
    const random = el('interval').value === 'Random'
    const gaps = Array.from({length:rule.count},(_,i)=>random ?
      (i%2 ? 40 : 10)+Math.floor(Math.random()*10) : lab.period)
    const mean = gaps.reduce((a,b)=>a+b,0)/gaps.length
    const spread = Math.sqrt(gaps.reduce((s,n)=>s+(n-mean)**2,0)/(gaps.length-1))
    return {intervals:gaps.length,spread:spread/mean,logs:['FLOW / server → external peer',...gaps.map(n=>'Connection start · +'+n+'s'),
      'Relative spread '+(spread/mean).toFixed(3)],alerts:gaps.length>=rule.count && spread/mean<=rule.max ?
      [rule.name+' · '+rule.id] : [],reason:'No alert · irregular gaps'}
  }
  if (kind === 'smb') return {logs:['SMB / server → workstation A','SMB / server → workstation B'],
    alerts:[],reason:'No alert · '+label('smb')+' checks external sources only.'}
  return {logs:['DNS / long encoded-looking label · simulated','Query · [synthetic-label].transfer.example'],
    alerts:[],reason:'No alert · '+label('dns')+' only matches '+lab.domain+'.'}
}
function finish(stopped) {
  clearInterval(clock)
  generation++
  active = busy = false
  el('network').classList.toggle('isolated',stopped)
  el('network').classList.toggle('risk',!stopped)
  const outcome = stopped ? 'Server isolated. Exfiltration stopped.' : 'Exfiltration completed in the simulation.'
  if (stopped) el('bytes').textContent = '0 B released · isolated'
  el('host').textContent = stopped ? 'Server · Isolated' : 'Server · Compromised'
  el('guide').textContent = outcome+' Reset to play again.'
  highlight()
  const card = el('report')
  card.hidden = false
  card.innerHTML = '<small>Simulated incident report</small><h3>'+outcome+'</h3><ol>'+
    names.map((name,i)=>'<li>'+name+' · '+(results[i]||'Stopped')+'</li>').join('')+
    '</ol><p>Time to first detection · '+(first===null?'None':first+' s')+' (simulated clock)</p>'
  traceEvent('end',stopped?'Stopped':'Complete',outcome)
  stage = 5
  buttons()
  monitor.finishRun(outcome)
  if(!studio?.open && !monitor.visible() && document.querySelector('.signal-sheet')?.hidden!==false)card.scrollIntoView({block:'nearest',behavior:'instant'})
}
function transfer() {
  el('network').classList.add('risk')
  deadline = simClock.now()+8000
  announce('transfer')
  function tick() {
    const left = Math.max(0,deadline-simClock.now())
    el('bytes').textContent = Math.floor((8000-left)/1000)*128+' B simulated · queued'
    el('guide').textContent = 'Isolate the server within '+Math.ceil(left/1000)+' s to stop release.'
    monitor.clock(Math.ceil(left/1000))
    if (left===0) {
      results.push('Missed')
      el('progress').value = 5
      el('bytes').textContent = '1,024 B simulated · released'
      finish(false)
    }
  }
  advance.textContent = 'Transfer pending'
  tick()
  clock = setInterval(tick,200)
}
async function play(kinds, button) {
  if (busy || !el('attempts').reportValidity()) return
  if (!active) {
    reset()
    start = simClock.now()
    el('stream').textContent = ''
    el('feed').textContent = ''
  }
  const token = generation
  busy = true
  buttons()
  studio?.reveal()
  if(active && !studio?.open && !monitor.visible() && innerWidth<=1100) document.querySelector('.trace').scrollIntoView({block:'start',behavior:'instant'})
  const before = button.textContent
  if (!active) {
    button.textContent = 'Injecting…'
    document.querySelector('.trace').scrollIntoView({block:'center',behavior:'instant'})
  }
  // Poll the campaign clock so pause and speed apply to a sample that is already running.
  const pause = () => new Promise(resolve=>{
    const until = simClock.now()+(studio?.open ? 900 : 370)
    const check = () => token!==generation || simClock.now()>=until ? resolve() : setTimeout(check,30)
    check()
  })
  let detected = false
  for (const kind of kinds) {
    highlight('server',...(['smb','ping'].includes(kind)?['desks']:['wall','internet']))
    routePackets(kind)
    const event = sample(kind)
    announce('sample',{kind,event})
    for (const line of event.logs) {
      if (token!==generation) return
      write('stream','› '+line)
      traceEvent(kind,'Checking',line)
      if (!reduced.matches) await pause()
    }
    if (token!==generation) return
    traceEvent(kind,event.alerts.length?'Detected':'No match',event.alerts.length?event.alerts.join(' / '):event.reason,event)
    if (event.alerts.length) {
      if (el('feed').textContent==='No alerts yet.') el('feed').textContent=''
      if(first===null) first=((simClock.now()-start)/1000).toFixed(2)
      detected = true
      event.alerts.forEach(alert=>write('feed','MATCH · '+alert))
      write('stream','↳ '+event.alerts.join(' / '))
    } else write('stream',event.reason)
  }
  if (active && stage===4) return transfer()
  busy = false
  highlight()
  if (active) {
    results.push(detected?'Detected':'Missed')
    stages[stage].className = 'done'
    stage++
    el('progress').value = stage
    stages[stage].className = 'now'
    if (stage>=2) el('host').textContent = 'Server · Compromised (scenario)'
    el('guide').textContent = results.at(-1)+' · '+(stage===2?'I assume access for this story. Failures alone do not prove it. ':'')+'Next up · '+names[stage]
  } else {
    button.textContent = before
    el('guide').textContent = 'Simulated sample · '+(detected?'Detected':'No alert')+' · see the event stream.'
  }
  if (!el('feed').textContent) el('feed').textContent='No alerts yet.'
  buttons()
}
advance.onclick = () => {
  if (!active) {
    reset()
    active = true
    monitor.begin()
    start = simClock.now()
    el('stream').textContent = 'Campaign started · synthetic events only'
    el('feed').textContent = ''
    stages[0].className = 'now'
    el('guide').textContent = 'Inject the first stage to review the discovery events.'
    buttons()
  } else play([['ping','scan'],['login'],['beacon'],['smb'],['dns']][stage],advance)
}
isolate.onclick = () => {
  if (deadline && simClock.now()>=deadline) return
  finish(true)
}
el('reset').onclick = () => {
  monitor.clear()
  reset()
  samples.forEach(b=>b.textContent=b.dataset.label)
}
samples.forEach(b=>{
  b.dataset.label=b.textContent
  b.onclick=()=>play([b.dataset.kind],b)
})
reset()

const downloads = {"local.rules": "# =============================================================================\n# local.rules \u2014 Custom Suricata rules for the SOC Detection Engineering Lab\n# Author: Ibrahim Alborno\n#\n# Purpose: LAB VISIBILITY rules. These are deliberately simple, harmless,\n# detection-only rules that help a student SOC see common discovery/scan\n# behavior in a home lab. They do not exploit, block (unless your Suricata\n# runs in IPS mode \u2014 by default these are alert rules), or reference any\n# real third-party indicators.\n#\n# SID range: 1000001+ is the standard local/custom range.\n# Revision: bump \"rev\" when you change a rule's logic, and note the change\n# in rule-documentation.md.\n#\n# Variables: $HOME_NET and $EXTERNAL_NET come from suricata.yaml. Make sure\n# $HOME_NET actually matches your lab networks, or these rules are theater.\n#\n# Validate before loading:  suricata -T -c /etc/suricata/suricata.yaml\n# (adjust the path to your install)\n# =============================================================================\n\n# -----------------------------------------------------------------------------\n# SID 1000001 \u2014 ICMP ping sweep pattern\n# One external/lab source sending ICMP echo requests to many hosts in a\n# short window. Uses thresholding so one ping doesn't fire it.\n# ATT&CK: T1018 Remote System Discovery (partial \u2014 network discovery behavior)\n# -----------------------------------------------------------------------------\nalert icmp $EXTERNAL_NET any -> $HOME_NET any (msg:\"LAB IDS ICMP Sweep - Many Echo Requests from Single Source\"; itype:8; detection_filter:track by_src, count 20, seconds 60; classtype:attempted-recon; sid:1000001; rev:1;)\n\n# Variant note: in many home labs the \"attacker\" is inside $HOME_NET too\n# (your own test machine). If your sensor sits where lab-internal sweeps\n# originate from HOME_NET addresses, use the rule below INSTEAD and expect\n# it to fire on your own testing \u2014 that's the tuning lesson.\n# alert icmp $HOME_NET any -> $HOME_NET any (msg:\"LAB IDS ICMP Sweep - Internal\"; itype:8; detection_filter:track by_src, count 20, seconds 60; classtype:attempted-recon; sid:1000011; rev:1;)\n\n# -----------------------------------------------------------------------------\n# SID 1000002 \u2014 TCP port scan pattern (SYNs to many ports, one target)\n# detection_filter counts events per destination so a normal client making\n# a few connections does not trip it; a scanner touching many ports does.\n# Tune the count to your baseline \u2014 web browsing and updates can be chatty.\n# ATT&CK: T1046 Network Service Discovery\n# -----------------------------------------------------------------------------\nalert tcp $EXTERNAL_NET any -> $HOME_NET any (msg:\"LAB IDS Possible Port Scan - Many SYN to Single Host\"; flags:S; detection_filter:track by_dst, count 30, seconds 60; classtype:attempted-recon; sid:1000002; rev:1;)\n\n# -----------------------------------------------------------------------------\n# SID 1000003 \u2014 Outbound connection to a LAB TEST indicator\n# The destination below is an RFC 5737 documentation address\n# (203.0.113.0/24 is TEST-NET-3, reserved for examples \u2014 it is NOT a real\n# malicious IP). Replace it in YOUR lab with an indicator you control\n# (e.g. a test VM) to practice the \"known-bad destination\" workflow safely.\n# Do not paste public threat-intel IPs into a portfolio repo as if they\n# were findings from your lab.\n# -----------------------------------------------------------------------------\nalert tcp $HOME_NET any -> 203.0.113.10 any (msg:\"LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP)\"; classtype:trojan-activity; sid:1000003; rev:1;)\n\n# -----------------------------------------------------------------------------\n# SID 1000004 \u2014 DNS query for a LAB TEST domain\n# \"lab-test-indicator.example\" uses the reserved .example TLD \u2014 it cannot\n# resolve on the real internet. Use it to verify your DNS visibility path:\n# querying it from a lab host should fire this rule. Replace with domains\n# you control for further tests; never use a real malware domain here.\n# -----------------------------------------------------------------------------\nalert dns $HOME_NET any -> any any (msg:\"LAB IDS DNS Query for LAB TEST Domain\"; dns.query; content:\"lab-test-indicator.example\"; nocase; classtype:trojan-activity; sid:1000004; rev:1;)\n\n# -----------------------------------------------------------------------------\n# SID 1000005 \u2014 Cleartext protocol use to watch: Telnet connection attempt\n# Telnet (TCP/23) has no business in a modern lab. This fires on the SYN to\n# port 23 so even an attempted connection is visible. If you intentionally\n# run a telnet honeypot/test service, scope this rule to exclude it and\n# write down why in rule-documentation.md.\n# -----------------------------------------------------------------------------\nalert tcp $HOME_NET any -> $HOME_NET 23 (msg:\"LAB IDS Telnet Connection Attempt (cleartext protocol)\"; flags:S; classtype:policy-violation; sid:1000005; rev:1;)\n\n# -----------------------------------------------------------------------------\n# SID 1000006 \u2014 SMB connection attempt from outside HOME_NET\n# File-sharing ports should never be reachable from outside the lab.\n# Fires on inbound SYN to TCP/445. (A similar rule for 139 is easy to add;\n# one is enough to teach the pattern.)\n# -----------------------------------------------------------------------------\nalert tcp $EXTERNAL_NET any -> $HOME_NET 445 (msg:\"LAB IDS Inbound SMB Connection Attempt from External\"; flags:S; classtype:attempted-admin; sid:1000006; rev:1;)\n\n# =============================================================================\n# End of local rules. Keep this file small and understood: six rules you\n# can explain beat sixty rules you copied.\n# =============================================================================\n", "failed-login-detection.spl": "|==============================================================================\n| Failed Login Detection\n|------------------------------------------------------------------------------\n| Purpose : Find sources/users with a burst of failed logons \u2014 the classic\n|           brute-force / password-spraying shape (MITRE ATT&CK T1110).\n| Author  : Ibrahim Alborno (SOC lab)\n|\n| *** PLACEHOLDERS \u2014 EDIT BEFORE USE ***\n|   index=PLACEHOLDER_INDEX        e.g. index=auth, index=wineventlog, index=main\n|   sourcetype=PLACEHOLDER         e.g. sourcetype=WinEventLog:Security,\n|                                  sourcetype=linux_secure\n|   Field names (user, src, dest) differ per data source in real Splunk\n|   environments. Confirm yours with a quick:  | head 20  on raw events, or\n|   check your CIM / data model mappings, then adjust the fields below.\n|\n| Threshold: the \">= 10 in 5 minutes\" below is a STARTING VALUE for a lab,\n| not a universal truth. Tune it against your own baseline and record what\n| you chose in docs/detection-engineering.md.\n|==============================================================================\n\nindex=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE\n    (EventCode=4625 OR \"Failed password\" OR action=failure OR status=failure)\n| bin _time span=5m\n| stats count AS failed_attempts,\n        values(user) AS users_targeted,\n        dc(user) AS distinct_users,\n        earliest(_time) AS first_seen,\n        latest(_time) AS last_seen\n        BY _time, src\n| where failed_attempts >= 10\n| eval first_seen=strftime(first_seen, \"%Y-%m-%d %H:%M:%S\"),\n       last_seen=strftime(last_seen, \"%Y-%m-%d %H:%M:%S\")\n| sort - failed_attempts\n| table _time, src, users_targeted, distinct_users, failed_attempts, first_seen, last_seen\n\n|==============================================================================\n| Reading the results:\n|   - One user, many failures  -> possible brute force against that account.\n|   - Many users, one failure each (distinct_users high, count similar)\n|                              -> possible password spraying shape.\n|   - Follow up: did a SUCCESS follow for the same src/user? Run\n|     authentication-monitoring.spl and look right after last_seen.\n| Next steps: incident-response/playbooks/suspicious-login.md\n|==============================================================================\n", "success-after-failures.spl": "|==============================================================================\n| Successful Logon After Failure Burst (Alert 2)\n|------------------------------------------------------------------------------\n| Purpose : Find a successful logon that follows a burst of failures for the\n|           same account and source. It can mean a guessed password\n|           (MITRE ATT&CK T1110).\n| Author  : Ibrahim Alborno (SOC lab)\n|\n| *** PLACEHOLDERS - EDIT BEFORE USE ***\n|   index=PLACEHOLDER_INDEX and sourcetype=PLACEHOLDER_SOURCETYPE, as in\n|   failed-login-detection.spl. Confirm the user, src and dest fields first.\n|\n| Threshold: 10 failures in the 5 minutes before the success. This matches\n| failed-login-detection.spl, but the 5 minutes slide with each event, so a\n| burst cannot hide by crossing a fixed time block.\n|==============================================================================\n\nindex=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE\n    (EventCode=4624 OR EventCode=4625 OR \"Accepted password\" OR \"Failed password\")\n| eval outcome=if(EventCode=4625 OR searchmatch(\"Failed password\"), \"failure\", \"success\")\n| sort 0 _time\n| streamstats time_window=5m count(eval(outcome=\"failure\")) AS recent_failures BY src, user\n| where outcome=\"success\" AND recent_failures >= 10\n| table _time, src, user, dest, recent_failures\n\n|==============================================================================\n| Next steps: treat it as a possible account compromise and follow\n| incident-response/playbooks/suspicious-login.md\n|==============================================================================\n", "beaconing_search.spl": "``` I select one outbound connection-start record per session using my lab zone fields. ```\nindex=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE src_zone=home dest_zone=external event_type=connection_start\n``` I put each host pair in time order. ```\n| sort 0 src dest _time\n``` I keep the previous timestamp for this pair. ```\n| streamstats current=f window=1 last(_time) AS previous BY src dest\n``` I calculate the interval in seconds. ```\n| eval gap=_time-previous\n``` I drop the first event for each pair. ```\n| where isnotnull(gap)\n``` I measure the average and spread of the intervals. ```\n| stats count AS intervals avg(gap) AS mean_seconds stdev(gap) AS spread BY src dest\n``` I skip short samples and zero averages. ```\n| where intervals>=8 AND mean_seconds>0\n``` I scale the spread by the average. ```\n| eval variation=spread/mean_seconds\n``` I use 10 percent as a starting point for review. ```\n| where variation<=0.1\n``` I review the most regular pairs first. ```\n| sort 0 variation\n", "beacon.sh": "#!/bin/sh\n# Synthetic CSV only. No network connections.\nset -eu\ncase \"${1:-regular}\" in regular|random) ;; *) echo \"Choose regular or random\" >&2; exit 2;; esac\nawk -v mode=\"${1:-regular}\" 'BEGIN {\n srand()\n print \"epoch,src,dest,src_zone,dest_zone,event_type,sample\"\n for(t=0;t<600;t+=(mode==\"regular\"?30:10+int(rand()*41)))\n print 1700000000+t \",lab-client,lab-peer,home,external,connection_start,synthetic-\" mode\n}'\n", "local-rules-v2.txt": "# Offline Splunk comparison only. I count distinct ports per pair to separate repeated requests from broader activity. I keep SID 1000002 unchanged.\nindex=PLACEHOLDER_INDEX sourcetype=PLACEHOLDER_SOURCETYPE src_zone=external dest_zone=home protocol=tcp flags=S\n| bin _time span=5m\n| stats count AS packets dc(dest_port) AS distinct_ports BY _time src dest\n| sort 0 - distinct_ports\n\n| where distinct_ports >= 20\n", "icmp-sweep.yml": "title: \"LAB IDS ICMP Sweep - Many Echo Requests from Single Source Events\"\nid: \"13aa4cdb-cad0-49ba-96a6-2236e0dd6782\"\nstatus: \"test\"\ndescription: \"I select individual events for the count rule.\"\nreferences: [\"https://attack.mitre.org/techniques/T1018/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Health checks\"]\nlevel: \"medium\"\ntags: [\"attack.t1018\"]\nname: \"icmp_sweep_events\"\nlogsource: {\"category\": \"firewall\"}\ndetection: {\"selection\": {\"protocol\": \"icmp\", \"icmp_type\": 8, \"src_zone\": \"external\", \"dest_zone\": \"home\"}, \"condition\": \"selection\"}\n---\ntitle: \"LAB IDS ICMP Sweep - Many Echo Requests from Single Source\"\nid: \"966d4602-1133-4ab8-99ef-0b37a22b74a5\"\nstatus: \"test\"\ndescription: \"External echo requests to my lab, grouped by source. The filter uses 20 requests in 60 seconds.\"\nreferences: [\"https://attack.mitre.org/techniques/T1018/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Health checks\"]\nlevel: \"medium\"\ntags: [\"attack.t1018\"]\ncorrelation: {\"type\": \"event_count\", \"rules\": [\"icmp_sweep_events\"], \"group-by\": [\"src_ip\"], \"timespan\": \"60s\", \"condition\": {\"gt\": 20}}\n", "port-scan.yml": "title: \"LAB IDS Possible Port Scan - Many SYN to Single Host Events\"\nid: \"cf0b7c18-7b6b-4388-a84d-44d36f53f8f3\"\nstatus: \"test\"\ndescription: \"I select individual events for the count rule.\"\nreferences: [\"https://attack.mitre.org/techniques/T1046/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Software updates\"]\nlevel: \"medium\"\ntags: [\"attack.t1046\"]\nname: \"port_scan_events\"\nlogsource: {\"category\": \"firewall\"}\ndetection: {\"selection\": {\"protocol\": \"tcp\", \"flags\": \"S\", \"src_zone\": \"external\", \"dest_zone\": \"home\"}, \"condition\": \"selection\"}\n---\ntitle: \"LAB IDS Possible Port Scan - Many SYN to Single Host\"\nid: \"ab0336bb-7d44-4e9e-a419-8a5e5682488a\"\nstatus: \"test\"\ndescription: \"External TCP SYN packets to one lab host. The filter uses 30 packets in 60 seconds. It counts packets, not distinct ports.\"\nreferences: [\"https://attack.mitre.org/techniques/T1046/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Software updates\"]\nlevel: \"medium\"\ntags: [\"attack.t1046\"]\ncorrelation: {\"type\": \"event_count\", \"rules\": [\"port_scan_events\"], \"group-by\": [\"dest_ip\"], \"timespan\": \"60s\", \"condition\": {\"gt\": 30}}\n", "test-ip.yml": "title: \"LAB IDS Outbound Connection to LAB TEST Indicator (documentation IP)\"\nid: \"e226ec2e-5755-4556-9fce-233387100699\"\nstatus: \"test\"\ndescription: \"A lab host sends TCP traffic to 203.0.113.10, a documentation address.\"\nreferences: [\"https://attack.mitre.org/techniques/T1071/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Planned lab traffic\"]\nlevel: \"medium\"\nlogsource: {\"category\": \"firewall\"}\ndetection: {\"selection\": {\"protocol\": \"tcp\", \"src_zone\": \"home\", \"dest_ip\": \"203.0.113.10\"}, \"condition\": \"selection\"}\n", "test-dns.yml": "title: \"LAB IDS DNS Query for LAB TEST Domain\"\nid: \"a49c9a30-54e6-4a74-9d95-215cc54e0b23\"\nstatus: \"test\"\ndescription: \"A DNS query from my lab contains lab-test-indicator.example, ignoring case.\"\nreferences: [\"https://attack.mitre.org/techniques/T1071/004/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Resolver tests\"]\nlevel: \"medium\"\nlogsource: {\"category\": \"dns\"}\ndetection: {\"selection\": {\"src_zone\": \"home\", \"query|contains\": \"lab-test-indicator.example\"}, \"condition\": \"selection\"}\n", "telnet.yml": "title: \"LAB IDS Telnet Connection Attempt (cleartext protocol)\"\nid: \"946af282-4437-4240-93fa-0b2a4f09d421\"\nstatus: \"test\"\ndescription: \"A lab host sends a TCP SYN to another lab address on port 23.\"\nreferences: [\"https://attack.mitre.org/techniques/T1021/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Legacy administration\"]\nlevel: \"medium\"\nlogsource: {\"category\": \"firewall\"}\ndetection: {\"selection\": {\"protocol\": \"tcp\", \"flags\": \"S\", \"src_zone\": \"home\", \"dest_zone\": \"home\", \"dest_port\": 23}, \"condition\": \"selection\"}\n", "inbound-smb.yml": "title: \"LAB IDS Inbound SMB Connection Attempt from External\"\nid: \"53ca33c7-1fb1-4692-b887-1c4a4dcd7521\"\nstatus: \"test\"\ndescription: \"An external source sends a TCP SYN to a lab address on port 445.\"\nreferences: [\"https://attack.mitre.org/techniques/T1021/002/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Approved file sharing\"]\nlevel: \"medium\"\nlogsource: {\"category\": \"firewall\"}\ndetection: {\"selection\": {\"protocol\": \"tcp\", \"flags\": \"S\", \"src_zone\": \"external\", \"dest_zone\": \"home\", \"dest_port\": 445}, \"condition\": \"selection\"}\n", "failed-logins.yml": "title: \"Failed Login Detection Events\"\nid: \"1531b6b6-5587-42be-8d87-ad60c7975c33\"\nstatus: \"test\"\ndescription: \"I select individual events for the count rule.\"\nreferences: [\"https://attack.mitre.org/techniques/T1110/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Stale saved passwords\"]\nlevel: \"medium\"\ntags: [\"attack.t1110\"]\nname: \"failed_logins_events\"\nlogsource: {\"category\": \"authentication\"}\ndetection: {\"selection\": [{\"EventCode\": 4625}, {\"message|contains\": \"Failed password\"}, {\"action\": \"failure\"}, {\"status\": \"failure\"}], \"condition\": \"selection\"}\n---\ntitle: \"Failed Login Detection\"\nid: \"fdb248b0-6b72-4c86-b5a3-a3c242ad7a77\"\nstatus: \"test\"\ndescription: \"At least 10 failures from one source in a five-minute bucket, across accounts.\"\nreferences: [\"https://attack.mitre.org/techniques/T1110/\"]\nauthor: \"Ibrahim Alborno\"\nfalsepositives: [\"Stale saved passwords\"]\nlevel: \"medium\"\ntags: [\"attack.t1110\"]\ncorrelation: {\"type\": \"event_count\", \"rules\": [\"failed_logins_events\"], \"group-by\": [\"src\"], \"timespan\": \"5m\", \"condition\": {\"gte\": 10}}\n"}
for (const [name, source] of Object.entries(downloads)) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([source], {type:'text/plain'}))
  a.download = name
  a.textContent = name+' ↓'
  el('downloads').append(a)
}


let followPeaks
// Synthetic signal landscape. The surface rolls on its own, lifts under the pointer and ripples when touched.
function buildTerrain() {
  const canvas = el('terrain')
  const ctx = canvas.getContext('2d')
  const mint = '#79f7de'
  const peaks = [[.26,.40,146],[.58,.29,184],[.79,.46,130]]
  const rows = 68, columns = 120
  let phase = .5, yaw = 0, sweepStart, playing = false
  let paused = false, visible = true, frame, time = 0, last = 0
  const pointer = {x:.5,z:.5,goalX:.5,goalZ:.5,strength:0,goal:0,turn:0}
  let ripples = [], lastRipple = 0
  const bump = (x,z,a,b,w) => Math.exp(-((x-a)**2+(z-b)**2)/w)
  const options = [
    ['Ping sweep','ping','I count echo requests from one source.'],
    ['Port scan','scan','I compare incoming SYN packets for one destination.'],
    ['Beaconing','beacon','I compare the timing of repeated outbound connections.']
  ]
  let selected = 1
  function selectPeak(index) {
    selected=index
    const [name,key,description]=options[index]
    const rule=lab[key]
    el('scenario').textContent=name+' · '+rule.id
    el('scenarioText').textContent=description+' '+(key==='beacon'?
      'At least '+rule.count+' intervals with relative spread ≤ '+rule.max+'.':
      'More than '+rule.count+' in '+rule.seconds+' seconds.')
    pins.forEach((pin,i)=>pin.setAttribute('aria-pressed',String(i===index)))
    el('tryPeak').textContent=active||busy?'View current simulation →':'Simulate '+name.toLowerCase()+' →'
  }
  const pins=options.map(([name],i)=>{
    const pin=document.createElement('button')
    pin.className='pin'
    pin.textContent='0'+(i+1)
    pin.setAttribute('aria-label','Select '+name)
    pin.title=name
    pin.onclick=()=>selectPeak(i)
    canvas.parentNode.append(pin)
    return pin
  })
  selectPeak(selected)
  el('tryPeak').onclick=()=>{
    if(playing) button.click()
    if(active||busy){
      studio?.reveal()
      el('guide').scrollIntoView({block:'center'})
      return
    }
    samples.find(b=>b.dataset.kind===options[selected][1]).click()
  }
  // The mountains never change shape, so their heights are calculated once.
  function ground(x,z) {
    let height = 7*Math.sin(21*x+z*7)*Math.cos(z*12)+4*Math.sin(z*29-x*9), rise = 0
    for (const [a,b,h] of peaks) {
      const r = bump(x,z,a,b,.013)
      rise = Math.max(rise,r)
      height += h*(.66*r+.34*r**7)*(1+.12*Math.sin(50*x+12*z)+.06*Math.cos(80*z))
    }
    height += 32*bump(x,z,.45,.62,.05)+18*bump(x,z,.84,.22,.024)
    // Peaks ride the swell less than open ground, so their buttons stay easy to select.
    return {x,z,height,calm:1-.85*rise,
      offset:6*Math.sin(46*x+z*14)*Math.sin(12*z)+3*Math.sin(89*x+z*32)}
  }
  const grid = Array.from({length:rows+1},(_,j)=>Array.from({length:columns+1},(_,i)=>ground(i/columns,j/rows)))
  const summits = peaks.map(([a,b])=>ground(a,b))
  const horizon = () => innerWidth<760?195:222
  function wave(x,z) {
    let height = 18*Math.sin(x*9.5-time*1.35+z*4)+11*Math.sin(z*15-time*1.8+x*5)+4*Math.sin((x+z)*23+time*1.1)
    if (pointer.strength>.01) height += 34*pointer.strength*bump(x,z,pointer.x,pointer.z,.012)
    for (const {x:a,z:b,at,power} of ripples) {
      const age = time-at, distance = Math.hypot(x-a,(z-b)*.7)
      const front = distance-age*.34
      if (Math.abs(front)<.16) height += power*Math.exp(-age*1.15)*Math.exp(-((front/.06)**2))*Math.cos(front*52)
    }
    return height
  }
  function project({x,z,height,calm,offset}) {
    const u = x + yaw*(z-.5)
    height += wave(x,z)*calm
    height += (playing?28:0)*Math.exp(-(((x-phase)*16)**2))
    return [300+(u-.5)*(585+240*z),horizon()+228*z-height*.88+offset]
  }
  function line(points,color,width=1) {
    ctx.beginPath()
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.stroke()
  }
  // The drawing stretches to fill the screen. Markers are corrected so they stay round.
  function dot(x,y,r) {
    const stretch=(canvas.width/600)/(canvas.height/520)
    ctx.ellipse(x,y,r/Math.max(1,stretch),r*Math.min(1,stretch),0,0,2*Math.PI)
  }
  function draw() {
    const w = canvas.width
    ctx.setTransform(w/600,0,0,canvas.height/520,0,0)
    ctx.clearRect(0,0,600,520)
    const glow = ctx.createRadialGradient(320,235,6,320,235,290)
    glow.addColorStop(0,'#21f9e026')
    glow.addColorStop(1,'#21f9e000')
    ctx.fillStyle=glow
    ctx.fillRect(0,0,600,520)
    const grad = ctx.createLinearGradient(0,100,0,472)
    grad.addColorStop(0,'#b4fff2')
    grad.addColorStop(.45,mint)
    grad.addColorStop(.82,'#208795')
    grad.addColorStop(1,'#0d3449')
    let back
    for (let j=0;j<=rows;j++) {
      const row = grid[j].map(project)
      ctx.beginPath()
      for(const [x,y] of row) ctx.lineTo(x,y)
      // Fill only as deep as the rows behind can reach. Filling to the bottom every time is slow.
      const floor = horizon()+228*j/rows+95
      ctx.lineTo(760,floor)
      ctx.lineTo(-160,floor)
      ctx.fillStyle='#071624'
      ctx.fill()
      if (back) {
        ctx.beginPath()
        for(let k=0;k<=columns;k+=2) if(row[k][1]>back[k][1]) {
          ctx.moveTo(...back[k])
          ctx.lineTo(...row[k])
        }
        ctx.strokeStyle='#51dece5e'
        ctx.lineWidth=.72
        ctx.stroke()
      }
      line(row,grad,j%4===0?.85:.45)
      back=row
    }
    // Soften the lower edge, because it lifts off the bottom of the screen during the scroll.
    const edge=ctx.createLinearGradient(0,390,0,512)
    edge.addColorStop(0,'#0000')
    edge.addColorStop(1,'#000')
    ctx.globalCompositeOperation='destination-out'
    ctx.fillStyle=edge
    ctx.fillRect(0,390,600,130)
    ctx.globalCompositeOperation='source-over'
    if(playing) {
      const x=phase*600
      const light=ctx.createLinearGradient(x-80,0,x+2,0)
      light.addColorStop(0,'#79f7de00')
      light.addColorStop(1,'#79f7de40')
      ctx.fillStyle=light
      ctx.fillRect(x-80,50,80,390)
      line([[x,55],[x,440 ]],mint,1.6)
    }
    summits.forEach((summit,i)=>{
      const [x,y] = project(summit)
      const strength=playing?Math.exp(-(((summit.x-phase)*9)**2)):i===selected?.6+.4*Math.sin(time*2.4):0
      ctx.shadowColor=mint
      ctx.shadowBlur=15
      ctx.fillStyle=mint
      ctx.beginPath()
      dot(x,y,5+strength*2)
      ctx.fill()
      ctx.shadowBlur=0
      ctx.strokeStyle='#cafff8'
      ctx.beginPath()
      dot(x,y,12+strength*12)
      ctx.stroke()
      
      ctx.font='bold 15px monospace'
      ctx.fillStyle='#fff7f5'
      pins[i].style.left=(x/6)+'%'
      pins[i].style.top=(y/5.2)+'%'
    })
  }
  const button=el('sweep')
  const story=canvas.closest('header')
  const chart=canvas.closest('.scope')
  let quality=Math.min(1.5,devicePixelRatio), slow=0, scrolled=0, drawn=0, cost=16
  addEventListener('scroll',()=>{
    scrolled=performance.now()
    // The browser reports pointer moves while the page scrolls under a still mouse. Let the ground settle instead.
    if(scrollY>20) leave()
  },{passive:true})
  function size(){
    canvas.width=Math.min(1920,Math.round(canvas.clientWidth*quality))
    canvas.height=Math.round(canvas.width*canvas.clientHeight/Math.max(1,canvas.clientWidth))
  }
  function tick(t) {
    frame=null
    if(!moving()) return
    const step=Math.min(.05,(t-last)/1000)
    // If a device cannot keep up, draw fewer pixels before dropping frames.
    slow=t-last>34&&t-last<400 ? slow+1 : Math.max(0,slow-.5)
    // Wait until the page is still, because a change in sharpness shows during a scroll.
    if(slow>24&&quality>.75&&t-scrolled>400) {
      quality=Math.max(.75,quality*.75)
      slow=0
      size()
    }
    const before=last
    last=t
    if(!paused) time+=step
    const follow=1-Math.exp(-step*7)
    pointer.x+=(pointer.goalX-pointer.x)*follow
    pointer.z+=(pointer.goalZ-pointer.z)*follow
    pointer.strength+=(pointer.goal-pointer.strength)*follow
    ripples=ripples.filter(r=>time-r.at<3.2)
    if(playing) {
      phase=Math.min(1,(t-sweepStart)/3400)
      yaw=.13*Math.sin(phase*2*Math.PI)
      if(phase>=1) {
        playing=false
        button.textContent='↻ Sweep'
        el('signal').textContent='Complete'
      }
    } else yaw+=(pointer.turn-yaw)*follow*.6
    // Drawing the ground is the slowest part of the page. While it scrolls, draw it less often,
    // and much less often on a computer that needs a long time for each drawing.
    if(drawn===before) cost+=(Math.min(200,t-before)-cost)*.2
    if(chart.style.opacity!=='0'&&(t-scrolled>160||t-drawn>(cost>28?110:30))) {
      drawn=t
      draw()
    }
    followPeaks?.()
    start()
  }
  const moving=()=>visible&&!reduced.matches&&(!paused||playing)
  function start(){
    if(!frame&&moving()) frame=requestAnimationFrame(tick)
  }
  button.onclick=()=>{
    playing=!playing&&!reduced.matches
    button.textContent=playing?'■ Stop':'↻ Sweep'
    el('signal').textContent=playing?'Scanning':reduced.matches?'Complete':'Stopped'
    sweepStart=performance.now()
    start()
  }
  const pause=document.createElement('button')
  pause.type='button'
  pause.id='waves'
  pause.textContent='Pause'
  pause.setAttribute('aria-label','Pause waves')
  pause.hidden=reduced.matches
  chart.querySelector('.scopeTop').append(pause)
  pause.onclick=()=>{
    paused=!paused
    pause.textContent=paused?'Play':'Pause'
    pause.setAttribute('aria-label',paused?'Play waves':'Pause waves')
    start()
  }
  // Turn a screen position into a place on the surface.
  function locate(e){
    const box=canvas.getBoundingClientRect()
    const z=Math.min(1,Math.max(.05,((e.clientY-box.top)/box.height*520-horizon()+26)/228))
    const x=((e.clientX-box.left)/box.width*600-300)/(585+240*z)+.5-yaw*(z-.5)
    return [x,z]
  }
  function ripple(x,z,power){
    ripples.push({x,z,at:time,power})
    if(ripples.length>7) ripples.shift()
  }
  // Listen on the whole opening, because the headline and details sit above the canvas.
  story.addEventListener('pointermove',e=>{
    if(scrollY>20) return
    const [x,z]=locate(e)
    if(Math.hypot(x-pointer.goalX,z-pointer.goalZ)>.05&&time-lastRipple>.22) {
      ripple(x,z,9)
      lastRipple=time
    }
    pointer.goalX=x
    pointer.goalZ=z
    pointer.goal=1
    pointer.turn=(x-.5)*.26
  },{passive:true})
  story.addEventListener('pointerdown',e=>{
    if(!e.target.closest('a,button')) ripple(...locate(e),40)
  },{passive:true})
  function leave(){
    pointer.goal=0
    pointer.turn=0
  }
  story.addEventListener('pointerleave',leave)
  story.addEventListener('pointercancel',leave)
  story.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()})
  canvas.onclick=e=>{
    const box=canvas.getBoundingClientRect()
    const near=summits.map(summit=>{
      const [x,y]=project(summit)
      return Math.hypot(x/600*box.width-e.offsetX,y/520*box.height-e.offsetY)
    })
    const closest=Math.min(...near)
    if(closest<130) selectPeak(near.indexOf(closest))
    if(!moving()) draw()
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    start()
  }).observe(story)
  reduced.addEventListener('change',()=>{
    pause.hidden=reduced.matches
    start()
    draw()
  })
  new ResizeObserver(()=>{
    if(!canvas.clientWidth) return
    size()
    draw()
  }).observe(canvas)
  start()
}
buildTerrain()


// Draw the active path on the same coordinate grid as the host icons.
function routePackets(kind) {
  const svg=el('network').querySelector('svg')
  svg.querySelector('.route')?.remove()
  if (!kind) return
  const compact = narrow.matches
  const inbound = compact ? 'M85 60 H315 V180' : 'M103 117 H565'
  const outbound = compact ? 'M315 180 V60 H85' : 'M565 117 H103'
  const internal = compact ? ['M315 180 H85','M315 180 V300'] :
    ['M565 117 L798 50','M565 117 L798 184']
  const routes = kind==='smb' ? internal : kind==='ping' ? [inbound,...internal] :
    ['dns','beacon'].includes(kind) ? [outbound] : [inbound]
  const group=document.createElementNS(svg.namespaceURI,'g')
  group.setAttribute('class','route')
  for(const d of routes) {
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',d)
    path.setAttribute('pathLength','100')
    group.append(path)
  }
  svg.insertBefore(group,el('internet'))
}

const signatures=[
 [3,16,3,16,3,16,3,16,3,16,3,16,3],
 [1,5,2,8,3,12,4,16,5,20,6,24,7],
 [3,3,3,3,3,25,3,3,3,3,3,3,3],
 [5,12,8,3,18,9,13,5,16,20,5,3,10],
 [1,1,4,5,22,22,22,22,22,6,4,1,1],
 [2,4,12,4,2,4,2,4,2,4,12,4,2],
 [2,3,3,2,5,6,19,21,24,21,23,22,24]
]
document.querySelectorAll('#rules article').forEach((card,i)=>{
  const glyph=document.createElement('span')
  glyph.className='signature'
  glyph.setAttribute('aria-hidden','true')
  for (const [j,height] of signatures[i].entries()) {
    const bar=document.createElement('i')
    bar.style.height=height+'px'
    bar.style.animationDelay=(j*.045)+'s'
    glyph.append(bar)
  }
  card.prepend(glyph)
})



function analystExercise() {
  const host=document.createElement('div')
  host.className='exercise'
  el('samples').before(host)
  host.innerHTML=`<small>Separate exercise / Synthetic evidence</small>
  <h3>Investigate two alerts</h3>
  <p>Review the supporting records, decide which alert needs escalation and write your handoff. Reset clears your progress.</p>
  <div class="review-cases"></div><label>Investigation notes<textarea rows="3" placeholder="What evidence supports your decision?"></textarea></label>
  <p role="status" class="grade"></p><button class="save">Download simulated incident report ↓</button>`
  const notes=host.querySelector('textarea')
  const grade=host.querySelector('.grade')
  const cases=[
    {title:label('scan'),record:'Synthetic · The packet count came from repeat connections to one approved service during its maintenance window. The inventory confirms the monitoring host.',answer:'False positive'},
    {title:label('login'),record:'Synthetic · Several accounts share a source. A later success appears in the authentication log. The account owner denies the session.',answer:'Escalate'}
  ]
  function score(){
    const points=cases.reduce((sum,c)=>sum+Number(c.kept)+Number(c.choice===c.answer),0)
    grade.textContent='Investigation score · '+points+'/4 · one point per saved record and correct decision.'
  }
  for(const c of cases){
    const item=document.createElement('div')
    item.innerHTML='<b></b><details><summary>Inspect evidence</summary><p></p><button>Collect evidence</button></details><div class="actions"><button>Escalate</button><button>False positive</button></div><p class="feedback"></p>'
    item.querySelector('b').textContent=c.title
    item.querySelector('p').textContent=c.record
    item.querySelector('details button').onclick=e=>{
      c.kept=true
      e.target.textContent='Evidence collected ✓'
      score()
    }
    item.querySelectorAll('.actions button').forEach(b=>b.onclick=()=>{
      c.choice=b.textContent
      item.querySelectorAll('.actions button').forEach(other=>other.setAttribute('aria-pressed',String(other===b)))
      item.querySelector('.feedback').textContent=c.choice===c.answer?'Decision supported by the synthetic record.':'Check the context again.'
      score()
    })
    host.querySelector('.review-cases').append(item)
  }
  host.querySelector('.save').onclick=()=>{
    const text=['SIMULATION ONLY',grade.textContent,...cases.map(c=>[c.title,c.choice||'Pending',c.kept?c.record:'No evidence collected'].join('\n')),notes.value,el('report').hidden?'Campaign unfinished':el('report').innerText].join('\n\n')
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}))
    a.download='simulation-review.txt'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  el('reset').addEventListener('click',()=>{host.remove();analystExercise()},{once:true})
  score()
}
analystExercise()
const matrix=document.createElement('div')
matrix.className='matrix'
const coverageRows=[...el('coverage').querySelectorAll('tbody tr')]
for(const group of ['All','T1018','T1046','T1110','Unmapped']){
  const b=document.createElement('button')
  b.textContent=group+' · '+coverageRows.filter(r=>group==='All'||r.cells[0].textContent.startsWith(group)).length
  b.setAttribute('aria-pressed',String(group==='All'))
  b.onclick=()=>{
    matrix.querySelectorAll('button').forEach(other=>other.setAttribute('aria-pressed',String(other===b)))
    coverageRows.forEach(r=>r.hidden=group!=='All'&&!r.cells[0].textContent.startsWith(group))
  }
  matrix.append(b)
}
el('coverage').querySelector('table').before(matrix)
const map=el('network')
const tilt=document.createElement('button')
tilt.textContent='3D view'
tilt.setAttribute('aria-pressed','false')
map.querySelector('.bar').append(tilt)
tilt.onclick=()=>tilt.setAttribute('aria-pressed',String(map.classList.toggle('angled')))
map.onpointermove=e=>{
  if(!reduced.matches && map.classList.contains('angled')){
    const x=(e.clientX-map.getBoundingClientRect().left)/map.clientWidth-.5
    map.style.setProperty('--yaw',x*20+'deg')
  }
}
const theme=document.createElement('button')
theme.textContent='Light mode'
el('reset').before(theme)
theme.onclick=()=>theme.textContent=el('simulation').classList.toggle('light-lab')?'Dark mode':'Light mode'
// Stack depth slices below each symbol when the 3D view is active.
const layers = document.createElementNS('http://www.w3.org/2000/svg','g')
layers.setAttribute('class','depth-layers')
for(let depth=12;depth>0;depth-=2){
  const slice=document.createElementNS(layers.namespaceURI,'g')
  slice.setAttribute('transform','translate('+(-depth*.48)+' '+depth+')')
  map.querySelectorAll('.node').forEach(node=>{
    const clone=node.cloneNode(true)
    clone.removeAttribute('id')
    clone.querySelectorAll('text').forEach(t=>t.remove())
    slice.append(clone)
  })
  layers.append(slice)
}
map.querySelector('svg').insertBefore(layers,el('internet'))

// Both displays consume the same decisions as the simulated alert feed.
function signalMonitor() {
  const keys = ['ping','scan','login','beacon','smb','dns']
  const titles = ['Ping sweep','Port scan','Failed logins','Beaconing','SMB','DNS']
  const colors = {Waiting:'#98acb4',Checking:'#fff',Detected:'#72ffe0','No match':'#ffbf67',Stopped:'#96d9ec'}
  const panel = document.createElement('div')
  panel.className = 'trace'
  panel.innerHTML = '<div class="trace-top"><b>Signal terrain</b><span>Simulation</span></div><canvas aria-hidden="true"></canvas><div class="trace-keys"></div><div role="status" class="trace-result"></div>'
  const map = el('network')
  const layout = document.createElement('div')
  layout.className = 'telemetry'
  map.before(layout)
  layout.append(map,panel)
  const canvas=panel.querySelector('canvas')
  const ctx=canvas.getContext('2d')
  const legend=panel.querySelector('.trace-keys')
  const result=panel.querySelector('.trace-result')
  const mirror=canvas.cloneNode()
  mirror.className='trace-copy'
  const scope=document.querySelector('.scope')
  scope.querySelector('.plot').append(mirror)
  const summary=result.cloneNode()
  summary.removeAttribute('role')
  const back=document.createElement('button')
  back.textContent='Back to simulation ↓'
  back.onclick=()=>panel.scrollIntoView({block:'center'})
  const live=document.createElement('div')
  live.className='trace-live'
  live.append(summary,back)
  scope.append(live)
  const cells=titles.map((title,i)=>{
    const cell=document.createElement('button')
    cell.innerHTML='<b>0'+(i+1)+' '+title+'</b><span></span>'
    legend.append(cell)
    return cell
  })
  let selected=-1, records
  const sheet=document.createElement('aside')
  sheet.className='signal-sheet'
  sheet.hidden=true
  sheet.id='peak-details'
  sheet.setAttribute('aria-label','Simulated detection details')
  sheet.innerHTML=`<div class="inspect-bar"><strong>SIMULATED / EVENT LOG</strong><button aria-label="Close inspection">Close ×</button></div>
    <h3></h3><div class="rule-ref"></div><p class="explain"></p><pre></pre>
    <button class="contain">Isolate host</button>`
  document.body.append(sheet)
  const close=sheet.querySelector('button')
  const contain=sheet.querySelector('.contain')
  contain.onclick=()=>isolate.click()
  function dismiss(restore=true){
    if(selected>=0 && restore)cells[selected].focus({preventScroll:true})
    selected=-1
    sheet.hidden=true
    cells.forEach(cell=>cell.setAttribute('aria-expanded','false'))
  }
  close.onclick=()=>dismiss()
  document.addEventListener('keydown',e=>{
    if(!sheet.hidden && e.key==='Escape')dismiss()
  })
  function inspect(i){
    selected=i
    cells.forEach((cell,k)=>cell.setAttribute('aria-expanded',String(i===k)))
    sheet.hidden=false
    refresh()
    close.focus({preventScroll:true})
  }
  function refresh(){
    if(selected<0)return
    const i=selected
    const record=records[i]
    const state=states[i]
    const rule=lab[keys[i]]
    const header=sheet.querySelector('h3')
    header.textContent=titles[i]+' · '+state
    header.style.color=colors[state]
    sheet.querySelector('.rule-ref').textContent=rule.name+' · '+rule.id
    const message={
      Waiting:'This event has not started. No decision has been made.',
      Checking:'Receiving simulated events. The decision appears when this sample finishes.',
      Stopped: record.verdict ? record.why+' Isolation stopped the transfer after evaluation.' :
        record.lines.length?'Isolation interrupted this sample before a decision.':'Isolation prevented this stage from starting.'
    }
    sheet.querySelector('.explain').textContent=message[state]||record.why
    const log=sheet.querySelector('pre')
    log.textContent=record.lines.length?record.lines.map((line,j)=>String(j+1).padStart(2,'0')+'  '+line).join('\n'):'No simulated records yet.'
    if(record.verdict)log.textContent+='\n\n↳ '+record.verdict
    log.scrollTop=log.scrollHeight
    contain.hidden=isolate.disabled || !active
  }
  for(const [i,cell] of cells.entries()){
    cell.setAttribute('aria-controls',sheet.id)
    cell.onclick=()=>inspect(i)
  }
  for(const display of [canvas,mirror]){
    display.onclick=e=>{
      const rect=display.getBoundingClientRect()
      inspect(Math.min(5,Math.max(0,Math.floor(6*(e.clientX-rect.left)/rect.width))))
    }
  }
  panel.querySelector('.trace-top span').textContent='Select a peak ↗'
  function explain(kind,event){
    const r=lab[kind]
    const hit=event.alerts.length>0
    if(kind==='scan'||kind==='ping'){
      const {peak,total,v2}=event.metrics
      const base=peak>r.count
      let text='The busiest '+r.seconds+' seconds contained '+peak+(kind==='scan'?' SYN packets for one destination':' echo requests from one source')+'. The rule requires more than '+r.count+', so it '+(base?'matched.':'did not match.')
      if(kind==='scan')text+=v2?' The separate v2 review '+(total>=lab.v2.count?'matched':'did not match')+' with '+total+' distinct ports in '+lab.v2.minutes+' minutes. It requires at least '+lab.v2.count+'.':' The separate v2 review was off.'
      return text
    }
    if(kind==='login')return event.attempts+' failures came from one source in one '+r.minutes+'-minute bucket. That '+(hit?'meets':'falls below')+' the minimum of '+r.count+'. Failures alone do not prove access.'
    if(kind==='beacon')return 'The sample had '+event.intervals+' gaps. The search requires at least '+r.count+' and relative spread no higher than '+r.max+'. The observed spread was '+event.spread.toFixed(3)+', so the timing '+(hit?'matched.':'did not match.')
    if(kind==='smb')return 'Both endpoints were inside the lab. This rule looks for an external source connecting to an internal host on TCP 445, so it missed the internal activity.'
    return 'The query ended in transfer.example. Its name did not contain '+lab.domain+'. The rule checks a specific indicator, not the length of a DNS label.'
  }

  let states, heights, frame, focus, pulse, history
  function draw() {
    const w=canvas.width
    if (!w) return
    ctx.setTransform(w/600,0,0,canvas.height/520,0,0)
    ctx.clearRect(0,0,600,230)
    const xAt=i=>50+i*100
    function point(x,z) {
      let h=0
      for(let i=0;i<6;i++){
        const dx=(x-xAt(i))/36
        h+=heights[i]*Math.exp(-dx*dx-11*(z-.48)**2)
      }
      return 135+87*z-h+4*Math.sin(x*.047+z*7)
    }
    const gradient=ctx.createLinearGradient(0,0,600,0)
    states.forEach((s,i)=>gradient.addColorStop(xAt(i)/600,colors[s]))
    for(let j=0;j<=32;j++){
      ctx.beginPath()
      const z=j/32
      for(let x=0;x<=600;x+=4)ctx.lineTo(x,point(x,z))
      ctx.strokeStyle=gradient
      ctx.globalAlpha=.94-z*.54
      ctx.lineWidth=1.2
      ctx.stroke()
    }
    ctx.globalAlpha=1
    cells.forEach((cell,i)=>{
      const x=xAt(i),y=point(x,.48)
      ctx.fillStyle=colors[states[i]]
      ctx.font='bold 17px monospace'
      ctx.textAlign='center'
      ctx.fillText('0'+(i+1),x,y-19)
      ctx.beginPath()
      ctx.arc(x,y,5,0,Math.PI*2)
      ctx.fill()
      if(i===focus){
        ctx.beginPath()
        ctx.arc(x,y,10+pulse*10,0,Math.PI*2)
        ctx.strokeStyle=ctx.fillStyle
        ctx.stroke()
      }
    })
    if(scope.classList.contains('following')){
      const copy=mirror.getContext('2d')
      copy.clearRect(0,0,mirror.width,mirror.height)
      copy.drawImage(canvas,0,0)
    }
  }
  function resize(){
    canvas.width=mirror.width=Math.round(Math.min(1500,canvas.clientWidth*devicePixelRatio))
    canvas.height=mirror.height=Math.round(canvas.width*230/600)
    draw()
  }
  function update(kind,status,detail,event){
    cancelAnimationFrame(frame)
    if(event)event.why=explain(kind,event)
    announce('event',{kind,status,detail,event,campaign:active})
    if(event || status==='Checking') monitor?.event(kind,status,detail,event)
    if(kind==='reset'){
      dismiss(false)
      records=keys.map(()=>({lines:[]}))
      states=keys.map(()=>'Waiting')
      heights=keys.map(()=>16)
      history=keys.map(()=>'')
      scope.classList.remove('following')
      scope.style.minHeight=''
      focus=-1
      detail='Start a stage or inject a sample to see its detection result.'
    }else if(kind==='end'){
      scope.classList.remove('following')
      scope.style.minHeight=''
      if(status==='Stopped') states=states.map(s=>['Waiting','Checking'].includes(s)?'Stopped':s)
      if(status==='Stopped' && deadline) states[5]='Stopped'
      focus=-1
    }else{
      focus=keys.indexOf(kind)
      states[focus]=status
      history[focus]=detail
      if(status==='Checking')records[focus].lines.push(detail)
      else {
        records[focus].verdict=detail
        records[focus].why=explain(kind,event)
      }
      if(active && !scope.classList.contains('following')) {
        scope.style.minHeight=scope.offsetHeight+'px'
        scope.classList.add('following')
      }
    }
    cells.forEach((cell,i)=>{
      cell.style.color=colors[states[i]]
      cell.lastChild.textContent=states[i]
      cell.title=history[i]
      cell.classList.toggle('current',i===focus)
    })
    const text=focus<0?detail:titles[focus]+' · '+status+' — '+detail
    result.textContent=summary.textContent=text
    refresh()
    const initial=heights.slice()
    const target=states.map(s=>({Waiting:16,Checking:68,Detected:134,'No match':42,Stopped:8})[s])
    const started=performance.now()
    function animate(t){
      const f=reduced.matches?1:Math.min(1,Math.max(0,(t-started)/340))
      pulse=Math.sin(f*Math.PI)
      heights=target.map((h,i)=>initial[i]+(h-initial[i])*(1-(1-f)**3)+(i===focus?pulse*10:0))
      draw()
      if(f<1)frame=requestAnimationFrame(animate)
    }
    animate(started)
  }
  update('reset')
  new ResizeObserver(resize).observe(canvas)
  return update
}
const traceEvent=signalMonitor()


// The scroll position drives the scene. No wheel or touch events are intercepted.
function connectLandscape(){
  const track=document.querySelector('.story')
  const frame=track.querySelector('header')
  const chart=track.querySelector('.scope')
  const scene=track.querySelector('.topography')
  const nodes=[...scene.querySelectorAll('button')]
  const wires=[...scene.querySelectorAll('line')]
  const intro=track.querySelector('.intro')
  const stage=scene.querySelector('.map-copy')
  const clamp=v=>Math.min(1,Math.max(0,v))
  const ease=v=>{const n=clamp(v);return n*n*(3-2*n)}
  const targets=['internet','wall','server','desks','desks']
  const readings=[
    'External traffic enters the simulated network here. I check source addresses and timing.',
    'I compare firewall decisions with Suricata events to see which connections reached the lab.',
    'I check sign-ins and repeated connections here. This is the host I can isolate in the campaign.',
    'I check internal SMB activity here. The inbound SMB rule only checks external sources.',
    'I compare activity across both workstations before deciding how far an incident spread.'
  ]
  function choose(i){
    nodes.forEach((node,index)=>node.setAttribute('aria-pressed',String(index===i)))
    const name=document.createElement('b')
    name.textContent=nodes[i].querySelector('span').textContent
    scene.querySelector('.node-note').replaceChildren(name,' '+readings[i])
    wires.forEach((wire,j)=>wire.classList.toggle('hot',[[0,1],[1,2],[2,3],[2,4]][j].includes(i)))
  }
  nodes.forEach((node,i)=>{
    const icon=el(targets[i]).cloneNode(true)
    icon.removeAttribute('id')
    icon.removeAttribute('transform')
    icon.querySelectorAll('text').forEach(t=>t.remove())
    if(i>=3){
      icon.replaceChildren(...[...el('pc').children].map(x=>x.cloneNode(true)))
    }
    node.querySelector('svg').append(icon)
    node.onclick=()=>choose(i)
  })
  choose(2)
  let last=-1
  function render(){
    const height=frame.clientHeight
    const mobile=frame.clientWidth<760
    const p=clamp(-track.getBoundingClientRect().top/Math.max(1,track.offsetHeight-height))
    if(last===p)return
    last=p
    const t=reduced.matches?Number(p>.45):ease((p-.07)/.73)
    const fade=reduced.matches?t:ease(p/.34)
    intro.style.opacity=1-fade
    intro.style.transform='translateY('+(-45*fade)+'px)'
    intro.inert=chart.inert=fade>.85
    scene.inert=fade<=.85
    chart.style.setProperty('--away',fade)
    chart.style.opacity=1-ease((t-.44)/.55)
    chart.style.transform='translateY('+(-3*t)+'%) scaleY('+(1-.78*t)+')'
    scene.style.opacity=ease(t*3)
    stage.style.opacity=ease((t-.27)*2)
    scene.querySelector('.map-footer').style.opacity=ease((t-.45)*2.4)
    const end=mobile?[[19,41],[50,41],[81,41],[29,64],[71,64]]:[[11,49],[30,49],[50,49],[81,35],[81,63]]
    place(t,end)
    frame.style.setProperty('--light',ease((p-.84)/.16))
  }
  // The peaks keep moving, so the hosts follow them on every frame until the map is open.
  let spot
  function place(t,end){
    spot=[t,end]
    const pins=[...chart.querySelectorAll('.pin')]
    const points=nodes.map((node,i)=>{
      const pin=pins[Math.min(i,2)]
      const a=parseFloat(pin.style.left)||50
      // The ground shrinks toward its middle. Start each host on its peak as drawn.
      const b=47+((parseFloat(pin.style.top)||50)-47)*(1-.78*t)-3*t
      const x=a+(end[i][0]-a)*t
      const y=b+(end[i][1]-b)*t
      node.style.left=x+'%'
      node.style.top=y+'%'
      node.style.transform='translate(-50%,-50%) scale('+(.12+.88*t)+')'
      node.style.opacity=i>2?ease((t-.32)*2):1
      return [x,y]
    })
    wires.forEach((wire,i)=>{
      const [a,b]=[[0,1],[1,2],[2,3],[2,4]][i]
      for(const [j,k] of [[a,1],[b,2]]){
        wire.setAttribute('x'+k,points[j][0]+'%')
        wire.setAttribute('y'+k,points[j][1]+'%')
      }
      wire.style.strokeDashoffset=1-t
    })
  }
  followPeaks=()=>{
    if(spot&&spot[0]>0&&spot[0]<1) place(...spot)
  }
  addEventListener('scroll',render,{passive:true})
  addEventListener('resize',()=>{last=-1;render()})
  reduced.addEventListener('change',()=>{last=-1;render()})
  render()
}
connectLandscape()
