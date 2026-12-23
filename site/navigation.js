// Floating navigation, the command palette and the closing terrain.
(() => {
  const nav = document.querySelector('body>nav')
  const links = [...nav.querySelectorAll('.links a')]
  const marks = links.map(link => {
    const mark = make('i')
    link.append(mark)
    return mark
  })
  const here = make('span','nav-here')
  const tools = make('div','nav-tools')
  const find = press('',()=>show(),'nav-find')
  find.append(make('span','','Search'),make('kbd','',/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K'))
  find.setAttribute('aria-label','Search the page')
  const home = press('↑',()=>travel(el('top')),'nav-home')
  home.setAttribute('aria-label','Return to terrain')
  home.title = 'Return to terrain'
  tools.append(find,home)
  nav.append(here,tools)
  const bar = make('i','nav-progress')
  nav.append(bar)
  const sections = links.map(link=>document.querySelector(link.hash))
  function position() {
    const line = innerHeight*.4
    const tops = sections.map(section=>section.getBoundingClientRect().top-line)
    const limit = document.documentElement.getBoundingClientRect().bottom-innerHeight
    const current = tops.filter(top=>top<=0).length-1
    links.forEach((link,i) => {
      const next = tops[i+1] ?? tops[i]+sections[i].offsetHeight
      marks[i].style.transform = 'scaleX('+clamp01(-tops[i]/Math.max(1,next-tops[i]))+')'
      link.classList.toggle('current',i===current)
      i===current ? link.setAttribute('aria-current','true') : link.removeAttribute('aria-current')
    })
    here.textContent = current<0 ? 'Signal terrain' : links[current].textContent
    bar.style.transform = 'scaleX('+clamp01(scrollY/Math.max(1,scrollY+limit))+')'
    // Two limits, so the bar cannot flip back and forth around one position.
    nav.classList.toggle('compact',scrollY>(nav.classList.contains('compact')?20:80))
    home.classList.toggle('shown',scrollY>innerHeight)
  }
  addEventListener('scroll',position,{passive:true})
  addEventListener('resize',position)
  position()

  const repo = 'https://github.com/ibrahimalborno/cyber-defense-soc-detection-engineering-platform/blob/main/'
  const visit = path => () => window.open(repo+path,'_blank','noopener')
  const go = id => () => travel(el(id))
  const caseButtons = [...document.querySelectorAll('.choices button')]
  const places = [
    ...[['Signal terrain','top'],['Detection rules','rules'],['Campaign','simulation'],['SOC dashboard','dashboard'],['Rule coverage','coverage'],['Tuning comparison','tuning'],['Live run evidence','demo'],['Replicate this lab','replicate']].map(([text,id])=>['Section',text,go(id)]),
    ...explorer.order.map(key=>['Rule',explorer.titles[key]+' · '+lab[key].id,()=>explorer.open(key)]),
    ['Rule','Beaconing · '+lab.beacon.id,go('beaconing')],
    ['Simulation','Run the full campaign',()=>studio.show(true)],
    ...explorer.order.map(key=>['Simulation','Simulate '+explorer.titles[key].replace(/^(Port|Failed|Ping|Test)/,word=>word.toLowerCase()),()=>explorer.simulate(key)]),
    ['Simulation','Investigate two sample alerts',()=>{studio.reveal(); travel(document.querySelector('.exercise'))}],
    ['Report','Simulated campaign dashboard',()=>board.open()],
    ...caseButtons.map(button=>['Report','Live evidence: '+button.textContent,()=>{button.click(); travel(el('demo'))}]),
    ['Report','Run comparison',go('run-review')],
    ['Report','Incident report 001, failed logins ↗',visit('incident-response/incident-reports/incident-report-001-failed-logins-lab.md')],
    ['Report','Suspicious login playbook ↗',visit('incident-response/playbooks/suspicious-login.md')]
  ]
  const palette = make('dialog','palette')
  palette.setAttribute('aria-label','Search the page')
  const input = make('input')
  input.type = 'search'
  input.placeholder = 'Find a rule, simulation or report'
  input.setAttribute('role','combobox')
  input.setAttribute('aria-expanded','true')
  input.setAttribute('aria-controls','palette-list')
  input.setAttribute('aria-label','Find a rule, simulation or report')
  const list = make('div','palette-list')
  list.id = 'palette-list'
  list.setAttribute('role','listbox')
  palette.append(input,list)
  document.body.append(palette)
  let options = [], active = 0
  function choose(index) {
    active = (index+options.length)%Math.max(1,options.length)
    options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===active)))
    if (options[active]) {
      input.setAttribute('aria-activedescendant',options[active].id)
      options[active].scrollIntoView({block:'nearest'})
    } else input.removeAttribute('aria-activedescendant')
  }
  function filter() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    list.replaceChildren()
    options = []
    let group
    for (const [kind,text,action] of places) {
      if (!words.every(word=>(kind+' '+text).toLowerCase().includes(word))) continue
      if (kind!==group) {
        group = kind
        const title = make('p','',kind+'s')
        title.setAttribute('role','presentation')
        list.append(title)
      }
      const option = make('div','palette-option',text)
      option.id = 'option-'+options.length
      option.setAttribute('role','option')
      option.onclick = () => {
        palette.close()
        action()
      }
      const index = options.length
      option.onpointermove = () => {if (active!==index) choose(index)}
      options.push(option)
      list.append(option)
    }
    if (!options.length) list.append(make('p','','Nothing matches that search.'))
    choose(0)
  }
  function show() {
    if (document.querySelector('dialog[open]')) return
    input.value = ''
    palette.showModal()
    filter()
    input.focus()
  }
  input.oninput = filter
  input.onkeydown = e => {
    const step = {ArrowDown:1,ArrowUp:-1}[e.key]
    if (step) {
      e.preventDefault()
      choose(active+step)
    } else if (e.key==='Escape') {
      // A search field would clear its text first and need a second press.
      e.preventDefault()
      palette.close()
    } else if (e.key==='Enter') {
      e.preventDefault()
      options[active]?.click()
    }
  }
  palette.onclick = e => {if (e.target===palette) palette.close()}
  addEventListener('keydown',e => {
    if (!(e.ctrlKey||e.metaKey) || e.key.toLowerCase()!=='k') return
    e.preventDefault()
    palette.open ? palette.close() : show()
  })

  // The closing landscape uses the same three peaks as the opening.
  const horizon = document.querySelector('.horizon')
  const canvas = make('canvas')
  canvas.setAttribute('aria-hidden','true')
  horizon.prepend(canvas)
  document.querySelector('.endings .pill').addEventListener('click',e => {
    e.preventDefault()
    studio.show(true)
  })
  const peaks = [[.2,.42,.62],[.56,.3,1],[.84,.5,.54]]
  let clock = 0
  const begin = fitCanvas(canvas,()=>draw(clock))
  whileVisible(canvas,draw)
  function draw(t) {
    clock = t
    const [ctx,w,h] = begin()
    if (!w) return
    const drift = reduced.matches ? 0 : Math.sin(t/5200)*.05
    const rows = 40, columns = 130
    const shade = ctx.createLinearGradient(0,h*.1,0,h)
    shade.addColorStop(0,'#a9f7e6')
    shade.addColorStop(.5,'#4fb9ab')
    shade.addColorStop(1,'#123846')
    for (let j=0;j<=rows;j++) {
      const z = j/rows
      ctx.beginPath()
      for (let i=0;i<=columns;i++) {
        const x = i/columns
        let height = .035*Math.sin(21*x+z*7+t/2600)*Math.cos(z*12)+.02*Math.sin(z*29-x*9)
        for (const [a,b,top] of peaks) {
          const r = Math.exp(-((x-a)**2+(z-b)**2)/.012)
          height += top*(.66*r+.34*r**7)*(1+.1*Math.sin(50*x+12*z))
        }
        const px = w*(.5+(x+drift*(z-.5)-.5)*(1.08+.5*z))
        ctx.lineTo(px,h*(.5+.52*z)-height*h*.44)
      }
      ctx.lineTo(w*1.4,h*1.2)
      ctx.lineTo(-w*.4,h*1.2)
      ctx.fillStyle = ink.navy
      ctx.fill()
      ctx.strokeStyle = shade
      ctx.lineWidth = j%4===0 ? 1 : .55
      ctx.stroke()
    }
  }
})()
