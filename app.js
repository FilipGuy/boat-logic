import {wideTitle,pad,buildWide,machine} from './wide.js'
import {binderFile,leverFile,splitBinderFile} from './binder-file.js'
import {design} from './provider.js'
const published=document.documentElement.hasAttribute('data-static')
let session
import {lockRule,setting,generate,stepsFor,evaluate,examples,mechanics} from './logic.js'
import {viewport} from './view.js'
import {calculatorTitle,isCalculator,buildCalculator,simulate,readDisplay,ports,positions,keys,wiringText} from './calculator.js'
import {driverFor,typeOf} from './calculator.js'
const $=s=>document.querySelector(s),by=id=>document.getElementById(id)
const click=(id,fn)=>by(id).onclick=fn
const icon=name=>'<i data-lucide="'+name+'"></i>'
function icons(){
 lucide.createIcons()
 document.querySelectorAll('button[title]').forEach(b=>{if(!b.textContent)b.setAttribute('aria-label',b.title)})
}
const art={
 Switch:'<path fill="#252c36" d="M4 20 30 9 56 20V32L30 44 4 32Z"/><path fill="#bec7cf" d="M4 20 30 7 56 20 30 33Z"/><path fill="#3c444b" d="M11 20 29 11 49 20 30 29Z"/><path fill="#9d2827" d="M16 14 43 12V20L30 27 16 21Z"/><path fill="#f35145" d="M16 14 31 8 44 13 30 21Z"/><path stroke="white" stroke-width="2" d="m31 13 5 1"/>',
 Gate:'<path fill="#2a3948" d="M5 18 55 18V32L30 44 5 32Z"/><path stroke="#aab4be" stroke-width="5" d="M10 24v12m8-8v12m8-8v12m8-12v12m8-16v12m8-16v12"/><path fill="#21374b" d="M2 16 58 16V24L30 38 2 24Z"/><path fill="#40607c" d="M2 16 30 2 58 16 30 30Z"/><path fill="none" stroke="#0c121a" stroke-width="2" d="m18 16 12-6 7 4q6 5-10 7Zm-3-3 5 2m4-6 4 3m8 7 7 4"/>',
 'Light Bulb':'<defs><radialGradient id="y" cx=".35" cy=".2" r=".8"><stop stop-color="#fff8b6"/><stop offset="1" stop-color="#ffc23e"/></radialGradient></defs><path fill="#293340" d="M9 29H51V36L30 46 9 36Z"/><path fill="#a5aeb9" d="M9 29 30 19 51 29 30 39Z"/><ellipse fill="#3e4853" cx="30" cy="29" rx="13" ry="6"/><rect x="21" y="17" width="18" height="14" rx="5" fill="#84909b"/><circle fill="url(#y)" cx="30" cy="14" r="13"/>'
}
let plan,steps,index,state,bits,question,top=false,finished=false
const dialog=$('dialog')
function modal(title,content){
 by('modalTitle').textContent=title
 by('body').innerHTML=content
 if(!dialog.open)dialog.showModal()
 icons()
}
function list(title,items,choose){
 modal(title,'')
 if(!items.length)by('body').textContent='Your next build will appear here.'
 items.forEach((name,i)=>{
  const b=document.createElement('button')
  b.textContent=name;b.insertAdjacentHTML('beforeend',icon('arrow-up-right'))
  b.onclick=()=>{dialog.close();choose(name,i)}
  by('body').append(b)
 })
 icons()
}
function config(n){
 return '<div class="settings">'+['AND','OR','XOR','NOT'].map(op=>'<div class="row">'+op+'<strong>'+((op==='NOT'?n.inv:n.op===op)?'On':'Off')+'</strong></div>').join('')+'</div>'
}
function inspect(id){
 if(plan.mode==='lever')return leverPress(id)
 const n=plan.nodes[id]
 if(!n.from.length){
  bits[id]=n.kind==='Button'||!bits[id];refresh()
  if(n.kind==='Button'){
   const source=plan
   setTimeout(()=>{if(source===plan){bits[id]=false;refresh();if(dialog.open&&by('body').querySelector('[data-switch]'))test()}},350)
  }
  return
 }
 gateMap(id)
}
const view=viewport(by('view'),id=>{if(plan)inspect(id)})
let values
function leverResult(){
 const row=bits.join(' ')
 return bits.length===3?row+' = '+readDisplay(values):row||'Choose 1–9'
}
function leverPress(id){
 if(id===12)return showPorts()
 const key=keys[id]
 const note=by('notice')
 note.hidden=true
 if(id===11)bits=[]
 else if(bits.length===3||((bits.length===1)!==(id>=9))){
  note.textContent=bits.length===3?'Press Reset to start again.':bits.length===1?'Choose + or − next.':'Choose a digit from 1 to 9.'
  note.hidden=false;return
 }else bits.push(key)
 refresh()
}
function showPorts(){gateMap(null,true)}
function showBuild(){
 document.body.classList.toggle('wide',!!plan.wide)
 document.body.classList.remove('empty')
 by('view').classList.toggle('keypad',plan.mode==='lever')
 by('how').textContent=plan.mode==='lever'?'Click the display for wiring':'Click inputs or hold marked keys'
 by('idea').placeholder='Describe another circuit…'
 by('genericMap').hidden=plan.mode==='lever'
 history.replaceState(null,'',plan.mode==='lever'?'#calculator':'#build')
}
function renderCalculator(){
 values=simulate(plan,bits)
 by('result').classList.remove('inactive')
 by('result').textContent=leverResult()
 const signals=keys.map(()=>false)
 signals.push(ports.map(p=>values.get(p)))
 view.update(plan,signals,[])
 document.querySelectorAll('[data-gate]').forEach(b=>b.classList.toggle('lit',values.get(b.dataset.gate)))
 localStorage.setItem('boat-session',JSON.stringify({question,index,bits,finished,rule:calculatorTitle}))
}
function loadLever(prompt=calculatorTitle,saved){
 clearTimers()
 plan=buildCalculator(localStorage.getItem('boat-buffer')==='true');question=prompt;steps=plan.groups;bits=saved?.bits||[]
 mapIndex=plan.byName.get(localStorage.getItem('boat-cell'))?.index||0
 by('name').textContent=plan.title
 showBuild()
 by('parts').className='calc'
 by('parts').innerHTML='<button id="restartCalc">Reset input</button><button id="ports">14 outputs</button><button id="allGates" class="black">Gate map ↗</button><button id="wiring">Save wiring ↓</button>'
 click('restartCalc',()=>leverPress(11))
 click('ports',showPorts)
 click('allGates',()=>gateMap())
 click('wiring',()=>by('save').click())
 top=true
 goto(saved?.index||0,saved?.finished)
 orient(true)
}
function gateRows(step){
 if(!step.gates?.length)return ''
 return '<p>Click a gate to see its location and wiring. Green means on. NOR means OR with NOT on. Leave NOT off for other modes.</p>'+step.gates.map(n=>'<button class="calcRow" data-gate="'+n.name+'"><strong>'+n.cell+' · '+n.name+' · '+typeOf(n)+'</strong><small>From '+n.from.join(', ')+'</small></button>').join('')
}
click('genericMap',()=>gateMap())
document.addEventListener('keydown',e=>{
 if(plan?.mode!=='lever'||dialog.open||e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return
 const id=keys.indexOf(e.key==='-'?'−':e.key==='Escape'?'Reset':e.key)
 if(id!==-1){e.preventDefault();if(!e.repeat)leverPress(id)}
})
const names=ids=>ids.map(id=>plan.nodes[id].name).join(', ')
const switches=()=>plan.nodes.filter(n=>!n.from.length)
const bulbs=()=>plan.nodes.filter(n=>n.kind==='Light Bulb'||n.output)
function result(){
 if(plan.mode==='add'){
  const sums={A:0,B:0,C:0}
  switches().forEach(n=>{if(state[n.id])sums[n.name[0]]+=Number(n.name.split(' · ')[1]||1)})
  return [sums.A,sums.B,...(switches()[0].name==='Carry in'?[sums.C]:[])].join(' + ')+' = '+bulbs().reduce((s,n,i)=>s+(state[n.id]?2**i:0),0)
 }
 return bulbs().filter(n=>state[n.id]).map(n=>n.name).join(', ')||'Outputs off'
}
let delays={},lastInput={},timers=new Set()
function clearTimers(){
 for(const timer of timers)clearTimeout(timer)
 timers.clear();delays={};lastInput={}
}
function keyEvent(e){
 if(!plan||plan.wide||plan.mode==='lever'||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
 const n=plan.nodes.find(n=>n.key===(e.code==='Space'?'Space':e.key.toUpperCase()))
 if(!n||e.type==='keydown'&&(dialog.open||e.target.tagName==='INPUT'))return
 e.preventDefault();bits[n.id]=e.type==='keydown';refresh()
}
document.addEventListener('keydown',keyEvent)
document.addEventListener('keyup',keyEvent)
window.addEventListener('blur',()=>{
 if(!plan||plan.wide||plan.mode==='lever')return
 for(const n of plan.nodes)if(n.key&&bits[n.id]){bits[n.id]=false;refresh()}
})
function refresh(){
 if(plan.wide)return renderWide()
 if(plan.mode==='lever')return renderCalculator()
 const waiting=plan.nodes.filter(n=>n.seconds)
 for(const n of waiting)delays[n.id]??=false
 state=evaluate(plan,bits,delays)
 for(const n of waiting){
  const value=state[n.from[0]]
  if(value===(lastInput[n.id]??false))continue
  lastInput[n.id]=value
  const timer=setTimeout(()=>{
   timers.delete(timer);delays[n.id]=value;refresh()
   if(dialog.open&&by('body').querySelector('[data-switch]'))test()
  },n.seconds*1000)
  timers.add(timer)
 }
 by('result').textContent=result()
 by('result').classList.toggle('inactive',!bulbs().some(n=>state[n.id]))
 const s=steps[index]
 view.update(plan,state,finished?[]:s.ids,finished?[]:s.links)
 localStorage.setItem('boat-session',JSON.stringify({question,index,bits,finished,rule:plan.rule||question}))
}
function test(){
 if(plan.wide)return gateMap(plan.nodes.find(n=>n.name==='D1a').id)
 if(plan.mode==='lever')return showPorts()
 modal('Test switches','<p>'+plan.info+'</p>'+switches().map(n=>'<button data-switch="'+n.id+'">'+n.name+'<strong>'+ (bits[n.id]?'On':'Off')+'</strong></button>').join('')+'<div class="settings">'+bulbs().map(n=>'<div class="row">'+n.name+'<strong>'+(state[n.id]?'On':'Off')+'</strong></div>').join('')+'</div><strong>'+result()+'</strong>')
 document.querySelectorAll('[data-switch]').forEach(b=>b.onclick=()=>{inspect(+b.dataset.switch);test()})
}
function goto(i,done=false){
 index=i;finished=done

 const box=by('steps')
 by('counter').textContent=finished?'Build complete':'Step '+(i+1)+' of '+steps.length
 by('bar').innerHTML=steps.map((s,j)=>'<i class="'+(j<=i?'done':'')+'"></i>').join('')
 box.innerHTML=steps.map((s,j)=>{
  const active=i===j&&!finished,past=j<i||finished
  return '<div class="step '+(active?'current':past?'complete':'')+'"><button data-step="'+j+'"><span class="num">'+(past?icon('check'):j+1)+'</span>'+s.title+'</button>'+
   (active?'<div class="detail">'+s.body+gateRows(s)+(s.settings?config(s.settings):'')+(s.links||[]).map(([a,b])=>'<div class="link">'+names([a])+icon('arrow-right')+names([b])+'</div>').join('')+'</div>':'')+'</div>'
 }).join('')
 box.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>goto(+b.dataset.step))
 box.querySelectorAll('[data-gate]').forEach(b=>b.onclick=()=>{const n=plan.byName.get(b.dataset.gate);if(n.name.endsWith(' dark'))includeDark=true;gateMap(n.index)})
 by('prev').disabled=!index&&!finished
 by('next').innerHTML=finished?'Start again '+icon('rotate-ccw'):index===steps.length-1?'Finish '+icon('check'):'Next step '+icon('arrow-right')
 icons()
 const current=box.querySelector('.current')
 if(current)box.scrollTop=current.offsetTop-box.firstElementChild.offsetTop-12
 refresh()
 if(plan.mode==='lever')view.home(top)
 if(!plan.wide&&plan.mode!=='lever'&&plan.nodes.length>10){
  if(steps[i].ids.length===1)view.focus(steps[i].ids[0])
  else view.home(top)
 }
}
function load(data,prompt,saved){
 clearTimers()
 plan=data;question=prompt;steps=stepsFor(plan);bits=saved?.bits||{}
 for(const n of plan.nodes)if(n.key||n.kind==='Button')bits[n.id]=false
 by('parts').className=''
 showBuild()
 if(!saved&&plan.mode==='add')bits[0]=true
 by('name').textContent=plan.title
 by('parts').innerHTML=''
 for(const kind of new Set(plan.nodes.map(n=>n.kind))){
  const nodes=plan.nodes.filter(n=>n.kind===kind)
  if(!nodes.length)continue
  const b=document.createElement('button')
  b.innerHTML=art[kind]?'<svg viewBox="0 0 60 48">'+art[kind]+'</svg>'+nodes.length+' '+({Switch:'Switch',Gate:'Gate','Light Bulb':'Bulb'})[kind]+(nodes.length===1?'':kind==='Switch'?'es':'s'):icon(({'Sensor Block':'scan-line','Display Block':'monitor','Delay Block':'timer','Remote Controller':'gamepad-2',Magnet:'magnet',Wheel:'circle-dot',Piston:'move-horizontal'})[kind]||'box')+nodes.length+' '+kind
  b.onclick=()=>list(kind+' locations',nodes.map(n=>n.name+' · Column '+(n.col+1)+', row '+(n.row+1)),(_,i)=>{view.focus(nodes[i].id);$('aside').classList.remove('open')})
  by('parts').append(b)
 }
 orient(false);goto(Math.min(saved?.index||0,steps.length-1),saved?.finished)
 $('aside').classList.remove('open')
}
let computer
function widePress(k){
 const last=bits.at(-1),end=last==='=',op=bits.findIndex(x=>'−+×÷'.includes(x))
 const count=bits.length-1-op
 if(k==='Reset')bits=[]
 else if(end||(!isNaN(k)?count===3:k==='='?op<1||!count:op!==-1||!count)){
  by('notice').hidden=false
  by('notice').textContent=end?'Press Reset first.':count===3?'Three digits maximum. Choose an operator or =.':'Enter a number, one operator, another number and =.'
  return
 }else bits.push(k)
 by('notice').hidden=true
 refresh()
}
function renderWide(){
 const finishedInput=bits.at(-1)==='='
 const input=bits.join('')
 if(computer.input!==input){
  const answer=computer.run(bits)
  computer.input=input
  state=Array.from(computer.v,Boolean)
  by('equation').textContent=input||'Enter a number'
  by('answer').textContent=finishedInput?answer:input.split(/[−+×÷]/).at(-1)||'0'
  by('result').textContent=finishedInput?input+' '+answer:'Button calculator'
  by('wideStatus').textContent=finishedInput?(answer==='DIV 0'?'Cannot divide by zero. Press Reset.':'Result from the gate simulation · Reset to start again'):'0–999 per number · Division drops the remainder'
 }
 localStorage.setItem('boat-session',JSON.stringify({question,index,bits,finished,rule:wideTitle}))
}
function loadWide(saved){
 clearTimers()
 plan=buildWide();computer=machine(plan);bits=saved?.bits||[];question=wideTitle
 const delays=plan.nodes.filter(n=>n.seconds),total=plan.nodes.filter(n=>n.op).length
 const wires=plan.nodes.reduce((s,n)=>s+n.from.length,0)
 plan.info='One operation per reset. Press Reset, then 123 × 4 =. Wait until Busy turns off. Read the top row of three digits first, then the lower row. Ignore blank leading digits.'
 steps=[
  {title:'Test before placing everything',body:'Experimental. The simulation assumes both edges pass through Delay Blocks and XOR uses odd parity. Test a button into a 0.1 s delay and a bulb. Check that the bulb goes on and off. Test a two-way NOR memory pair too.'},
  {title:'Place the board',body:'Use Top view. Start at A1 and place '+plan.cols+' parts per row. Keep equal spacing in both directions. The three delays occupy grid cells too. Save wiring for every position and setting.'},
  {title:'Set the delays',body:delays.map(n=>n.cell+' = '+n.seconds+' seconds').join(' · ')+'. Leave the clock return disconnected until the rest is built. Check that the input pulse lasts longer than 0.1 seconds.'},
  {title:'Add 16 buttons',body:'Match the keypad on the left of the map. Space centers one grid step apart. Pulse one at a time and wait for release.'},
  {title:'Place the 45 bulbs',body:'D1–D3 go across the top. D4–D6 go below. Within each digit a is top, then b–f go clockwise. The middle is g. Add Sign, Error and Busy below.'},
  {title:'Bind source first',body:'Use the map for individual links or export to Boat Binder. Keep the whole grid visible and follow the calibration prompts. Never repeat an existing link.'},
  {title:'Try it in game',body:plan.info+' Test 1 + 2 = 3, 5 − 9 = −4, 99 ÷ 8 = 12 and 999 × 999 = 998001. The clock may take over a minute.'}
 ]
 by('name').textContent=wideTitle
 showBuild()
 history.replaceState(null,'','#three-digit')
 by('parts').className='calc'
 by('parts').innerHTML='<div class="wideCount">'+total+' gates · 3 delays · '+wires+' links</div><button id="wiring">Save wiring ↓</button><button id="findLamp">Find a bulb</button><button id="splitLayout">Two layouts ↓</button>'
 click('wiring',()=>by('save').click())
 click('findLamp',()=>gateMap(plan.nodes.find(n=>n.name==='D1a').id))
 click('splitLayout',()=>{
  const files=splitBinderFile(binderFile(plan.title,plan.nodes))
  list('Build in two layouts',files.map((f,i)=>['Layout 1','Layout 2','Connect layouts'][i]+' · '+f.links.length+' bindings'),(_,i)=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(files[i])],{type:'application/json'}))
   a.download='Boat Logic - '+files[i].title+'.json'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  })
 })
 by('how').textContent='Press buttons or type · Enter = · Esc resets'
 by('widePad').innerHTML='<div class="wideFace"><span id="equation"></span><output id="answer"></output></div><div class="wideKeys">'+pad.map(k=>'<button data-key="'+k+'" class="'+(k==='='?'black':isNaN(k)?'operator':'')+'">'+k+'</button>').join('')+'</div><small id="wideStatus"></small>'
 by('widePad').querySelectorAll('button').forEach(b=>b.onclick=()=>widePress(b.dataset.key))
 goto(saved?.index||0,saved?.finished)
}
document.addEventListener('keydown',e=>{
 if(!plan?.wide||dialog.open||e.repeat||e.target.tagName==='INPUT'||e.ctrlKey||e.altKey||e.metaKey)return
 const k=({Enter:'=',Escape:'Reset','*':'×','/':'÷','-':'−'})[e.key]||e.key
 if(pad.includes(k)){e.preventDefault();widePress(k)}
})
function boardNodes(){
 if(plan.wide)return plan.nodes
 const middle=Math.max(...plan.nodes.map(n=>n.row))/2
 return plan.nodes.map(n=>({...n,z:(n.row-middle)*4,x:n.x*4/3.9,cell:(n.row<26?String.fromCharCode(65+n.row):'R'+(n.row+1)+'-')+(n.col+1),group:n.kind}))
}
function download(text,ext){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text],{type:ext==='json'?'application/json':'text/plain'}))
 a.download='Boat Logic - '+plan.title+'.'+ext
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
click('binderFile',()=>{
 let data
 if(plan.mode==='lever')data=leverFile(plan,includeDark)
 else data=binderFile(plan.title,boardNodes())
 download(JSON.stringify(data),'json')
})

