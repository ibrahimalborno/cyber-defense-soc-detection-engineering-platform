// One set of simulated packets, two configurations. The divider shows what each one sends to an analyst.
(() => {
  const section = el('tuning')
  const limit = lab.scan.count, seconds = lab.scan.seconds
  const spread = (n,duration,port) => Array.from({length:n},(_,i)=>({t:i*duration/n,port:port(i)}))
  const cases = [
    {name:'Loud scan',traffic:'1,000 ports in 5 seconds',packets:spread(1000,5,i=>i),replayed:true,
      note:'The original rule raises an alert for every SYN after the 30th. The tuned rule raises one per target per minute, at the same trigger point.'},
    {name:'Three-minute scan',traffic:'1,000 ports in 3 minutes',packets:spread(1000,180,i=>i),replayed:true,
      note:'Each minute crosses the limit again, so the tuned rule repeats once per minute. An analyst still sees that the scan is continuing.'},
    {name:'Slow scan',traffic:'31 ports in 5 minutes',packets:spread(31,300,i=>i),
      note:'Neither rule fires, because no single minute holds more than 30 packets. The separate distinct-port search finds it over five minutes.'},
    {name:'Routine check',traffic:'40 connections to one port in a minute',packets:spread(40,60,()=>443),
      note:'This is normal monitoring. The tuned rule still raises one false alert. The distinct-port search ignores it because only one port was used.'}
  ]
  function outcome(packets) {
    const windows = new Map(), buckets = new Map()
    for (const {t,port} of packets) {
      const minute = Math.floor(t/seconds), bucket = Math.floor(t/(lab.v2.minutes*60))
      windows.set(minute,(windows.get(minute)||0)+1)
      if (!buckets.has(bucket)) buckets.set(bucket,new Set())
      buckets.get(bucket).add(port)
    }
    const counts = [...windows.values()]
    return {
      before:counts.reduce((sum,n)=>sum+Math.max(0,n-limit),0),
      after:counts.filter(n=>n>limit).length,
      review:[...buckets.values()].filter(ports=>ports.size>=lab.v2.count).length
    }
  }

  const box = make('div','tuning')
  const picker = make('div','choice')
  picker.setAttribute('role','group')
  picker.setAttribute('aria-label','Simulated traffic')
  const picks = cases.map((item,i)=>press(item.name,()=>pick(i)))
  picker.append(...picks)
  const traffic = make('p','tuning-traffic')
  const frame = make('div','compare')
  const before = make('div','compare-side before'), after = make('div','compare-side after')
  function side(node,title) {
    const canvas = make('canvas'), text = make('div','compare-text')
    canvas.setAttribute('aria-hidden','true')
    const number = make('b'), label = make('span','',title), extra = make('small')
    text.append(label,number,extra)
    node.append(canvas,text)
    return {canvas,number,extra,begin:fitCanvas(canvas,()=>draw())}
  }
  let current = 0, result = outcome(cases[0].packets), shown = 1, anim
  const left = side(before,'Original rule'), right = side(after,'Tuned setup')
  const slider = make('input')
  slider.type = 'range'
  slider.min = 0
  slider.max = 100
  slider.value = 50
  slider.setAttribute('aria-label','Compare the original rule with the tuned setup')
  const handle = make('i','compare-handle')
  frame.append(after,before,handle,slider)
  const note = make('p'), proof = make('p','tuning-proof')
  note.setAttribute('role','status')
  box.append(make('h3','','Before and after tuning'),make('p','','Each filled block is one alert in the queue, and an outlined block is a search result. Drag the divider to compare the same simulated traffic.'),picker,traffic,frame,note,proof)
  section.append(box)
  function move() {
    frame.style.setProperty('--at',slider.value+'%')
    slider.setAttribute('aria-valuetext',slider.value+'% original, '+(100-slider.value)+'% tuned')
  }
  slider.oninput = move
  function plural(n,word) {return n+' '+word+(n===1?'':'s')}
  function draw() {
    if (!shown) return
    paint(left,result.before,'#a9c3cc',false)
    paint(right,result.after,ink.mint,true,result.review)
  }
  function paint({begin},alerts,color,fromRight,review=0) {
    const [ctx,w,h] = begin()
    if (!w) return
    const top = 128, room = h-top-18, width = w-40
    // Fit the largest case once, so a block means the same amount on both sides.
    const most = Math.max(result.before,40)
    const size = Math.max(5,Math.min(20,Math.floor(Math.sqrt(width*room/most)*.94)))
    const columns = Math.floor(width/size)
    const count = Math.round(alerts*shown)
    const cell = (i,fill) => {
      const col = i%columns, row = Math.floor(i/columns)
      const x = fromRight ? w-20-(col+1)*size : 20+col*size
      ctx.beginPath()
      ctx.roundRect(x+1,top+row*size+1,size-2,size-2,Math.min(3,size/4))
      fill ? ctx.fill() : ctx.stroke()
    }
    ctx.fillStyle = color
    for (let i=0;i<count;i++) cell(i,true)
    if (review) {
      ctx.strokeStyle = ink.mint
      ctx.lineWidth = 1.5
      for (let i=0;i<review;i++) cell(alerts+i,false)
    }
  }
  function pick(i) {
    current = i
    result = outcome(cases[i].packets)
    picks.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    traffic.textContent = 'Simulated traffic: '+cases[i].traffic
    countTo(left.number,result.before,n=>Math.round(n).toLocaleString('en-US'))
    countTo(right.number,result.after,n=>Math.round(n))
    left.extra.textContent = result.before===1 ? 'alert' : 'alerts'
    right.extra.textContent = (result.after===1?'alert':'alerts')+', '+plural(result.review,'search result')
    note.textContent = cases[i].note
    proof.textContent = cases[i].replayed ? 'Calculated in your browser. Replaying synthetic packets through Suricata 7.0.3 gave the same alert counts. Neither is live lab evidence.' : 'Calculated in your browser from the rule limits. Not live lab evidence.'
    cancelAnimationFrame(anim)
    if (reduced.matches) {shown = 1; draw(); return}
    const start = performance.now()
    const tick = t => {
      shown = Math.max(.001,smooth((t-start)/700))
      draw()
      if (t-start<700) anim = requestAnimationFrame(tick)
    }
    anim = requestAnimationFrame(tick)
  }
  move()
  pick(0)
})()
