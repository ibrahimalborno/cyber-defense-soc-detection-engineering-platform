// Simulated dashboard. It has its own data and markup. Imported lab evidence stays in the other view.
const board = (() => {
  const root = el('dashboard')
  const live = root.querySelector('.soc-board')
  live.id = 'run-data'
  const bar = make('div','source-switch')
  const realTab = press('Real lab',()=>view(false)), simTab = press('Campaign simulation',()=>view(true))
  realTab.setAttribute('aria-controls','run-data')
  simTab.setAttribute('aria-controls','sim-data')
  const expand = press('Full screen',()=>full(!root.classList.contains('expanded')),'expand')
  bar.append(realTab,simTab,expand)
  live.before(bar)

  const sim = make('div','soc-board')
  sim.id = 'sim-data'
  const desk = make('div','soc-console')
  sim.append(make('small','','Simulation only'),make('h2','','SOC dashboard'),
    make('p','','These records come from the browser campaign. They never enter the real lab view or its reports.'),desk)
  live.after(sim)
  const next = press('',()=>{
    if (busy) return
    if (!active && started) el('reset').click()
    advance.click()
    view(true)
  },'next')
  const stop = press('Isolate host',()=>isolate.click(),'stop')
  const watch = press('Open the command center',()=>studio.show(!active))
  const controlsRow = make('div','actions')
  controlsRow.append(next,stop,watch)
  const message = make('p','desk-status')
  message.setAttribute('role','status')

  const tiles = make('dl','tiles')
  const counters = ['Evaluated','Rule matches','Detected','Missed'].map(text => {
    const tile = make('div'), value = make('dd','','0')
    tile.append(make('dt','',text),value)
    tiles.append(tile)
    return value
  })

  const timeline = make('div','timeline')
  const timeHead = make('div','timeline-head')
  const readout = make('span')
  const liveButton = press('Back to live',()=>{at = null; render()})
  timeHead.append(make('h3','','Campaign timeline'),readout,liveButton)
  const track = make('div','timeline-track')
  track.tabIndex = 0
  track.setAttribute('role','slider')
  track.setAttribute('aria-label','Campaign playhead')
  track.setAttribute('aria-valuemin','0')
  const ticks = make('div','timeline-ticks'), fill = make('i','timeline-fill'), head = make('i','timeline-playhead')
  const pins = make('div','timeline-pins')
  track.append(ticks,fill,head)
  const legend = make('p','legend')
  for (const [state,text] of [['hit','Detected'],['miss','Missed']]) {
    const item = make('span','',text)
    item.dataset.state = state
    legend.append(item)
  }
  timeline.append(timeHead,pins,track,legend)

  const charts = make('div','desk-charts')
  const rate = make('div','rate')
  const ring = document.createElementNS('http://www.w3.org/2000/svg','svg')
  ring.setAttribute('viewBox','0 0 160 160')
  ring.setAttribute('aria-hidden','true')
  ring.innerHTML = '<circle class="ring-base" cx="80" cy="80" r="66" pathLength="100"/><circle class="ring-value" cx="80" cy="80" r="66" pathLength="100"/>'
  const rateText = make('b','','0%'), rateNote = make('span')
  rate.append(make('h3','','Detection rate'),ring,rateText,rateNote)
  const volume = make('div','volume')
  volume.append(make('h3','','Records checked per activity'))
  const kinds = Object.keys(activityNames)
  const bars = kinds.map(kind => {
    const row = make('div','volume-row')
    const mark = make('i'), value = make('span','volume-value','')
    const rail = make('div','volume-rail')
    rail.append(mark,value)
    row.append(make('span','',activityNames[kind]),rail)
    volume.append(row)
    return {row,mark,value}
  })
  const map = make('div','desk-map')
  const canvas = make('canvas')
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Simulated network with the selected alert highlighted')
  map.append(make('h3','','Network'),canvas)
  charts.append(rate,volume,map)

  const scroll = make('div','soc-scroll')
  const table = make('table')
  table.setAttribute('aria-label','Simulated alerts')
  const headers = ['Time','Activity','Rule or search','Decision']
  const headRow = table.createTHead().insertRow()
  headers.forEach(text=>{const th = make('th','',text); th.scope = 'col'; headRow.append(th)})
  const body = table.createTBody()
  body.className = 'sim-events'
  scroll.append(table)
  desk.append(controlsRow,message,tiles,timeline,charts,make('h3','','Simulated alerts'),scroll)

  // Investigation panel. The dashboard stays usable beside it.
  const sheet = make('aside','case-panel')
  sheet.setAttribute('aria-label','Simulated investigation')
  sheet.inert = true
  const caseTitle = make('h3'), caseState = make('p','case-state'), why = make('p'), logs = make('pre')
  const openRule = press('Open the rule',()=>{const {kind} = selected; close(); coverage.openRule(kind)},'primary')
  const contain = press('Isolate host',()=>isolate.click(),'danger')
  const caseActions = make('div','actions')
  caseActions.append(openRule,contain)
  const shut = press('Close',()=>close())
  sheet.append(shut,make('small','','Simulated investigation'),caseTitle,caseState,make('h4','','What happened'),why,make('h4','','Simulated records'),logs,make('h4','','Next step'),make('p','case-next'),caseActions)
  root.append(sheet)

  const strip = make('div','sim-strip')
  const stripText = make('span')
  strip.append(stripText,press('View dashboard',()=>open()))
  el('guide').after(strip)

  const scene = networkScene(canvas,{now:simClock.now})
  let history = [], started = false, origin = 0, ended = null, at = null, selected = null, opener, status = '', lastChecking = ''
  const elapsed = () => (simClock.now()-origin)/1000
  const end = () => started ? (ended ?? elapsed()) : 0
  const span = () => Math.max(20,Math.ceil(end()/10)*10)

  function view(training) {
    if (sim.hidden===!training) return
    live.hidden = training
    sim.hidden = !training
    realTab.setAttribute('aria-pressed',String(!training))
    simTab.setAttribute('aria-pressed',String(training))
    if (!training) close()
    reveal(training?sim:live)
  }
  function full(on) {
    if (on===root.classList.contains('expanded')) return
    root.classList.toggle('expanded',on)
    document.body.classList.toggle('locked',on)
    expand.textContent = on ? 'Exit full screen' : 'Full screen'
    for (const node of [...root.parentElement.children,...document.body.children]) {
      if (node===root || node.contains(root) || node.tagName==='SCRIPT' || node.tagName==='DIALOG') continue
      if (on && !node.inert) {node.inert = true; node.dataset.held = ''}
      if (!on && 'held' in node.dataset) {node.inert = false; delete node.dataset.held}
    }
    if (on) root.requestFullscreen?.().catch(()=>{})
    else {
      if (document.fullscreenElement===root) document.exitFullscreen()
      root.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  document.addEventListener('fullscreenchange',()=>{if (!document.fullscreenElement) full(false)})
  document.addEventListener('keydown',e => {
    if (e.key!=='Escape' || document.querySelector('dialog[open]')) return
    if (!sheet.inert) close()
    else full(false)
  })

  function inspect(item,from) {
    selected = item
    opener = from
    at = item.t
    caseTitle.textContent = activityNames[item.kind]
    caseState.textContent = (item.hit?'Detected':'Missed')+' at '+item.t.toFixed(1)+' s'
    caseState.dataset.state = item.hit?'hit':'miss'
    why.textContent = item.why
    logs.textContent = item.logs.join('\n')
    sheet.querySelector('.case-next').textContent = item.next
    sheet.inert = false
    sheet.classList.add('open')
    render()
    shut.focus({preventScroll:true})
  }
  function close() {
    if (sheet.inert) return
    sheet.classList.remove('open')
    sheet.inert = true
    selected = null
    render()
    if (opener?.isConnected) opener.focus({preventScroll:true})
  }
  const advice = {
    ping:'Compare the destination list with my monitoring schedule.',
    scan:'Check the ports, the replies and any scheduled maintenance.',
    login:'Look for a later success from the same source, then follow the suspicious login playbook.',
    beacon:'Rule out update jobs and monitoring before treating the timing as suspicious.',
    smb:'Write a rule for internal SMB. The current one only checks external sources.',
    dns:'Review label length and query volume. The current rule only matches one test domain.'
  }
  const volumeOf = (kind,event) => event.metrics?.total ?? event.attempts ?? event.intervals ?? (kind==='smb'?2:1)

  // Everything on screen is computed from the history up to the playhead.
  function render() {
    const moment = at ?? end()
    const seen = history.filter(item=>item.t<=moment+.001)
    const hits = seen.filter(item=>item.hit).length
    const values = [seen.length,seen.reduce((n,item)=>n+item.alerts,0),hits,seen.length-hits]
    counters.forEach((node,i) => {
      if (Number(node.dataset.value||0)!==values[i] && !reduced.matches) node.parentElement.animate([{backgroundColor:i===3?'#5a4420':'#17574f'},{backgroundColor:'#102631'}],{duration:700})
      countTo(node,values[i],n=>Math.round(n))
    })
    const share = seen.length ? hits/seen.length*100 : 0
    ring.lastChild.style.strokeDashoffset = 100-share
    ring.classList.toggle('empty',!hits)
    countTo(rateText,share,n=>Math.round(n)+'%')
    rateNote.textContent = seen.length ? hits+' of '+seen.length+' activities' : 'No decisions yet'
    const most = Math.max(10,...history.map(item=>item.volume))
    bars.forEach(({row,mark,value},i) => {
      const item = seen.find(entry=>entry.kind===kinds[i])
      row.dataset.state = item ? (item.hit?'hit':'miss') : ''
      row.classList.toggle('selected',!!selected&&selected.kind===kinds[i])
      mark.style.width = item ? Math.max(1.5,item.volume/most*82)+'%' : '0'
      value.textContent = item ? item.volume+(item.hit?' · detected':' · missed') : 'Waiting'
    })
    for (const row of body.rows) if (row.item) {
      row.classList.toggle('later',row.item.t>moment+.001)
      row.classList.toggle('selected',row.item===selected)
    }
    for (const pin of pins.children) {
      pin.classList.toggle('later',pin.item.t>moment+.001)
      pin.style.left = pin.item.t/span()*100+'%'
    }
    scene.restore(seen,selected?.kind)
    if (ended!==null && moment>=ended-.05) scene.outcome(status)
    else scene.outcome('')
    if (at===null && lastChecking) scene.send(lastChecking)
    place()
    liveButton.hidden = at===null
    stripText.textContent = 'Simulation: '+values[2]+' detected, '+values[3]+' missed'
  }
  let drawnSpan = 0
  function place() {
    const total = span(), moment = at ?? end()
    head.style.left = fill.style.width = moment/total*100+'%'
    readout.textContent = moment.toFixed(1)+' s'+(at===null ? (active?' · live':'') : ' · reviewing')
    track.setAttribute('aria-valuemax',end().toFixed(1))
    track.setAttribute('aria-valuenow',moment.toFixed(1))
    track.setAttribute('aria-valuetext',moment.toFixed(1)+' seconds')
    if (drawnSpan===total) return
    drawnSpan = total
    const step = total<=30 ? 5 : total<=80 ? 10 : Math.ceil(total/80)*10
    ticks.replaceChildren()
    for (let s=0;s<=total;s+=step) {
      const tick = make('span','',s+' s')
      tick.style.left = s/total*100+'%'
      ticks.append(tick)
    }
    for (const pin of pins.children) pin.style.left = pin.item.t/total*100+'%'
  }
  function seek(seconds) {
    if (!started) return
    const limit = end()
    seconds = Math.max(0,seconds)
    at = seconds>=limit-.15 ? null : seconds
    if (selected && at!==null && selected.t>at) close()
    render()
  }
  const fromPointer = e => {
    const box = track.getBoundingClientRect()
    seek(clamp01((e.clientX-box.left)/box.width)*span())
  }
  track.onpointerdown = e => {
    track.setPointerCapture(e.pointerId)
    track.classList.add('dragging')
    fromPointer(e)
  }
  track.onpointermove = e => {if (track.hasPointerCapture(e.pointerId)) fromPointer(e)}
  track.onpointerup = track.onpointercancel = () => track.classList.remove('dragging')
  track.onkeydown = e => {
    const now = at ?? end()
    const to = {ArrowLeft:now-1,ArrowDown:now-1,ArrowRight:now+1,ArrowUp:now+1,Home:0,End:end(),PageDown:now-5,PageUp:now+5}[e.key]
    if (to===undefined) return
    e.preventDefault()
    seek(to)
  }
  setInterval(()=>{if (active && started && at===null) place()},100)

  function controls() {
    next.textContent = active||busy ? advance.textContent : started ? 'New campaign' : 'Start the campaign'
    next.disabled = busy
    stop.disabled = contain.hidden = isolate.disabled
    if (active && !busy) message.textContent = status+'. Next: '+names[stage]
  }
  function clear() {
    close()
    history = []
    started = false
    ended = at = null
    lastChecking = ''
    status = ''
    pins.replaceChildren()
    body.replaceChildren()
    const cell = body.insertRow().insertCell()
    cell.colSpan = 4
    cell.textContent = 'No simulated alerts yet.'
    message.textContent = 'Start a campaign to stream records here.'
    strip.hidden = true
    render()
    controls()
  }
  function begin() {
    clear()
    started = true
    origin = simClock.now()
    status = 'Campaign started'
    strip.hidden = false
    view(true)
    controls()
  }
  function event(kind,state,line,result) {
    if (!started || !active) return
    if (state==='Checking') {
      message.textContent = 'Checking '+activityNames[kind].toLowerCase()
      if (lastChecking!==kind) {
        lastChecking = kind
        if (at===null) scene.send(kind)
      }
      return
    }
    lastChecking = ''
    const hit = result.alerts.length>0
    const item = {kind,hit,t:elapsed(),alerts:result.alerts.length,logs:result.logs,why:result.why,volume:volumeOf(kind,result),next:advice[kind]}
    if (!history.length) body.replaceChildren()
    history.push(item)
    status = activityNames[kind]+': '+(hit?'detected':'missed')
    message.textContent = status
    const row = body.insertRow(0)
    row.item = item
    row.dataset.match = String(hit)
    const cells = [item.t.toFixed(1)+' s',activityNames[kind],hit?result.alerts.join(' / '):lab[kind].name+' · '+lab[kind].id,hit?'Detected':'Missed']
    cells.forEach((text,i) => {
      const cell = row.insertCell()
      cell.dataset.label = headers[i]
      if (i===1) {
        const link = press(text,()=>inspect(item,link))
        cell.append(link)
      } else cell.textContent = text
    })
    row.onclick = e => {if (!e.target.closest('button')) inspect(item,row.querySelector('button'))}
    const pin = press('',()=>inspect(item,pin))
    pin.item = item
    pin.dataset.state = hit?'hit':'miss'
    pin.setAttribute('aria-label',activityNames[kind]+', '+(hit?'detected':'missed')+' at '+item.t.toFixed(1)+' seconds')
    pin.title = activityNames[kind]
    pins.append(pin)
    render()
    if (at===null) scene.verdict(kind,hit)
  }
  function finishRun(outcome) {
    if (!started) return
    ended = elapsed()
    lastChecking = ''
    status = outcome.startsWith('Server isolated') ? 'Stopped' : 'Complete'
    message.textContent = outcome
    controls()
    render()
  }
  function open() {
    view(true)
    travel(root)
  }
  monitor = {
    visible:()=>!sim.hidden && sim.getBoundingClientRect().top<innerHeight && sim.getBoundingClientRect().bottom>0,
    controls,clear,begin,event,finishRun,
    clock:left=>{message.textContent = 'Transfer pending. '+left+' s left to isolate the server.'}
  }
  clear()
  sim.hidden = true
  realTab.setAttribute('aria-pressed','true')
  simTab.setAttribute('aria-pressed','false')
  return {open,full,view}
})()
function leaveFullScreen() {
  board.full(false)
}
