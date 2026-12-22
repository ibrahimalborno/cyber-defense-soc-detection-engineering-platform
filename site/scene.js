// Shared helpers and the canvas scenes used by the campaign, dashboard and footer.
const ink = {navy:'#07141e', panel:'#0a1c28', line:'#2b4a57', text:'#edf9f6', dim:'#9db4bd', mint:'#81f5d6', amber:'#ffbf67', peach:'#ffb383'}
const clamp01 = n => Math.min(1,Math.max(0,n))
const smooth = n => {n = clamp01(n); return n*n*(3-2*n)}
const mix = (a,b,n) => a+(b-a)*n

// Text always goes in through textContent. Markup here is static.
function make(tag, className='', text='') {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}
function press(text, action, className='') {
  const node = make('button',className,text)
  node.type = 'button'
  node.onclick = action
  return node
}
function reveal(node, distance=10) {
  if (!reduced.matches) node.animate([{opacity:0,transform:'translateY('+distance+'px)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.8,.2,1)'})
}
function countTo(node, value, format=String) {
  const from = Number(node.dataset.value)||0
  node.dataset.value = value
  cancelAnimationFrame(node.frame)
  if (reduced.matches || from===value) {
    node.textContent = format(value)
    return
  }
  const start = performance.now()
  function tick(t) {
    const n = clamp01((t-start)/650)
    node.textContent = format(mix(from,value,1-(1-n)**3))
    if (n<1) node.frame = requestAnimationFrame(tick)
    else node.textContent = format(value)
  }
  node.frame = requestAnimationFrame(tick)
}

// Run a drawing loop only while its element is on screen.
function whileVisible(node, draw) {
  let frame, visible = false
  const tick = t => {
    draw(t)
    if (visible && !reduced.matches) frame = requestAnimationFrame(tick)
  }
  const restart = () => {
    cancelAnimationFrame(frame)
    if (visible) frame = requestAnimationFrame(tick)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    restart()
  }).observe(node)
  reduced.addEventListener('change',restart)
  return restart
}
function fitCanvas(canvas, redraw) {
  new ResizeObserver(() => {
    const ratio = Math.min(2,devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth*ratio)
    canvas.height = Math.round(canvas.clientHeight*ratio)
    redraw()
  }).observe(canvas)
  return () => {
    const ctx = canvas.getContext('2d')
    const ratio = canvas.width/Math.max(1,canvas.clientWidth)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight)
    return [ctx,canvas.clientWidth,canvas.clientHeight]
  }
}

const activityNames = {ping:'Ping sweep',scan:'Port scan',login:'Failed logins',beacon:'Beaconing',smb:'Internal SMB',dns:'DNS transfer'}
const hostNames = ['Internet','Firewall','Server','Workstation A','Workstation B']
// Each route is a list of hosts, in order. The last host is where the decision shows.
const routes = {
  ping:[[0,1,2],[2,3],[2,4]], scan:[[0,1,2]], login:[[0,1,2]],
  beacon:[[2,1,0]], dns:[[2,1,0]], smb:[[2,3],[2,4]]
}
const targets = {ping:[2,3,4],scan:[2],login:[2],beacon:[2],dns:[2],smb:[3,4]}

