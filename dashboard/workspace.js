// Read only the rendered run rows. Never import browser exercises here.
(() => {
  const board = document.querySelector('.soc-board')
  const table = board.querySelector('table')
  const timeline = [...board.querySelectorAll('ol li')]
  const rows = [...table.tBodies[0].rows].filter(row => row.cells.length === 6)
  const tools = document.createElement('div')
  tools.className = 'desk-tools'
  tools.innerHTML = `<label>Find records<input type="search" placeholder="Rule, SID, host or time"></label>
    <label>Severity<select><option>All</option><option>High</option><option>Medium</option><option>Low</option><option>Unknown</option></select></label>
    <label>Case state<select><option>All</option><option>Open</option><option>Investigating</option><option>Closed</option></select></label>
    <button type="button">Light console</button>`
  board.querySelector('dl').after(tools)
  const mode = tools.querySelector('button')
  mode.onclick = () => {
    const light = board.classList.toggle('day')
    mode.textContent = light ? 'Dark console' : 'Light console'
  }
  const status = document.createElement('p')
  status.setAttribute('role','status')
  tools.after(status)
  const [search, severity, state] = tools.querySelectorAll('input,select')
  const dialog = document.createElement('dialog')
  dialog.className = 'case-sheet'
  dialog.innerHTML = `<form method="dialog"><button>Close ×</button></form><h3>Investigation</h3><pre></pre>
  <label>Case state<select><option>Open</option><option>Investigating</option><option>Closed</option></select></label>
  <label>Assessment<select><option>Unreviewed</option><option>True positive</option><option>False positive</option><option>Expected activity</option></select></label>
  <label>Analyst notes<textarea rows="5"></textarea></label>
  <p>Notes stay in this tab. I review and redact the report before sharing.</p>
  <button type="button" class="export">Download report ↓</button>`
  board.append(dialog)
  const fields = dialog.querySelectorAll('select,textarea')
  const cases = rows.map((row,i) => {
    const text = [...row.cells].map(cell=>cell.textContent.trim()).join(' · ')
    const item = {row,text,level:row.dataset.level||'Unknown',values:['Open','Unreviewed','']}
    const open = () => {
      dialog.querySelector('pre').textContent = text+'\nSeverity · '+item.level
      fields.forEach((field,n)=>{
        field.value=item.values[n]
        field.oninput=()=>{item.values[n]=field.value; filter()}
      })
      dialog.querySelector('.export').onclick=()=>{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob(['SOC review\n'+text+'\nSeverity: '+item.level+'\n'+item.values.join('\n')],{type:'text/plain'}))
        a.download='incident-'+(i+1)+'.txt'
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),1000)
      }
      dialog.showModal()
    }
    const trigger = document.createElement('button')
    trigger.textContent = item.level+' · Review ↗'
    trigger.dataset.level = item.level
    trigger.onclick = open
    row.cells[1].append(trigger)
    row.onclick = e => {if(e.target!==trigger) open()}
    const point=timeline[i]
    const jump=document.createElement('button')
    jump.textContent=point.lastChild.textContent
    jump.onclick=open
    point.lastChild.replaceWith(jump)
    return item
  })
  function filter(){
    let count=0
    cases.forEach(({row,text,level,values},i)=>{
      const visible = (severity.value==='All'||level===severity.value) &&
        (state.value==='All'||state.value===values[0]) &&
        (text+' '+values.join(' ')).toLowerCase().includes(search.value.trim().toLowerCase())
      row.hidden=timeline[i].hidden=!visible
      if(visible) count++
    })
    const marked=cases.filter(x=>x.values[1]==='False positive').length
    status.textContent=cases.length ? count+' of '+cases.length+' records'+(marked ? ' · '+marked+' marked false positive in this tab' : '') : ''
  }
  for(const field of [search,severity,state]) field.oninput=filter
  filter()
})()
