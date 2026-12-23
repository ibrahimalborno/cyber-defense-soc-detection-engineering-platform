// Signals leave the network map, run down the page and light the rules they belong to.
const explorer = (() => {
  const section = el('rules')
  const region = section.parentElement
  const cards = [...section.querySelectorAll('article')]
  // Card order comes from the lab files. The list order here follows the live evidence section.
  const order = ['scan','login','ping','dns','telnet','smb','ip']
  const source = ['ping','scan','ip','dns','telnet','smb','login']
  const titles = {scan:'Port scan',login:'Failed logins',ping:'Ping sweep',dns:'DNS indicator',telnet:'Telnet',smb:'SMB',ip:'Test IP'}
  const origin = {scan:1,login:2,ping:0,dns:4,telnet:4,smb:1,ip:2}
  const coverageText = [...document.querySelectorAll('#coverage tbody tr')].map(row=>[...row.cells].map(cell=>cell.textContent))
  // The Status column in docs/attack-coverage.md is the only source for real lab results.
  function labResult(status) {
    const [,date,outcome] = status.trim().match(/^Lab run (\d{4}-\d{2}-\d{2}): (caught|missed)$/)||[]
    return date ? {date,outcome} : null
  }
  const rawRules = downloads['local.rules'].split('\n').filter(line=>line.startsWith('alert '))
  // The saved search sits between decorative header and footer blocks.
  const search = downloads['failed-login-detection.spl'].split(/^\|=+$/m)[2].trim()

  // Counted rules compare a total with a limit. Field rules check one record.
  const checks = {
    scan:{limit:lab.scan.count+1,unit:'SYN packets',window:lab.scan.seconds+' s',from:'External host',to:'Lab server'},
    ping:{limit:lab.ping.count+1,unit:'echo requests',window:lab.ping.seconds+' s',from:'External host',to:'Lab hosts'},
    login:{limit:lab.login.count,unit:'failed logins',window:lab.login.minutes+' min',from:'One source',to:'Lab server'},
    dns:{from:'Lab host',to:'Resolver',fields:[['source zone','home'],['query',lab.domain,'updates.example']]},
    telnet:{from:'Lab host',to:'Lab host',fields:[['protocol','tcp'],['flags','S'],['port','23','22']]},
    smb:{from:'External host',to:'Lab host',near:'Lab host',fields:[['source zone','external','home'],['flags','S'],['port','445']]},
    ip:{from:'Lab host',to:'Test address',fields:[['protocol','tcp'],['source zone','home'],['destination','203.0.113.10','203.0.113.11']]}
  }
  const nearLabels = {scan:'One packet short',ping:'One request short',login:'One failure short',dns:'Different domain',telnet:'Different port',smb:'Internal source',ip:'Different address'}

  section.querySelector('.grid').hidden = true
  const intro = make('p','rules-intro','Select a rule to see what triggers it, how I investigate it and the rule text.')
  const shell = make('div','explorer')
  const list = make('div','rule-list')
  list.setAttribute('role','tablist')
  list.setAttribute('aria-orientation','vertical')
  list.setAttribute('aria-label','Detection rules')
  const panel = make('div','rule-panel')
  panel.id = 'rule-panel'
  panel.setAttribute('role','tabpanel')
  shell.append(list,panel)
  section.append(intro,shell)
  const tabs = order.map((key,i) => {
    const tab = press('',()=>choose(key),'rule-tab')
    tab.id = 'rule-'+key
    tab.setAttribute('role','tab')
    tab.setAttribute('aria-controls',panel.id)
    tab.append(make('b','',titles[key]),make('span','',lab[key].id.replace('failed-login-detection','failed-login')))
    tab.onkeydown = e => {
      const step = {ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key]
      if (!step) return
      e.preventDefault()
      const next = order[(i+step+order.length)%order.length]
      choose(next)
      el('rule-'+next).focus()
    }
    list.append(tab)
    return tab
  })

  const head = make('div','rule-head')
  const name = make('h3')
  const id = make('p','rule-id')
  head.append(id,name)
  const stage = make('div','rule-stage')
  const canvas = make('canvas')
  canvas.setAttribute('role','img')
  const verdict = make('p','rule-verdict')
  verdict.setAttribute('role','status')
  stage.append(canvas,verdict)
  const run = press('Simulate detection',()=>simulate(true),'primary')
  const near = press('',()=>simulate(false))
  const actions = make('div','actions')
  actions.append(run,near)
  const facts = make('div','rule-facts')
  const raw = make('details','rule-raw')
  const rawText = make('pre'), sigmaText = make('pre')
  raw.append(make('summary','','Raw detection rule'),rawText,make('h4','','Sigma version'),sigmaText)
  panel.append(head,stage,actions,facts,raw)
  const begin = fitCanvas(canvas,()=>paint())

  let current, progress = 1, match = true, idle = true, frame
  function fact(title,...lines) {
    const box = make('div')
    box.append(make('h4','',title),...lines.map(line=>make('p','',line)))
    return box
  }
  function choose(key) {
    if (current===key) return
    current = key
    cancelAnimationFrame(frame)
    tabs.forEach((tab,i) => {
      const on = order[i]===key
      tab.setAttribute('aria-selected',String(on))
      tab.tabIndex = on ? 0 : -1
    })
    panel.setAttribute('aria-labelledby','rule-'+key)
    const card = cards[source.indexOf(key)]
    const [trigger,check,next] = [...card.querySelectorAll(':scope>p')].map(p=>p.textContent.split(' · ').slice(1).join(' · '))
    name.textContent = lab[key].name
    const row = coverageText.find(cells=>cells[1].includes(lab[key].name))
    const live = labResult(row[2])
    id.textContent = lab[key].id+(live ? ' · '+live.outcome+' in the real lab run on '+live.date : ' · written, not yet run live')
    const technique = row[0].match(/^(T[\d.]+) (.+)/)
    const mapping = technique ? fact('MITRE ATT&CK',technique[1]+' '+technique[2]) :
      fact('MITRE ATT&CK','Not mapped to a technique. I use this as a '+row[0].split(' · ')[1].replace(/^test (.+)/,'test $1 check')+'.')
    if (technique) {
      const link = make('a','','Open the technique ↗')
      link.href = 'https://attack.mitre.org/techniques/'+technique[1].replace('.','/')+'/'
      mapping.append(link)
    }
    const investigation = fact('Investigation')
    const steps = make('ol')
    for (const step of [check,next]) steps.append(make('li','',step))
    investigation.append(steps)
    facts.replaceChildren(fact('Trigger',trigger),investigation,mapping)
    rawText.textContent = key==='login' ? search : rawRules[source.indexOf(key)]
    sigmaText.textContent = card.querySelector('pre').textContent
    near.textContent = nearLabels[key]
    idle = true
    match = true
    progress = 1
    verdict.dataset.state = ''
    verdict.textContent = 'Simulation. Nothing here sends traffic.'
    paint()
    reveal(panel,14)
  }
  // Compare the sample with the rule itself, so a changed threshold changes the result.
  function evaluate(key, matching) {
    const check = checks[key]
    if (!check.limit) return check.fields.every(([,want,other])=>(!matching&&other?other:want)===want)
    const total = check.limit-(matching?0:1)
    return key==='login' ? total>=lab.login.count : total>lab[key].count
  }
  function simulate(matching) {
    cancelAnimationFrame(frame)
    const hit = evaluate(current,matching)
    match = matching
    idle = false
    const key = current, check = checks[key]
    verdict.dataset.state = ''
    verdict.textContent = 'Checking simulated records…'
    canvas.setAttribute('aria-label','Simulated '+titles[key]+(hit?' that matches the rule':' that stays outside the rule'))
    const done = () => {
      progress = 1
      paint()
      verdict.dataset.state = hit ? 'hit' : 'miss'
      if (check.limit) {
        const total = check.limit-(hit?0:1)
        verdict.textContent = (hit?'Detected. ':'No match. ')+total+' '+check.unit+' in '+check.window+'. The rule needs at least '+check.limit+'.'
      } else {
        const field = check.fields.find(f=>f[2])
        verdict.textContent = hit ? 'Detected. Every field in the record matches the rule.' : 'No match. The '+field[0]+' was '+field[2]+', not '+field[1]+'.'
      }
      announce('rule',{kind:key,hit})
    }
    if (reduced.matches) return done()
    const start = performance.now()
    function tick(t) {
      progress = clamp01((t-start)/2600)
      paint()
      if (progress<1) frame = requestAnimationFrame(tick)
      else done()
    }
    frame = requestAnimationFrame(tick)
  }

  function paint() {
    const [ctx,w,h] = begin()
    if (!current || !w) return
    const check = checks[current]
    ctx.font = '13px Arial'
    ctx.lineJoin = 'round'
    check.limit ? paintCount(ctx,w,h,check) : paintFields(ctx,w,h,check)
  }
  function paintCount(ctx,w,h,check) {
    const total = check.limit-(match?0:1)
    const left = 46, right = w-22, top = 44, bottom = h-40
    const max = check.limit*1.18
    const x = n => mix(left,right,n), y = n => mix(bottom,top,n/max)
    const seen = idle ? total : Math.floor(progress*1.06*total)
    ctx.strokeStyle = '#ffffff14'
    ctx.lineWidth = 1
    ctx.fillStyle = ink.dim
    for (let i=0;i<=4;i++) {
      ctx.beginPath()
      ctx.moveTo(x(i/4),top)
      ctx.lineTo(x(i/4),bottom)
      ctx.stroke()
    }
    ctx.textAlign = 'left'
    ctx.fillText('0',x(0),bottom+20)
    ctx.textAlign = 'right'
    ctx.fillText(check.window+' window',x(1),bottom+20)
    ctx.textAlign = 'left'
    ctx.fillText('Running count, '+check.unit,left,20)
    const step = (right-left)/total
    const wide = Math.max(2,Math.min(22,step-2))
    const count = Math.min(seen,total)
    for (let i=0;i<count;i++) {
      const over = i+1>=check.limit
      ctx.globalAlpha = idle ? .3 : over ? 1 : .62
      ctx.fillStyle = over ? ink.mint : '#7fc7bd'
      const px = left+i*step+(step-wide)/2
      ctx.beginPath()
      ctx.roundRect(px,y(i+1),wide,bottom-y(i+1),[Math.min(4,wide/2),Math.min(4,wide/2),0,0])
      ctx.fill()
    }
    ctx.globalAlpha = 1
    const reached = !idle && count>=check.limit
    ctx.strokeStyle = reached ? ink.mint : ink.amber
    ctx.setLineDash(reached?[]:[6,5])
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(left,y(check.limit))
    ctx.lineTo(right,y(check.limit))
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = ink.text
    ctx.fillText('Rule fires at '+check.limit,left,y(check.limit)-8)
    if (!idle) {
      ctx.textAlign = 'right'
      ctx.font = '700 30px Arial'
      ctx.fillText(count,right,28)
    }
  }
  function paintFields(ctx,w,h,check) {
    const mid = h*.4, a = Math.min(70,w*.13), b = w-a
    const gate = w/2
    const from = !match&&check.near ? check.near : check.from
    ctx.strokeStyle = '#86b5b8'
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(a,mid)
    ctx.lineTo(b,mid)
    ctx.stroke()
    ctx.textAlign = 'center'
    for (const [px,text] of [[a,from],[b,check.to]]) {
      ctx.fillStyle = '#0a202d'
      ctx.strokeStyle = ink.text
      ctx.beginPath()
      ctx.arc(px,mid,19,0,7)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = ink.text
      ctx.fillText(text,px,mid+40)
    }
    const n = idle ? 0 : progress
    const moved = n<.3 ? smooth(n/.3)*.5 : n<.78 ? .5 : .5+smooth((n-.78)/.22)*.5
    const decided = !idle && n>=.78
    const color = decided ? (match?ink.mint:ink.amber) : ink.text
    ctx.fillStyle = '#0c2733'
    ctx.strokeStyle = decided ? color : '#4d8a88'
    ctx.lineWidth = decided ? 3 : 1.5
    ctx.beginPath()
    ctx.roundRect(gate-24,mid-34,48,68,10)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = ink.text
    ctx.fillText('Rule',gate,mid-44)
    if (!idle) {
      ctx.fillStyle = color
      ctx.shadowColor = color
      ctx.shadowBlur = 16
      ctx.beginPath()
      ctx.arc(mix(a,b,moved),mid,7,0,7)
      ctx.fill()
      ctx.shadowBlur = 0
    }
    // The record passes only if each field agrees.
    const narrowView = w<480
    const rowHeight = 25, startY = narrowView ? h-check.fields.length*rowHeight-2 : h-42
    const column = (w-32)/check.fields.length
    check.fields.forEach(([field,want,other],i) => {
      const value = !match&&other ? other : want
      const ok = value===want
      const shown = !idle && n>.3+.45*(i+.6)/check.fields.length
      const px = narrowView ? 16 : 16+i*column, py = narrowView ? startY+i*rowHeight : startY
      ctx.textAlign = 'left'
      ctx.fillStyle = shown ? (ok?ink.mint:ink.amber) : '#5c7a85'
      ctx.font = '700 15px Arial'
      ctx.fillText(shown?(ok?'✓':'✕'):'○',px,py+16)
      ctx.font = '13px Arial'
      ctx.fillStyle = ink.dim
      ctx.fillText(field,px+22,narrowView?py+15:py+8)
      ctx.fillStyle = ink.text
      ctx.font = '13px Consolas,monospace'
      ctx.fillText(value,px+(narrowView?108:22),narrowView?py+15:py+27)
    })
  }

  // The connection drawing. Lines are measured from the real node and list positions.
  const space = 'http://www.w3.org/2000/svg'
  const topography = document.querySelector('.topography')
  const mapSvg = topography.querySelector('svg')
  const nodes = [...topography.querySelectorAll('button')]
  const links = [[0,1],[1,2],[2,3],[2,4]]
  const lines = [...mapSvg.querySelectorAll('line')]
  const drops = [0,1,2,4].map(node => {
    const line = document.createElementNS(space,'line')
    line.setAttribute('class','drop')
    line.setAttribute('pathLength','1')
    mapSvg.prepend(line)
    return {node,line}
  })
  const couriers = links.map(() => {
    const dot = document.createElementNS(space,'circle')
    dot.setAttribute('r','5')
    dot.setAttribute('class','courier')
    mapSvg.append(dot)
    return dot
  })
  const flow = document.createElementNS(space,'svg')
  flow.setAttribute('class','flow-lines')
  flow.setAttribute('aria-hidden','true')
  region.prepend(flow)
  const wires = order.map(() => {
    const group = document.createElementNS(space,'g')
    const [track,path,dot] = ['path','path','circle'].map(tag=>document.createElementNS(space,tag))
    track.setAttribute('class','track')
    path.setAttribute('class','signal')
    dot.setAttribute('class','courier')
    dot.setAttribute('r','5')
    group.append(track,path,dot)
    flow.append(group)
    return {track,path,dot,length:0,end:0,full:false}
  })
  // Where connectLandscape places the hosts once the map is fully open.
  const settled = {wide:[11,30,50,81,81],narrow:[19,50,81,29,71]}
  function measure() {
    const box = region.getBoundingClientRect()
    const mobile = innerWidth<760
    const columns = settled[mobile?'narrow':'wide']
    const edge = list.getBoundingClientRect().left-box.left
    const gap = mobile ? 2.5 : Math.min(9,(edge-26)/7)
    flow.setAttribute('width',region.clientWidth)
    flow.setAttribute('height',region.clientHeight)
    wires.forEach((wire,row) => {
      const rect = tabs[row].getBoundingClientRect()
      const y = rect.top-box.top+rect.height/2
      const x = columns[origin[order[row]]]/100*region.clientWidth
      const lane = edge-(mobile?4:16)-row*gap
      const bend = 34+(order.length-row)*(mobile?6:11)
      const r = Math.min(mobile?2:9,gap)
      const d = `M${x} 0V${bend-r}Q${x} ${bend} ${x-r} ${bend}H${lane+r}Q${lane} ${bend} ${lane} ${bend+r}V${y-r}Q${lane} ${y} ${lane+r} ${y}H${edge}`
      wire.track.setAttribute('d',d)
      wire.path.setAttribute('d',d)
      wire.length = wire.path.getTotalLength()
      wire.path.style.strokeDasharray = wire.length
      wire.end = y
    })
    follow()
  }
  function follow() {
    const front = innerHeight*.8-region.getBoundingClientRect().top
    wires.forEach((wire,row) => {
      const amount = reduced.matches ? 1 : clamp01(front/wire.end)
      wire.path.style.strokeDashoffset = wire.length*(1-amount)
      wire.full = amount===1
      tabs[row].classList.toggle('lit',wire.full)
      const moving = amount>0 && amount<1
      wire.dot.style.opacity = moving ? 1 : 0
      if (moving) {
        const point = wire.path.getPointAtLength(wire.length*amount)
        wire.dot.setAttribute('cx',point.x)
        wire.dot.setAttribute('cy',point.y)
      }
    })
    const story = document.querySelector('.story')
    const travelled = -story.getBoundingClientRect().top/Math.max(1,story.offsetHeight-innerHeight)
    const down = reduced.matches ? Number(travelled>.45) : smooth((travelled-.76)/.24)
    for (const {node,line} of drops) {
      const {left,top} = nodes[node].style
      line.setAttribute('x1',left)
      line.setAttribute('x2',left)
      line.setAttribute('y1',top)
      line.setAttribute('y2','100%')
      line.style.strokeDashoffset = 1-down
    }
  }
  const pulseTime = 1500
  whileVisible(topography,t => {
    links.forEach(([a,b],i) => {
      const n = ((t/2100+[0,.33,.66,.66][i])%1)
      const at = side => mix(parseFloat(nodes[a].style[side]),parseFloat(nodes[b].style[side]),n)+'%'
      couriers[i].setAttribute('cx',at('left'))
      couriers[i].setAttribute('cy',at('top'))
      // A signal needs a finished line to travel on.
      const drawn = 1-parseFloat(lines[i].style.strokeDashoffset||1)
      couriers[i].style.opacity = reduced.matches ? 0 : Math.sin(n*Math.PI)*smooth((drawn-.94)/.06)
    })
  })
  // After the lines connect, one signal at a time keeps travelling to its rule.
  let last = -1
  whileVisible(flow,t => {
    if (reduced.matches || !wires.every(wire=>wire.full)) return
    const row = Math.floor(t/pulseTime)%order.length
    const n = (t%pulseTime)/pulseTime
    const wire = wires[row]
    const point = wire.path.getPointAtLength(wire.length*smooth(Math.min(1,n/.8)))
    wires.forEach(other=>{other.dot.style.opacity = other===wire&&n<.8 ? 1 : 0})
    wire.dot.setAttribute('cx',point.x)
    wire.dot.setAttribute('cy',point.y)
    if (n>=.8 && last!==row) {
      last = row
      tabs[row].animate([{boxShadow:'0 0 0 0 #81f5d6aa'},{boxShadow:'0 0 0 12px #81f5d600'}],{duration:800})
    }
  })
  addEventListener('scroll',follow,{passive:true})
  new ResizeObserver(measure).observe(region)
  addEventListener('resize',measure)
  reduced.addEventListener('change',follow)

  choose('scan')
  return {
    titles, order, coverageText, labResult, evaluate,
    simulate(key) {
      choose(key)
      travel(shell)
      simulate(true)
    },
    open(key) {
      choose(key)
      travel(shell)
    }
  }
})()

// One way to move around the page, shared by every control that links to a section.
function travel(node) {
  leaveFullScreen?.()
  node.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'})
}
