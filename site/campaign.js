// Full-screen campaign. It drives the same simulation as the manual controls and only adds presentation.
studio = (() => {
  const section = el('simulation')
  const consoleBox = section.querySelector('.console')
  const exposition = {
    ping:'An outside source checks which lab hosts answer.',
    scan:'The same source tries many ports on the server.',
    login:'One source tries passwords against the server.',
    beacon:'The server calls the same outside address on a schedule.',
    smb:'The server reaches for file shares on both workstations.',
    dns:'Encoded-looking labels leave in DNS queries.'
  }

  // Launch panel. The manual console stays available underneath.
  const launch = make('div','launch')
  const preview = make('canvas')
  preview.setAttribute('aria-hidden','true')
  const pitch = make('div','launch-copy')
  pitch.append(make('h3','','Five stages. One decision.'),make('p','','Watch a simulated intrusion move through the lab, see which rules catch it, then isolate the server before the data leaves.'))
  const setup = make('div','launch-setup')
  const start = press('Run the campaign',()=>show(true),'primary')
  pitch.append(setup,start)
  launch.append(preview,pitch)
  const manual = make('details','manual')
  manual.append(make('summary','','Manual controls, single samples and the alert exercise'))
  consoleBox.before(launch,manual)
  manual.append(consoleBox)
  const poster = networkScene(preview,{labels:false})
  const loop = ['scan','login','beacon','smb']
  let turn = 0
  poster.send(loop[0])
  setInterval(() => {
    if (view.open || reduced.matches || document.hidden) return
    const kind = loop[turn%loop.length]
    poster.verdict(kind,kind!=='smb')
    turn++
    setTimeout(()=>{
      if (turn%loop.length===0) poster.clear()
      poster.send(loop[turn%loop.length])
    },1500)
  },4600)

  // Two-way controls for the same inputs the engine reads.
  function choice(title,options,get,set) {
    const group = make('div','choice')
    group.setAttribute('role','group')
    group.setAttribute('aria-label',title)
    group.append(make('span','',title))
    const buttons = options.map(([text,value])=>press(text,()=>{set(value); sync()}))
    group.append(...buttons)
    group.sync = () => buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(options[i][1]===get()))
      b.disabled = active||busy
    })
    return group
  }
  const select = id => [()=>el(id).value,value=>{el(id).value = value}]
  const settings = [
    choice('Port scan',[['Fast','Fast'],['Slow','Slow']],...select('speed')),
    choice('Slow-scan search',[['Off',false],['On',true]],()=>el('v2').checked,value=>{el('v2').checked = value}),
    choice('Failed logins',[['5',5],['10',10],['25',25]],()=>Number(el('attempts').value),value=>{el('attempts').value = value}),
    choice('Beacon timing',[['Regular','Regular'],['Random','Random']],...select('interval'))
  ]
  setup.append(...settings)
  const sync = () => {
    settings.forEach(group=>group.sync())
    start.textContent = active ? 'Return to the campaign' : 'Run the campaign'
  }
  for (const id of ['speed','v2','attempts','interval']) el(id).addEventListener('input',sync)

  const view = make('dialog','command')
  view.setAttribute('aria-label','Campaign command center')
  const top = make('div','command-top')
  const track = make('ol','command-stages')
  const steps = names.map(name => {
    const item = make('li')
    item.append(make('i'),make('span','',name))
    track.append(item)
    return item
  })
  const screen = press('Full screen',async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {screen.hidden = true}
  })
  screen.hidden = !document.fullscreenEnabled
  document.addEventListener('fullscreenchange',()=>{screen.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'})
  top.append(make('strong','','Simulation'),track,screen,press('Close',()=>hide()))
  const arena = make('div','command-arena')
  const canvas = make('canvas')
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Simulated network. The status text describes each step.')
  const caption = make('div','command-caption')
  const heading = make('h2'), story = make('p')
  caption.setAttribute('role','status')
  caption.append(heading,story)
  const alarm = make('div','command-alarm')
  const seconds = make('b')
  const containment = press('Isolate the server',()=>isolate.click(),'danger')
  const alarmText = make('p','','Data is queued to leave the server.')
  alarm.append(seconds,alarmText,containment)
  alarm.hidden = true
  arena.append(canvas,caption,alarm)
  const side = make('div','command-side')
  const stream = make('div','command-log')
  stream.tabIndex = 0
  stream.setAttribute('role','region')
  stream.setAttribute('aria-label','Simulated log stream')
  const tally = make('div','command-tally')
  const hits = make('b','','0'), misses = make('b','','0')
  for (const [value,text,state] of [[hits,'Detected','hit'],[misses,'Missed','miss']]) {
    const box = make('p')
    box.dataset.state = state
    box.append(value,make('span','',text))
    tally.append(box)
  }
  side.append(tally,make('h3','','Simulated log stream'),stream)
  const deck = make('div','command-deck')
  const pause = press('Pause',()=>hold(!simClock.paused))
  const replay = press('Replay',()=>restart())
  const speeds = make('div','choice')
  speeds.setAttribute('role','group')
  speeds.setAttribute('aria-label','Playback speed')
  speeds.append(make('span','','Speed'),...[.5,1,2,4].map(rate => {
    const b = press(rate+'×',()=>pace(rate))
    b.dataset.rate = rate
    return b
  }))
  const early = press('Isolate the server',()=>isolate.click(),'danger')
  const clockText = make('span','command-clock','0.0 s')
  deck.append(pause,replay,speeds,clockText,early)
  const summary = make('div','command-summary')
  summary.hidden = true
  view.append(top,arena,side,deck,summary)
  document.body.append(view)
  const scene = networkScene(canvas,{now:simClock.now})

  let auto = false, idleSince = 0, runStart = 0, pending = null, decisions = [], frame, endAt = null, result
  function pace(rate) {
    simClock.set({rate})
    speeds.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.rate)===rate)))
  }
  function hold(paused) {
    simClock.set({paused})
    pause.textContent = paused ? 'Resume' : 'Pause'
    view.classList.toggle('held',paused)
  }
  function show(run=false) {
    if (!view.open) {
      const from = launch.getBoundingClientRect()
      view.showModal()
      document.body.classList.add('locked')
      if (!reduced.matches) {
        const inset = `inset(${clamp01(from.top/innerHeight)*100}% ${clamp01(1-from.right/innerWidth)*100}% ${clamp01(1-from.bottom/innerHeight)*100}% ${clamp01(from.left/innerWidth)*100}% round 24px)`
        view.animate([{clipPath:inset,opacity:.4},{clipPath:'inset(0 round 0)',opacity:1}],{duration:620,easing:'cubic-bezier(.2,.8,.2,1)'})
      }
    }
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(tick)
    if (active) {auto = true; idleSince = simClock.now()}
    else if (run && !busy) restart()
    pause.focus({preventScroll:true})
  }
  function hide() {
    auto = false
    hold(false)
    pace(1)
    view.close()
  }
  view.addEventListener('close',() => {
    auto = false
    hold(false)
    pace(1)
    cancelAnimationFrame(frame)
    document.body.classList.remove('locked')
    if (document.fullscreenElement) document.exitFullscreen()
    sync()
  })
  function restart() {
    if (!el('attempts').checkValidity()) el('attempts').value = lab.login.count
    el('reset').click()
    advance.click()
    runStart = simClock.now()
    idleSince = simClock.now()-300
    auto = true
    hold(false)
  }
  function line(text,state='') {
    const row = make('p')
    if (state) row.dataset.state = state
    const time = make('time','',((simClock.now()-runStart)/1000).toFixed(1).padStart(5))
    row.append(time,document.createTextNode(text))
    const following = stream.scrollHeight-stream.scrollTop-stream.clientHeight<60
    stream.append(row)
    while (stream.children.length>240) stream.firstChild.remove()
    if (following) stream.scrollTop = stream.scrollHeight
  }
  // Readable versions of the records in the sample. Every address is reserved for documentation.
  function records(kind,event) {
    const outside = '198.51.100.24', server = '192.0.2.20'
    const many = (n,format)=>Array.from({length:n},(_,i)=>format(i))
    if (kind==='ping') return many(event.metrics.total,i=>`ICMP echo ${outside} → 192.0.2.${10+i}`)
    if (kind==='scan') {
      const gap = el('speed').value==='Slow' ? lab.v2.minutes*60/event.metrics.total : 1
      return many(event.metrics.total,i=>`TCP SYN ${outside} → ${server}:${20+i*7} at +${Math.floor(i*gap)} s`)
    }
    if (kind==='login') return many(event.attempts,i=>`AUTH failure user${i%4+1} from ${outside}`)
    if (kind==='beacon') return event.logs.slice(1,-1).map(text=>`FLOW ${server} → 203.0.113.44:443, ${text.split(' · ')[1]}`)
    if (kind==='smb') return [31,32].map(n=>`TCP SYN ${server} → 192.0.2.${n}:445`)
    return many(6,i=>`DNS query [label ${i+1}].transfer.example from ${server}`)
  }
  function flush(all=false) {
    if (!pending) return
    const due = all ? pending.lines.length : Math.floor(clamp01((simClock.now()-pending.at)/pending.span)*pending.lines.length)
    while (pending.sent<due) line(pending.lines[pending.sent++])
  }
  function tick() {
    if (!view.open) return
    flush()
    const now = simClock.now()
    if (active) clockText.textContent = ((now-runStart)/1000).toFixed(1)+' s'
    if (deadline && active) {
      const left = Math.max(0,(deadline-now)/1000)
      seconds.textContent = left.toFixed(1)
      alarm.style.setProperty('--left',left/8)
    }
    if (auto && active && !busy && !deadline && now-idleSince>1100) advance.click()
    if (endAt!==null && now>=endAt) {endAt = null; summarize()}
    early.hidden = isolate.disabled || !alarm.hidden
    frame = requestAnimationFrame(tick)
  }
  function title(text,detail) {
    if (heading.textContent!==text) {
      heading.textContent = text
      reveal(heading,24)
    }
    story.textContent = detail
  }

  document.addEventListener('sim:sample',({detail:{kind,event}}) => {
    scene.send(kind)
    pending = {lines:records(kind,event),sent:0,at:simClock.now(),span:event.logs.length*900*.92}
    title(active ? names[stage] : activityNames[kind],exposition[kind])
    if (active) steps[stage].dataset.state = 'now'
  })
  document.addEventListener('sim:event',({detail:{kind,status,detail,event}}) => {
    if (kind==='reset') {
      pending = null
      endAt = null
      decisions = []
      result = null
      scene.clear()
      stream.replaceChildren()
      summary.hidden = alarm.hidden = true
      view.classList.remove('ended','urgent')
      steps.forEach(step=>delete step.dataset.state)
      countTo(hits,0,n=>Math.round(n))
      countTo(misses,0,n=>Math.round(n))
      clockText.textContent = '0.0 s'
      title('Ready','')
      sync()
      return
    }
    if (kind==='end') {
      alarm.hidden = true
      auto = false
      view.classList.remove('urgent')
      result = {stopped:status==='Stopped',detail,at:simClock.now()-runStart}
      scene.end(result.stopped)
      line(detail,result.stopped?'stop':'miss')
      title(result.stopped?'Server isolated':'Data released',detail)
      if (view.open) endAt = simClock.now()+1600
      queueMicrotask(sync)
      return
    }
    if (!event) return
    flush(true)
    pending = null
    const hit = event.alerts.length>0
    decisions.push({kind,hit,why:event.why})
    scene.verdict(kind,hit)
    line((hit?'DETECTED  ':'MISSED  ')+(hit?event.alerts.join(' / '):event.reason),hit?'hit':'miss')
    story.textContent = event.why
    countTo(hits,decisions.filter(d=>d.hit).length,n=>Math.round(n))
    countTo(misses,decisions.filter(d=>!d.hit).length,n=>Math.round(n))
    if (active) {
      const kinds = [['ping','scan'],['login'],['beacon'],['smb'],['dns']][stage]
      const own = decisions.filter(d=>kinds.includes(d.kind))
      steps[stage].dataset.state = own.some(d=>d.hit) ? 'hit' : 'miss'
    }
    idleSince = simClock.now()+(reduced.matches?700:1300)
  })
  document.addEventListener('sim:transfer',() => {
    alarm.hidden = false
    view.classList.add('urgent')
    scene.send('dns')
    title('Exfiltration','No rule matched. The transfer finishes when the clock runs out.')
    reveal(alarm,30)
    if (view.open) containment.focus({preventScroll:true})
  })

  function summarize() {
    summary.replaceChildren()
    summary.hidden = false
    view.classList.add('ended')
    const caught = decisions.filter(d=>d.hit).length
    const title = make('h2','',result.stopped ? 'You stopped the transfer.' : 'The data left the lab.')
    title.tabIndex = -1
    const note = make('p','','Simulated campaign. These results are not evidence from the real lab.')
    const figures = make('div','summary-figures')
    for (const [text,value,format] of [
      ['activities detected',caught,n=>Math.round(n)+' of '+decisions.length],
      ['seconds to first detection',first===null?0:Number(first),n=>first===null?'None':n.toFixed(1)],
      ['bytes released',result.stopped?0:1024,n=>Math.round(n).toLocaleString('en-US')]
    ]) {
      const box = make('div'), number = make('b')
      number.dataset.value = 0
      box.append(number,make('span','',text))
      figures.append(box)
      number.textContent = format(0)
      setTimeout(()=>countTo(number,value,format),500)
    }
    const review = make('ol','summary-list')
    decisions.forEach(({kind,hit,why},i) => {
      const row = make('li')
      row.dataset.state = hit?'hit':'miss'
      row.style.setProperty('--n',i)
      row.append(make('b','',activityNames[kind]),make('strong','',hit?'Detected':'Missed'),make('p','',why))
      review.append(row)
    })
    const next = make('div','actions')
    next.append(press('Replay',()=>restart(),'primary'),
      press('Open the dashboard',()=>{hide(); board.open()}),
      press('See rule coverage',()=>{hide(); travel(el('coverage'))}))
    summary.append(title,note,figures,review,next)
    summary.scrollTop = 0
    title.focus({preventScroll:true})
  }

  view.addEventListener('keydown',e => {
    if (e.target.closest('button,input,select') || e.ctrlKey || e.metaKey) return
    if (e.key===' ') {e.preventDefault(); hold(!simClock.paused)}
    if (e.key.toLowerCase()==='r') restart()
  })
  for (const link of document.querySelectorAll('.story a[href="#simulation"]')) link.addEventListener('click',e => {
    e.preventDefault()
    show(true)
  })
  pace(1)
  sync()
  return {
    get open() {return view.open},
    show,
    reveal() {if (!view.open) manual.open = true}
  }
})()
