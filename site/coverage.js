// Coverage heatmap. The groups come from the coverage table, and results come from simulations in this tab.
const coverage = (() => {
  const section = el('coverage')
  const table = section.querySelector('table')
  const keyFor = text => Object.keys(lab).find(key=>lab[key]?.name && text.includes(lab[key].name)) || null
  const results = new Map()
  const details = make('details','coverage-table')
  details.append(make('summary','','Coverage as a table'))
  const filters = section.querySelector('.matrix')
  table.before(details)
  details.append(filters,table)
  // The tiles already show the gaps, so their full text sits with the table.
  details.append(...section.querySelectorAll(':scope > h3, :scope > ul'))
  section.querySelector(':scope > br')?.remove()

  const states = {untested:'Not simulated',detected:'Detected',mixed:'Mixed results',missed:'Missed',gap:'No rule'}
  const live = explorer.coverageText.map(cells=>explorer.labResult(cells[2])).filter(Boolean)
  const total = explorer.coverageText.length
  const intro = make('p','coverage-intro',live.length
    ? live.filter(run=>run.outcome==='caught').length+' of '+total+' detections caught their test in the real lab. You can also send simulated samples to the rules. Those results get their own colors, so the two never mix.'
    : 'Every rule here is written but not yet run in the real lab. Colors show simulated results from this visit.')
  const bar = make('div','heat-filters')
  bar.setAttribute('role','group')
  bar.setAttribute('aria-label','Filter by detection status')
  let filter = 'all'
  const buttons = [['all','All'],...Object.entries(states)].map(([value,text]) => {
    const b = press('',()=>{filter = value; paint()})
    const count = make('b')
    b.dataset.state = value
    b.append(make('i'),make('span','',text),count)
    bar.append(b)
    return {b,value,count}
  })
  const test = press('Send simulated samples',()=>sweep(),'primary')
  const wipe = press('Clear results',()=>{results.clear(); paint()})
  const tools = make('div','actions')
  tools.append(test,wipe)
  const grid = make('div','heatmap')
  const tip = make('div','heat-tip')
  tip.setAttribute('role','tooltip')
  tip.id = 'heat-tip'
  tip.hidden = true
  grid.classList.toggle('with-lab',live.length>0)
  details.before(intro,bar,grid,tools)
  document.body.append(tip)

  const groups = new Map()
  const tiles = []
  function tile(group,title,detail,key,go,gap=false,run=null) {
    if (!groups.has(group)) {
      const column = make('div','heat-group')
      column.append(make('h3','',group))
      groups.set(group,column)
      grid.append(column)
    }
    const node = gap ? make('div','heat') : press('',go,'heat')
    if (gap) node.tabIndex = 0
    const label = make('span','heat-state')
    node.append(make('b','',title),label)
    // Real results get their own label and never change the simulated color or count.
    if (live.length && !gap) node.append(make('span','heat-lab','Real lab: '+(run?run.outcome:'not tested yet')))
    const item = {node,label,key,detail,title,gap,run}
    const show = () => hint(item)
    node.onpointerenter = node.onfocus = show
    node.onpointerleave = node.onblur = () => {tip.hidden = true}
    node.setAttribute('aria-describedby',tip.id)
    groups.get(group).append(node)
    tiles.push(item)
  }
  const slow = text => text.includes('Slow scan search')
  const rows = [...explorer.coverageText].sort((a,b)=>b[0].startsWith('T')-a[0].startsWith('T'))
  for (const [technique,detection,status] of rows) {
    const key = keyFor(detection)
    const group = technique.startsWith('T') ? technique : 'Checks without a technique'
    const title = explorer.titles[key] || (key==='beacon' ? 'Beaconing' : slow(detection) ? 'Slow port scan' : 'Login after failures')
    const go = explorer.titles[key] ? ()=>explorer.open(key) : ()=>travel(el(key==='beacon' ? 'beaconing' : slow(detection) ? 'tuning' : 'alert-review'))
    tile(group,title,detection,key,go,false,explorer.labResult(status))
  }
  const gaps = [['Encrypted sessions'],['Credential dumping'],['RDP lateral movement']]
  ;[...section.querySelectorAll('ul li')].forEach((item,i)=>tile('Known gaps',gaps[i]?.[0]||'Gap',item.textContent,null,null,true))

  function stateOf({key,gap}) {
    if (gap) return 'gap'
    const {hits=0,total=0} = results.get(key)||{}
    return !total ? 'untested' : hits===total ? 'detected' : hits ? 'mixed' : 'missed'
  }
  function hint(item) {
    const {hits=0,total=0} = results.get(item.key)||{}
    const state = stateOf(item)
    tip.replaceChildren(make('b','',item.title),make('p','',item.detail))
    if (!item.gap) tip.append(
      make('p','','Simulation: '+(total ? hits+' of '+total+' samples detected' : item.key?'not started in this visit':'this one has no simulated sample')),
      make('p','','Real lab: '+(item.run ? item.run.outcome+' on '+item.run.date : 'not tested yet')),
      make('small','',explorer.titles[item.key]?'Select to open the rule':'Select to read more'))
    tip.dataset.state = state
    tip.hidden = false
    const box = item.node.getBoundingClientRect(), own = tip.getBoundingClientRect()
    tip.style.left = Math.max(10,Math.min(innerWidth-own.width-10,box.left+box.width/2-own.width/2))+'px'
    tip.style.top = (box.top-own.height-10>70 ? box.top-own.height-10 : box.bottom+10)+'px'
  }
  addEventListener('scroll',()=>{tip.hidden = true},{passive:true})
  function paint() {
    const totals = {all:tiles.length}
    for (const item of tiles) {
      const state = stateOf(item)
      const {hits=0,total=0} = results.get(item.key)||{}
      totals[state] = (totals[state]||0)+1
      const changed = item.node.dataset.state && item.node.dataset.state!==state
      item.node.dataset.state = state
      item.node.style.setProperty('--share',total?hits/total*100+'%':'0%')
      // Beside a real result, stay quiet about the simulation until the visitor runs one.
      const quiet = live.length && !item.gap && !total
      item.label.textContent = quiet ? '' : (live.length && !item.gap ? 'Simulated: '+states[state].toLowerCase() : states[state])+(total>1?', '+hits+' of '+total:'')
      item.node.classList.toggle('dim',filter!=='all'&&filter!==state)
      if (changed && !reduced.matches) item.node.animate([{transform:'scale(1)'},{transform:'scale(1.07)'},{transform:'scale(1)'}],{duration:520,easing:'ease-out'})
    }
    buttons.forEach(({b,value,count}) => {
      b.setAttribute('aria-pressed',String(filter===value))
      count.textContent = totals[value]||0
    })
    wipe.hidden = !results.size
    // The filters sort simulated results, so they wait for the first one.
    bar.hidden = live.length>0 && !results.size
    if (bar.hidden) filter = 'all'
  }
  function record(key,hit) {
    const entry = results.get(key)||{hits:0,total:0}
    entry.total++
    entry.hits += Number(hit)
    results.set(key,entry)
    paint()
  }
  document.addEventListener('sim:rule',({detail})=>record(detail.kind,detail.hit))
  document.addEventListener('sim:event',({detail:{kind,event}}) => {
    // The separate slow-scan search can match when the Suricata rule does not. Count the rule itself here.
    if (event) record(kind,kind==='scan' ? event.metrics.peak>lab.scan.count : event.alerts.length>0)
  })
  let running = false
  async function sweep() {
    if (running) return
    running = true
    test.disabled = true
    for (const key of [...explorer.order,'beacon']) {
      record(key,key==='beacon' ? sample('beacon').alerts.length>0 : explorer.evaluate(key,true))
      if (!reduced.matches) await new Promise(resolve=>setTimeout(resolve,170))
    }
    running = test.disabled = false
  }
  paint()
  return {openRule(kind) {kind==='beacon' ? travel(el('beaconing')) : explorer.open(kind)}}
})()