// The gate map and export use the same physical cell IDs and source lists.
let mapIndex=0,includeDark=localStorage.getItem('boat-dark')==='true'
function gateMap(start,expanded=false){
 const calc=plan.mode==='lever'
 dialog.classList.add('mapMode')
 modal('3D gate map','<section id="mapLayout"><div id="board"><div id="scene"></div><div class="mapBar glass"><button id="tilt">3D</button><button id="flat">Top</button><button id="closer" title="Zoom to selection">Focus</button><button id="mapTags">Labels</button></div><div class="mapHint">Drag to rotate · Scroll to zoom · Right-drag to pan</div></div><section id="inspector"></section></section>')
 let nodes,board,active,overhead=expanded||plan.wide
 const side=by('inspector')
 const studio=viewport(by('scene'),id=>choose(id))
 function build(){
  if(calc){
   const gates=includeDark?plan.gates:plan.gates.slice(0,-9)
   const zOffset=(Math.ceil(gates.length/10)-1)*2
   const inputs=keys.map((name,i)=>({name,kind:i===11?'Button':'Lever',x:-26.5+i%3*3.5,z:(Math.floor(i/3)-1.5)*3.5,from:[],group:'Controls'}))
   const display={name:'Display',kind:'Display',from:gates.filter(g=>ports.some(p=>driverFor(p)&&[driverFor(p),driverFor(p)+' dark'].includes(g.name))).map(g=>g.name),x:26.5,z:0,group:'Two digits'}
   const segments=ports.map((name,i)=>{
    const driver=driverFor(name),bar=i%7
    const [x,z]=[[0,-6],[3,-3],[3,3],[0,6],[-3,3],[-3,-3],[0,0]][bar]
    const from=driver?[driver,...(includeDark?[driver+' dark']:[])]:[]
    return {name,kind:'Segment',bulb:!includeDark,group:(i<7?'Left':'Right')+' digit · '+positions[bar],x:27+x+10*Math.floor(i/7),z,from,
     horizontal:x===0,unused:!driver,cell:driver?plan.byName.get(driver).cell:null}
   })
   nodes=[...gates.map(g=>({...g,x:g.index%10*4-15,z:Math.floor(g.index/10)*4-zOffset})),...inputs,...(expanded?segments:[display])]
   // Ra–Rg name both the signal gates and the bulbs. Only gates and controls can send signals.
   const ids=new Map(nodes.slice(0,gates.length+inputs.length).map((n,i)=>[n.name,i]))
   nodes=nodes.map((n,id)=>({...n,id,from:n.from.map(s=>ids.get(s))}))
  }else nodes=boardNodes()
  board={board:true,nodes,wide:plan.wide}
  const states=calc?nodes.map(n=>n.kind==='Display'?ports.map(p=>values.get(p)):values.get(n.name)):state
  studio.update(board,states)
  if(overhead)studio.home(true)
 }
 function choose(i){
  active=Math.max(0,Math.min(i,nodes.length-1))
  const g=nodes[active]
  if(g.kind==='Display'){expanded=true;overhead=true;build();choose(nodes.findIndex(n=>n.kind==='Segment'&&n.name==='Ra'));return}
  if(calc&&!expanded&&g.kind==='Gate'&&nodes.at(-1).from.includes(g.id)){
   expanded=true;build();choose(g.id);return
  }
  const dest=nodes.filter(n=>n.from.includes(active))
  const gates=nodes.filter(n=>n.kind==='Gate'||n.kind==='Delay Block')
  const k=gates.indexOf(g)
  const feedback=dest.some(t=>g.from.includes(t.id))
  const pin=(n,dir)=>'<button class="pin '+dir+'" data-i="'+n.id+'">'+(n.cell?'<b>'+n.cell+'</b>':'')+n.name+'</button>'
  const displayPins=calc&&g.kind==='Gate'?ports.filter(p=>driverFor(p)&&[driverFor(p),driverFor(p)+' dark'].includes(g.name)):[]
  const targets=displayPins.map(p=>'<button class="pin dst" data-port="'+p+'">'+p+' · '+(p[0]==='L'?'left ':'right ')+positions[ports.indexOf(p)%7]+'</button>').join('')+dest.filter(n=>n.kind!=='Segment').map(n=>pin(n,'dst')).join('')
  const segment=g.kind==='Segment'
  const heading=plan.wide&&g.output?nodes[g.from[0]].cell+' → '+g.name:segment?(g.unused?'No wire':g.from.map(id=>nodes[id].cell).join(' + '))+' → '+g.name:(g.cell?g.cell+' · ':'')+g.name
  const list=g.from.map(id=>pin(nodes[id],'src')).join('')
  const sequence=plan.wide&&g.output?nodes.filter(n=>n.output):gates
  const pos=sequence.indexOf(g)
  const next=segment?nodes[active+1]:sequence[pos+1]
  const place=plan.wide?(g.description||g.kind)+' · Grid ('+(g.col+1)+', '+(g.row+1)+') from A1, counting A1 as (1, 1).':segment?g.unused?'Leave this bar off. No wire needed.':'Click '+g.cell+' first, then the '+g.group.toLowerCase()+' bar ('+g.name+').'+(includeDark?' Repeat with '+nodes[g.from[1]].cell+' painted black. Set Additive off.':' Use one bulb per bar.'):g.cell?'Row '+(calc?g.cell[0]:g.row+1)+', column '+(calc?g.cell.slice(1):g.col+1):'Left of the gate grid'
  side.innerHTML='<div class="row"><strong>'+(k>=0?(plan.wide?'Grid part ':'Gate ')+(k+1)+' of '+gates.length:g.kind)+'</strong><button id="wireSave">Save ↓</button></div>'+
   (calc?'<div class="mapOpts"><label><input id="dark" type="checkbox" '+(includeDark?'checked':'')+'> Display Blocks (+9) · off for bulbs</label><label><input id="loop" type="checkbox" '+(plan.buffered?'checked':'')+'> Buffered loops (+10)</label></div>':'')+
   '<div class="mapInfo">'+(expanded?'<div class="ports">'+ports.map((p,j)=>'<button data-port="'+p+'" style="grid-area:'+['1/2','2/3','4/3','5/2','4/1','2/1','3/2'][j%7].split('/').map((v,k)=>Number(v)+(k&&j>=7?4:0)).join('/')+'" title="'+(j<7?'Left':'Right')+' '+positions[j%7]+' · '+(plan.byName.get(driverFor(p))?.cell||'unused')+'" class="'+(values.get(p)?'lit ':'')+((segment?p===g.name:displayPins.includes(p))?'currentPort':'')+'">'+p+'</button>').join('')+'</div>':'')+'<small>'+g.group+'</small><h2>'+heading+'</h2><div>'+place+'</div>'+(setting(g)?'<p>'+setting(g)+'</p>':'')+
   (g.op?'<div class="settings row"><b>Mode &nbsp; '+g.op+'</b><b>NOT &nbsp; '+(g.inv?'On':'Off')+'</b></div>':'')+
   (list?'<h4>Bind these to '+(segment?g.name:g.cell||g.name)+'</h4><div class="pins">'+list+'</div>':'')+
   (targets?'<h4>Bind '+(g.cell||g.name)+' to these</h4><div class="pins">'+targets+'</div>':'')+
   (displayPins.length&&includeDark?'<p>Paint this gate '+(g.name.endsWith(' dark')?'black':'bright')+'. Bind both color drivers to each bar with Additive off.</p>':'')+
   (feedback?'<p>Purple means bind both ways. Place both gates first.</p>':'')+
   (calc&&k>=0&&k<(plan.buffered?3:2)?'<p>Press Reset, then pulse +. Second should stay on until Reset. If two-way bindings fail, try Buffered loops.</p>':'')+
   '<p>Count rows from the top in Top view. Use the Binding Tool to follow the arrows. '+(plan.wide?'Use equal spacing. Buttons are to the left of A1. D1 to D3 read across the upper row and D4 to D6 across the lower row.':calc?'Space gate centers 2 studs apart in both directions.':'Align the first part of each column with row A. Space the gate centers 2 studs apart.')+'</p></div>'+
   '<div class="row mapMoves"><button id="mapPrev" '+((segment?g.name==='La':pos<=0)?'disabled':'')+'>← Back</button><button id="mapNext" class="black">'+(next?segment?'Next bar →':plan.wide&&g.output?'Next bulb →':'Next gate →':'Done')+'</button></div>'
  if(plan.wide){
   const jump=document.createElement('input')
   jump.placeholder='Find A1, D1a, Busy or Key 7'
   jump.className='key';jump.setAttribute('aria-label','Find part')
   jump.onkeydown=e=>{
    if(e.key!=='Enter')return
    const n=nodes.find(n=>n.cell.toLowerCase()===jump.value.trim().toLowerCase())
    if(n){choose(n.id);studio.focus(n.id)}else jump.select()
   }
   side.prepend(jump)
  }
  side.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>choose(+b.dataset.i))
  side.querySelectorAll('[data-port]').forEach(b=>b.onclick=()=>{
   if(!expanded){expanded=true;overhead=true;build()}
   choose(nodes.findIndex(n=>n.kind==='Segment'&&n.name===b.dataset.port))
  })
  click('mapPrev',()=>choose(segment?active-1:sequence[pos-1].id))
  click('mapNext',()=>next?choose(next.id):dialog.close())
  click('wireSave',()=>by('save').click())
  if(calc){
   by('dark').onchange=e=>{
    includeDark=e.target.checked;localStorage.setItem('boat-dark',String(includeDark));build();choose(Math.max(0,nodes.findIndex(n=>n.kind===g.kind&&n.name===g.name)))
   }
   by('loop').onchange=e=>{
    const buffered=e.target.checked
    localStorage.setItem('boat-buffer',String(buffered))
    plan=buildCalculator(buffered);steps=plan.groups
    goto(index,finished);build();choose(Math.max(0,nodes.findIndex(n=>n.kind===g.kind&&n.name===g.name)))
   }
   if(k>=0){mapIndex=k;localStorage.setItem('boat-cell',g.name)}
  }
  if(segment)studio.frame([active,...g.from])
  studio.trace(active)
 }
 click('tilt',()=>{overhead=false;studio.home(false)})
 click('flat',()=>{overhead=true;studio.home(true)})
 click('closer',()=>studio.focus(active))
 click('mapTags',()=>studio.labels())
 dialog.addEventListener('close',()=>{studio.dispose();dialog.classList.remove('mapMode');dialog.onkeydown=null},{once:true})
 dialog.onkeydown=e=>{
  if(e.target.tagName==='INPUT')return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();by(e.key==='ArrowRight'?'mapNext':'mapPrev').click()}
 }
 build()
 choose(expanded?nodes.findIndex(n=>n.kind==='Segment'&&n.name==='Ra'):calc?(start??mapIndex):(start??nodes.find(n=>n.kind==='Gate')?.id??0))
}
const recents=()=>JSON.parse(localStorage.getItem('boat-history')||'[]')
let pending
async function ask(prompt,local=false){
 if(!prompt||by('send').disabled)return
 if(/\b(?:3|three)[ -]?digit calculator\b/i.test(prompt)){
  by('idea').value='';by('idea').blur();by('notice').hidden=true
  loadWide();return
 }
 const preset=Object.values(mechanics).flat().find(m=>m.title.toLowerCase()===prompt.trim().toLowerCase())
 if(preset||isCalculator(prompt)){
  by('notice').hidden=true
  by('idea').value=''
  by('idea').blur()
  if(preset)load({...generate(preset),rule:preset},prompt)
  else loadLever(prompt)
  localStorage.setItem('boat-history',JSON.stringify([prompt,...recents().filter(x=>x!==prompt)].slice(0,20)))
  return
 }
 const request=new AbortController();pending=request
 const notice=by('notice')
 notice.hidden=false;notice.textContent='Planning your circuit…';by('send').disabled=true
 try{
  let data
  const lock=lockRule(prompt)
  if(lock)data={...generate(lock),rule:lock}
  else if(published){
   const rule=session&&!local?await design(session.name,session.key,prompt):prompt
   if(request.signal.aborted)return
   data={...generate(rule),rule}
  }else{
  const res=await fetch('/plan',{signal:request.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,local})})
  data=await res.json()
  if(!res.ok)throw Error(data.error||'Try a shorter prompt.')
  }
  load(data,prompt)
  by('idea').value='';by('idea').blur();notice.hidden=true
  localStorage.setItem('boat-history',JSON.stringify([prompt,...recents().filter(x=>x!==prompt)].slice(0,20)))
  }catch(e){if(!request.signal.aborted)notice.textContent=e.message}
 finally{if(pending===request){pending=null;by('send').disabled=false}}
}
function orient(value){
 top=value;by('iso').classList.toggle('active',!value);by('top').classList.toggle('active',value);view.home(top)
}
click('iso',()=>orient(false));click('top',()=>orient(true))
click('fit',()=>view.home(top));click('minus',()=>view.zoom(.8));click('plus',()=>view.zoom(1.25))
click('labels',()=>by('labels').classList.toggle('active',!view.labels()))
click('next',()=>finished?goto(0):index===steps.length-1?goto(index,true):goto(index+1))
click('prev',()=>goto(finished?index:index-1));click('reset',()=>goto(0))
click('result',test);click('close',()=>dialog.close())
click('history',()=>list('Recent builds',recents(),v=>ask(v)))
click('examples',()=>{
 modal('Examples','<input id="filter" class="key" type="search" placeholder="Find a build or part…" aria-label="Search examples">')
 by('filter').oninput=e=>{
  const q=e.target.value.toLowerCase().trim()
  for(const section of by('body').querySelectorAll('details')){
   for(const b of section.querySelectorAll('button'))b.hidden=!b.dataset.search.includes(q)
   section.hidden=!section.querySelector('button:not([hidden])')
   section.open=!!q&&!section.hidden
  }
 }
 for(const [category,items] of Object.entries({'Calculators':[wideTitle,calculatorTitle],...mechanics,'Logic circuits':examples})){
  const section=document.createElement('details')
  section.className='examplesGroup'
  const heading=document.createElement('summary')
  heading.textContent=category+' ('+items.length+')'
  section.append(heading)
  for(const item of items){
   const b=document.createElement('button')
   const title=item.title||item
   b.dataset.search=JSON.stringify(item).toLowerCase()
   b.textContent=title
   if(item.info){
    const desc=document.createElement('small')
    desc.textContent=item.info
    b.append(desc)
   }
   b.onclick=()=>{dialog.close();ask(title,true)}
   section.append(b)
  }
  by('body').append(section)
 }
})
click('project',()=>{
 modal(plan.title,'<p id="request"></p><p>'+plan.info+'</p><button class="black" id="edit">Edit prompt</button>')
 by('request').textContent=question
 click('edit',()=>{dialog.close();by('idea').value=question;by('idea').focus()})
})
click('help',()=>modal('How to build','<p>Describe a circuit or choose Examples. Examples work without a key. For open-ended prompts, connect Gemini or OpenAI in AI settings. For precise rules use A AND (B OR NOT C).</p><p>In Build a Boat for Treasure, use the Building Tool to place parts. Top view shows the columns from left to right and rows from top to bottom. Spacing is flexible.</p><p>Use the Property Tool for gates and the Binding Tool for connections. The lines show bindings. You do not need physical wires.</p><p>Green means on. Blue lines show the current binding step. Click a gate for settings or the live result for all switches. Right-drag to pan.</p><p>To use Boat Binder, export JSON and import it in the Windows app. Match the 3D gate map in Top view, then hover each requested part in Roblox and press F6. Test one link with F7 and verify it before F8. Press Esc to stop. Click sensors to simulate detection. Hold a marked key for a seat or remote. Delays use seconds. Mechanical outputs preview the signal only. Binary addition supports up to 8 bits. The Lever calculator has its own memory simulation. Use 1–9, +, − and Escape for Reset. Test feedback in Roblox before building the full circuit.</p>'))
click('save',()=>{
 if(plan.wide)return download([wideTitle,...steps.map(s=>s.title+' — '+s.body),...plan.nodes.map(n=>[n.cell,n.kind,n.name,n.op+(n.inv?' +NOT':''),n.seconds?n.seconds+' s':'','Grid '+(n.col+1)+','+(n.row+1),n.description||'',n.from.length?'From '+n.from.map(i=>plan.nodes[i].cell).join(', '):''].filter(Boolean).join(' · '))].join('\n'),'txt')
 const text=plan.mode==='lever'?wiringText(plan,includeDark):[plan.title,question,plan.info,'Use Top view. Count columns from left and rows from top.',...plan.nodes.map(n=>n.kind+' '+n.name+' · column '+(n.col+1)+', row '+(n.row+1)),...steps.map((s,i)=>[i+1+'. '+s.title,s.body,s.settings?s.settings.op+' On, other operators Off, NOT '+(s.settings.inv?'On':'Off'):'',...(s.links||[]).map(([a,b])=>names([a])+' → '+names([b]))].filter(Boolean).join('\n'))].join('\n\n')
 download(text,'txt')
})
$('form').onsubmit=e=>{e.preventDefault();ask(by('idea').value.trim())}
by('idea').oninput=()=>by('notice').hidden=true
document.onpointermove=e=>{const el=e.target.closest('.glass');if(el)el.style.setProperty('--x',e.clientX-el.getBoundingClientRect().left+'px')}
function emptyWorkspace(){
 document.body.classList.remove('wide')
 pending?.abort();pending=null;by('send').disabled=false
 clearTimers();plan=null
 document.body.classList.add('empty')
 by('view').classList.remove('keypad')
 by('idea').value=''
 by('notice').hidden=true
 by('idea').placeholder='Describe what you want to build…'
 by('resume').hidden=!localStorage.getItem('boat-session')
 view.update({intro:true,nodes:['AND','XOR','OR'].map((op,id)=>({kind:'Gate',id,op,x:(id-1)*2.65,z:id===1?.4:0,from:[]}))},[false,true,false])
 icons()
 by('idea').focus()
}
function restore(){
 const saved=JSON.parse(localStorage.getItem('boat-session')||'null')
 if(!saved)return emptyWorkspace()
 if(saved.rule===wideTitle)return loadWide(saved)
 if(saved.rule===calculatorTitle)loadLever(saved.question,saved)
 else load({...generate(saved.rule||saved.question),rule:saved.rule},saved.question,saved)
}
function route(){
 if(dialog.open)dialog.close()
 try{
  if(location.hash==='#three-digit')return loadWide()
  if(location.hash==='#gate-map'||location.hash==='#calculator'){
   const map=location.hash==='#gate-map'
   const saved=JSON.parse(localStorage.getItem('boat-session')||'null')
   loadLever(calculatorTitle,saved?.rule===calculatorTitle?saved:null)
   if(map)gateMap()
  }else if(location.hash==='#build')restore()
  else emptyWorkspace()
 }catch(err){console.error(err);emptyWorkspace()}
}
click('newBuild',()=>{history.replaceState(null,'',location.pathname);emptyWorkspace()})
click('resume',restore)
document.querySelectorAll('[data-prompt]').forEach(b=>b.onclick=()=>ask(b.dataset.prompt,true))
window.addEventListener('hashchange',route)
route()
async function providerName(){
 const {name}=published?(session||{}):await (await fetch('/provider',{cache:'no-store'})).json()
 by('provider').querySelector('span').textContent=name||'AI settings'
 return name
}
providerName()
click('provider',async()=>{
 const current=await providerName()
 modal('AI settings','<p>New prompts go to your chosen provider. Examples run locally. API charges may apply.</p><select class="key" id="vendor" aria-label="Provider"><option>Gemini</option><option>OpenAI</option></select><a target="_blank" rel="noopener noreferrer" id="getKey">Get an API key ↗</a><input type="password" class="key" id="secret" aria-label="API key" autocomplete="off" placeholder="Paste API key"><p>The key stays in '+(published?'this tab until reload':'local server memory until shutdown')+' or until you disconnect. Only the chosen provider receives it. Testing sends one small request.</p><p id="keyError" role="alert"></p><button id="testKey">Test key</button><button class="black" id="useKey">Use key</button>'+(current?'<button id="disconnect">Disconnect '+current+'</button>':''))
 const vendor=by('vendor')
 vendor.value=current||'Gemini'
 vendor.onchange=()=>{
  by('secret').value=''
  by('getKey').href=vendor.value==='Gemini'?'https://aistudio.google.com/apikey':'https://platform.openai.com/api-keys'
 }
 vendor.onchange()
 click('testKey',async()=>{
  const key=by('secret').value.trim(),status=by('keyError'),btn=by('testKey'),name=vendor.value
  if(!key){status.textContent='Paste a key first.';return}
  btn.disabled=true;status.textContent='Testing '+name+'…'
  try{
   if(published)generate(await design(name,key,'Make a switch AND a sensor control a piston.'))
   else{
    const res=await fetch('/test-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,key})})
    if(!res.ok)throw Error((await res.json()).error||'Check the key.')
   }
   status.textContent=name+' returned a valid circuit. Click Use key to connect.'
  }catch(e){status.textContent=e.message}
  finally{btn.disabled=false}
 })
 async function change(name){
  const key=by('secret').value.trim()
  if(published){
   if(name&&!/^\S{12,512}$/.test(key)){by('keyError').textContent='Check your API key.';return}
   session=name?{key,name}:null
   await providerName();dialog.close();return
  }
  const res=await fetch('/provider',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,key})})
  if(!res.ok){by('keyError').textContent='Check your API key and try again.';return}
  await providerName();dialog.close()
 }
 click('useKey',()=>change(vendor.value))
 if(current)click('disconnect',()=>change(null))
})
dialog.onclose=()=>{if(by('secret'))by('secret').value=''}