// The network sits on the same contour terrain as the opening. Activity raises the ground under a host.
function networkScene(canvas, {now=()=>performance.now(), labels=true}={}) {
  let kind = null, since = 0, marks = [], hosts, isolated = false, risk = false, focus = []
  const heights = [0,0,0,0,0]
  const wide = [[.09,.52],[.33,.5],[.58,.52],[.88,.2],[.88,.84]]
  const compact = [[.12,.16],[.5,.22],[.84,.42],[.2,.72],[.74,.88]]
  const begin = fitCanvas(canvas,()=>draw())
  function clear() {
    kind = null
    marks = []
    focus = []
    isolated = risk = false
    hosts = hostNames.map(()=>null)
    draw()
  }
  function draw() {
    const [ctx,w,h] = begin()
    if (!w || !h || !hosts) return
    const t = now()
    const small = w<560
    // A short, narrow frame keeps the left-to-right plan. Only tall frames stack the hosts.
    const plan = small && h>w*.7 ? compact : wide
    const active = kind ? targets[kind] : []
    heights.forEach((height,i) => {
      const goal = active.includes(i) ? 1 : focus.includes(i) ? .85 : hosts[i] ? .55 : .14
      heights[i] = reduced.matches ? goal : mix(height,goal,.07)
    })
    const lift = h*(plan===compact ? .1 : .17)
    const ground = (x,z) => plan.reduce((sum,[a,b],i)=>sum+heights[i]*Math.exp(-(((x-a)/.085)**2)-(((z-b)/.17)**2)),0)*lift
      + Math.sin(x*19+z*6)*Math.cos(z*11)*h*.007
    const project = (x,z) => [w*(.5+(x-.5)*(.8+.2*z)), h*(plan===compact ? .36+.5*z : .24+.6*z)-ground(x,z)]
    const tone = i => isolated&&i===2 ? ink.peach : hosts[i]==='hit' ? ink.mint : hosts[i]==='miss' ? ink.amber : null

    for (let row=0; row<=30; row++) {
      const z = row/30*1.12-.06
      ctx.beginPath()
      for (let k=0; k<=90; k++) {
        const [x,y] = project(k/90*1.16-.08,z)
        k ? ctx.lineTo(x,y) : ctx.moveTo(x,y)
      }
      ctx.strokeStyle = risk ? '#ffb38330' : '#5fd9c52e'
      ctx.lineWidth = 1
      ctx.stroke()
    }

    const trace = (a,b,n) => project(mix(plan[a][0],plan[b][0],n),mix(plan[a][1],plan[b][1],n))
    for (const [a,b] of [[0,1],[1,2],[2,3],[2,4]]) {
      ctx.beginPath()
      for (let k=0; k<=24; k++) ctx.lineTo(...trace(a,b,k/24))
      const cut = isolated && (a===2||b===2)
      ctx.setLineDash(cut ? [3,9] : [])
      ctx.strokeStyle = cut ? '#ffb38366' : '#86b5b8'
      ctx.lineWidth = cut ? 1.5 : 1.8
      ctx.stroke()
      ctx.setLineDash([])
    }

    if (kind) for (const route of routes[kind]) {
      const legs = route.length-1
      for (let n=0; n<9; n++) {
        const at = reduced.matches ? (n+.5)/9 : ((t-since)/1700+n/9)%1
        for (let tail=0; tail<5; tail++) {
          const place = at-tail*.009
          if (place<0) continue
          const leg = Math.min(legs-1,Math.floor(place*legs))
          const [x,y] = trace(route[leg],route[leg+1],place*legs-leg)
          ctx.globalAlpha = (1-tail/5)*.95
          ctx.fillStyle = risk ? ink.peach : ink.text
          ctx.beginPath()
          ctx.arc(x,y,Math.max(1,3.4-tail*.55),0,7)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }

    marks = marks.filter(mark=>t-mark.at<2400)
    for (const mark of marks) {
      const [x,y] = project(...plan[mark.host])
      for (const delay of [0,.22,.44]) {
        const n = (t-mark.at)/2400*1.5-delay
        if (n<=0 || n>=1) continue
        ctx.globalAlpha = (1-n)**1.6
        ctx.strokeStyle = mark.hit ? ink.mint : ink.amber
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.ellipse(x,y,24+n*95,(24+n*95)*.52,0,0,7)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    const r = small ? (h<260 ? 15 : 19) : Math.min(30,w*.032)
    plan.forEach(([x,z],i) => {
      const [cx,cy] = project(x,z)
      const color = tone(i)
      const lit = active.includes(i)||focus.includes(i)
      ctx.beginPath()
      ctx.arc(cx,cy,r,0,7)
      ctx.fillStyle = '#0a202d'
      ctx.shadowColor = color || ink.mint
      ctx.shadowBlur = lit||color ? 26 : 0
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.strokeStyle = color || (lit ? ink.text : '#79a4a8')
      ctx.lineWidth = lit||color ? 2.5 : 1.5
      ctx.stroke()
      icon(ctx,i,cx,cy,r*.5,color||ink.text)
      if (!labels) return
      ctx.font = '600 '+(small?(h<260?11:12):14)+'px Arial'
      ctx.textAlign = 'center'
      ctx.lineWidth = 5
      ctx.strokeStyle = '#081a25'
      const text = isolated&&i===2 ? 'Server · isolated' : hostNames[i]
      ctx.strokeText(text,cx,cy+r+19)
      ctx.fillStyle = ink.text
      ctx.fillText(text,cx,cy+r+19)
    })
  }
  function icon(ctx,i,x,y,s,color) {
    ctx.save()
    ctx.translate(x,y)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.7
    ctx.beginPath()
    if (i===0) {
      ctx.arc(0,0,s,0,7)
      ctx.moveTo(s*.45,0)
      ctx.ellipse(0,0,s*.45,s,0,0,7)
      ctx.moveTo(-s,0)
      ctx.lineTo(s,0)
    } else if (i===1) {
      ctx.rect(-s,-s*.75,s*2,s*1.5)
      for (const [a,b,c,d] of [[-1,-.25,1,-.25],[-1,.25,1,.25],[0,-.75,0,-.25],[-.5,-.25,-.5,.25],[.5,-.25,.5,.25],[0,.25,0,.75]]) {
        ctx.moveTo(a*s,b*s)
        ctx.lineTo(c*s,d*s)
      }
    } else if (i===2) {
      ctx.rect(-s*.85,-s,s*1.7,s*2)
      for (const v of [-.33,.33]) {ctx.moveTo(-s*.85,v*s); ctx.lineTo(s*.85,v*s)}
      for (const v of [-.66,0,.66]) {ctx.moveTo(-s*.5,v*s); ctx.lineTo(-s*.2,v*s)}
    } else {
      ctx.rect(-s,-s*.8,s*2,s*1.25)
      ctx.moveTo(0,s*.45)
      ctx.lineTo(0,s*.9)
      ctx.moveTo(-s*.5,s*.9)
      ctx.lineTo(s*.5,s*.9)
    }
    ctx.stroke()
    ctx.restore()
  }
  clear()
  const restart = whileVisible(canvas,draw)
  const still = () => {if (reduced.matches) draw()}
  return {
    draw, restart, clear,
    send(next) {kind = next; since = now(); still()},
    verdict(which,hit) {
      for (const host of targets[which]) {
        // A miss stays visible until a new run, even if another rule matches on the same host.
        if (hosts[host]!=='miss') hosts[host] = hit ? 'hit' : 'miss'
        marks.push({host,hit,at:now()})
      }
      kind = null
      still()
    },
    // Rebuild a past moment without replaying its animation.
    restore(decisions,which=null) {
      hosts = hostNames.map(()=>null)
      for (const {kind:k,hit} of decisions) for (const host of targets[k]) if (hosts[host]!=='miss') hosts[host] = hit?'hit':'miss'
      focus = which ? targets[which] : []
      kind = null
      still()
    },
    end(stopped) {kind = null; isolated = stopped; risk = !stopped; still()},
    outcome(state) {isolated = state==='Stopped'; risk = state==='Complete'; still()}
  }
}
