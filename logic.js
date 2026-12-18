export const examples = ['1-bit calculator','2-bit calculator','Full adder','4-switch combination lock with code 1011','Light if either switch is on','Majority vote','A XOR (B AND C)','2-to-4 decoder','2-bit comparator','Half subtractor','Multiplexer']
import {extras,hardwareRule} from './machines.js'
export function evaluate(plan, switches,delays={}){

 const states=[]
 for(const n of plan.nodes){
  const bits=n.from.map(i=>states[i])
  const high=!n.from.length?!!switches[n.id]:n.kind==='Delay Block'&&n.id in delays?delays[n.id]:n.op==='AND'?bits.every(Boolean):n.op==='XOR'?bits.filter(Boolean).length%2===1:bits.some(Boolean)
  states.push(high!==n.inv)
 }
 return states
}
export function lockRule(prompt){
 const match=prompt.trim().match(/^(?:(?:please )?(?:make|build|create|design)(?: me)? )?(?:an? )?(?:simple )?(?:(\d+|nine)[ -]+(?:options?|switch(?:es)?|levers?|bits?) )?(?:combination |code )?lock(?: (?:with (?:the )?code |code )?([01]+))?[.!?]?$/i)
 if(!match||(!match[1]&&!match[2]))return
 const count=match[1]?.toLowerCase()==='nine'?9:Number(match[1]||match[2].length)
 if(count<2||count>16)throw Error('Use 2 to 16 switches for a combination lock.')
 if(match[2]&&match[2].length!==count)throw Error('Enter exactly '+count+' zeros and ones.')
 return 'lock '+(match[2]||'1011001010010110'.slice(0,count))
}
export function generate(request){
 if(typeof request==='object')return custom(request)
 request=lockRule(request)||request
 const hardware=hardwareRule(request)
 if(hardware)return custom(hardware)
 let q=request.toLowerCase().trim().replace(/\b(one|two|three|four|five|six|seven|eight)\b(?=[ -]*(?:bit|switch|input|lever|button))/g,m=>'one two three four five six seven eight'.split(' ').indexOf(m)+1)
 q=q.replace(/\b(only|exactly) 1\b/g,'$1 one')
 const nodes=[]
 function add(kind,name,from=[],op='',inv=false){
  if(nodes.length>=100)throw Error('Try a smaller circuit, up to 100 parts.')
  const id=nodes.length
  nodes.push({id,kind,name,from,op,inv,col:from.length?1+Math.max(...from.map(i=>nodes[i].col)):0})
  return id
 }
 const sw=name=>add('Switch',name), lamp=(name,id)=>add('Light Bulb',name,[id])
 let num=0
 function gate(type,from,name){
  const inv=['NOT','NAND','NOR','XNOR'].includes(type)
  const op=({NOT:'OR',NAND:'AND',NOR:'OR',XNOR:'XOR'})[type]||type
  num++
  return add('Gate',name||type+' '+num,from,op,inv)
 }
 const and=(...ids)=>gate('AND',ids),or=(...ids)=>gate('OR',ids),xor=(...ids)=>gate('XOR',ids),not=id=>gate('NOT',[id])
 let title,info,mode='logic'
 const width=Number(q.match(/(\d+)[ -]*bits?/)?.[1]||1)
 const count=Number(q.match(/(\d+)[ -]*(switch|lever|input|button)/)?.[1]||2)
 const check=(v,max=8)=>{if(v<1||v>max)throw Error('Use a size from 1 to '+max+'.')}
 check(width);check(count)
 const inputs=n=>Array.from({length:n},(_,i)=>sw(String.fromCharCode(65+i)))
 const expr=q.replace(/^(?:make |build |light (?:if|when) |out = )/,'').trim()
 if(/^(?:[a-h]|\s|\(|\)|and|or|not|xor|nand|nor|xnor)+$/.test(expr)&&/\b[a-h]\b/.test(expr)){
  const tokens=expr.toUpperCase().match(/NAND|XNOR|NOR|NOT|XOR|AND|OR|[A-H()]/g)
  const vars=new Map([...new Set(tokens.filter(t=>/^[A-H]$/.test(t)))].sort().map(t=>[t,sw(t)]))
  const prec={OR:1,NOR:1,XOR:2,XNOR:2,AND:3,NAND:3}
  function bad(){throw Error('Check the brackets and letters. Try A AND (B OR C).')}
  function parse(min=1){
   const t=tokens.shift()
   let a=vars.get(t)
   if(t==='('){a=parse();if(tokens.shift()!==')')bad()}
   if(t==='NOT')a=not(parse(4))
   if(a===undefined)bad()
   while(prec[tokens[0]]>=min){
    const op=tokens.shift()
    a=gate(op,[a,parse(prec[op]+1)])
   }
   return a
  }
  lamp('Output',parse());if(tokens.length)bad()
  title='Custom logic';info='The bulb follows '+expr.toUpperCase()+'.'
 }else if(/multiply|multiplication|divide|division|decimal|clock|timer|blink|counter|random|memory|flip.flop|seconds/.test(q)){
  throw Error('This needs a different circuit. Try a binary adder or a switch rule like A AND NOT B.')
 }else if(/subtract|minus/.test(q)){
  if(width!==1||q.includes('full'))throw Error('Only a half subtractor is available locally.')
  title='Half subtractor';info='A minus B. Borrow lights up when B is larger.'
  const [a,b]=inputs(2);lamp('Difference',xor(a,b));lamp('Borrow',and(not(a),b))
 }else if(/calc|calcu|adder|\badd\b|addition|plus|\bsum\b|\+/.test(q)){
  mode='add'
  const full=/full|carry.in/.test(q)
  title=full&&width===1?'Full adder':width+'-bit calculator'
  info=width===1?'Each switch adds 1. Sum alone means 1, Carry alone means 2. Add both lights for 3 if you have a carry input.':'Each switch adds the number beside it. Add the values of all lit bulbs to read the answer.'
  let carry=full?sw('Carry in'):undefined
  const sums=[]
  for(let i=0;i<width;i++){
   const a=sw(width===1?'A':'A · '+2**i),b=sw(width===1?'B':'B · '+2**i)
   const p=gate('XOR',[a,b],width===1&&!full?'XOR':null),g=gate('AND',[a,b],width===1&&!full?'AND':null)
   sums.push(carry===undefined?p:xor(p,carry))
   carry=carry===undefined?g:or(g,and(p,carry))
  }
  sums.concat(carry).forEach((id,i)=>lamp((i===width?'Carry':'Sum')+' · '+2**i,id))
 }else if(/lock|passcode|combination|code\s*\d/.test(q)&&!q.includes('decoder')){
  const code=q.match(/\b\d{2,}\b/)?.[0]||'1'.repeat(/switch|input|lever/.test(q)?count:4)
  if(/[^01]/.test(code)||code.length>16)throw Error('Use a code of up to 16 zeros and ones.')
  title='Combination lock';info='Set switches from top to bottom to '+code+'. 1 means on, 0 means off. The bulb means unlocked.'
  const ids=inputs(code.length),off=ids.filter(i=>code[i]==='0'),required=ids.filter(i=>code[i]==='1')
  if(off.length)required.push(off.length===1?not(off[0]):gate('NOR',off))
  lamp('Unlocked',required.length===1?required[0]:and(...required))
 }else if(/(?:at least|exactly|at most) (?:one|two|three|four|five|six|seven|eight|\d+) (?:out of |of |from )/.test(q)){
  const [,rule,word,total]=q.match(/(at least|exactly|at most) (\w+) (?:out of |of |from )(?:the )?(\w+)/)||[]
  const number=w=>Number(w)||'zero one two three four five six seven eight'.split(' ').indexOf(w)
  const k=number(word),m=number(total)
  check(m);check(k,m)
  const ids=inputs(m),memo=new Map()
  function threshold(n,t){
   const key=n+','+t
   if(!memo.has(key)){
    const subset=ids.slice(0,n)
    const id=n===1?ids[0]:t===1?or(...subset):t===n?and(...subset):or(threshold(n-1,t),and(ids[n-1],threshold(n-1,t-1)))
    memo.set(key,id)
   }
   return memo.get(key)
  }
  title=rule[0].toUpperCase()+rule.slice(1)+' '+k+' of '+m
  info='The bulb lights when '+title.toLowerCase()+' switches are on.'
  if(rule==='at most'&&k===m)throw Error('That light would always stay on. Try a smaller limit.')
  lamp('Output',rule==='at least'||k===m?threshold(m,k):rule==='at most'?not(threshold(m,k+1)):and(threshold(m,k),not(threshold(m,k+1))))
 }else if(/majority|vote|two (of|out)|2 (of|out)/.test(q)){
  if(count>3)throw Error('Try a three-switch majority vote.')
  title='Majority vote';info='At least two of the three switches must be on.'
  const [a,b,c]=inputs(3);lamp('Passed',or(and(a,b),and(b,c),and(a,c)))
 }else if(/decoder/.test(q)){
  title='2-to-4 decoder';info='A counts as 2 and B as 1. Only the matching bulb lights.'
  const [a,b]=inputs(2),na=not(a),nb=not(b)
  ;[[na,nb],[na,b],[a,nb],[a,b]].forEach((x,i)=>lamp('Value '+i,and(...x)))
 }else if(/multiplexer|\bmux\b/.test(q)){
  title='Multiplexer';info='Select off uses A. Select on uses B.'
  const [a,b]=inputs(2),s=sw('Select');lamp('Output',or(and(a,not(s)),and(b,s)))
 }else if(/compar/.test(q)){
  check(width,4)
  title=width+'-bit comparator';info='Add each side’s switch values to compare A with B.'
  let eq,gt,lt
  for(let i=width-1;i>=0;i--){
   const a=sw('A · '+2**i),b=sw('B · '+2**i)
   const g=and(a,not(b)),l=and(not(a),b),e=gate('XNOR',[a,b])
   gt=eq===undefined?g:or(gt,and(eq,g));lt=eq===undefined?l:or(lt,and(eq,l));eq=eq===undefined?e:and(eq,e)
  }
  lamp('A > B',gt);lamp('A = B',eq);lamp('A < B',lt)
 }else{
  let op=q.match(/\b(xnor|nand|nor|xor)\b/)?.[1]?.toUpperCase()
  if(!op)op=/neither|none|all off|both off/.test(q)?'NOR':/same|equal|match/.test(q)?'XNOR':/exactly one|only one|but not both|different/.test(q)?'XOR':/not both|unless both|not all/.test(q)?'NAND':/either|any|\bor\b/.test(q)?'OR':/both|\ball\b|\band\b/.test(q)?'AND':/inver|\bnot\b|switch is off/.test(q)?'NOT':null
  if(!op)throw Error('Try “a light when both switches are on”, “2-bit calculator” or A AND NOT B.')
  const ids=inputs(op==='NOT'?1:count)
  const exact=op==='XOR'&&count>2&&/exactly one|only one/.test(q)
  title=exact?'Exactly one':op+' gate'
  info=exact?'Only one switch can be on.':({AND:'All switches must be on.',OR:'Any switch can turn on the light.',NOT:'The light turns on when the switch is off.',XOR:'An odd number of switches must be on.',NAND:'The light turns off only when all switches are on.',NOR:'All switches must be off.',XNOR:'Zero or an even number of switches must be on.'})[op]
  lamp('Output',exact?or(...ids.map(id=>and(id,gate('NOR',ids.filter(x=>x!==id))))):gate(op,ids,op))
 }
 return layout(nodes,title,info,mode)
}
function custom(data){
 const {switches,gates,bulbs,title,info}=data
 const bad=()=>{throw Error('The AI gave an invalid circuit. Try a simpler description.')}
 if(![switches,gates,bulbs].every(Array.isArray)||!switches.length||switches.length>16||gates.length>60||!bulbs.length||bulbs.length>16)bad()
 if(typeof title!=='string'||title.length>64||typeof info!=='string'||info.length>500||/[<>]/.test(info))bad()
 const nodes=[]
 function add(kind,name,from,op='',inv=false){
  if(typeof name!=='string'||!/^[-a-zA-Z0-9 ]{1,24}$/.test(name)||nodes.some(n=>n.name===name))bad()
  if(new Set(from).size!==from.length||from.some(i=>!Number.isInteger(i)||i<0||!nodes[i]||nodes[i].output))bad()
  nodes.push({id:nodes.length,kind,name,from,op,inv,col:from.length?1+Math.max(...from.map(i=>nodes[i].col)):0})
 }
 switches.forEach(entry=>{
  const [name,kind='Switch',key]=Array.isArray(entry)?entry:[entry]
  if(!['Switch','Sensor Block','Car Seat','Pilot Seat','Remote Controller','Lever','Button'].includes(kind))bad()
  add(kind,name,[])
  if(['Car Seat','Pilot Seat','Remote Controller'].includes(kind)){
   if(typeof key!=='string'||!/^([A-Z0-9]|Space)$/.test(key)||nodes.some(n=>n.key===key))bad()
   nodes.at(-1).key=key
  }
 })
 gates.forEach((g,i)=>{
  if(!Array.isArray(g))bad()
  const [type,...from]=g
  if(type==='DELAY'){
   const [source,seconds]=from
   if(from.length!==2||!Number.isFinite(seconds)||seconds<.1||seconds>60)bad()
   add('Delay Block','Delay '+(i+1),[source])
   nodes.at(-1).seconds=seconds
   return
  }
  if(!['NOT','AND','OR','XOR','NAND','NOR','XNOR'].includes(type)||(type==='NOT'?from.length!==1:from.length<2))bad()
  const base={NOT:'OR',NAND:'AND',NOR:'OR',XNOR:'XOR'}[type]
  add('Gate',type+' '+(i+1),from,base||type,!!base)
 })
 for(const b of bulbs){
  if(!Array.isArray(b)||b.length<2||b.length>3)bad()
  const [name,source,kind='Light Bulb']=b
  if(!['Light Bulb','Display Block','Wheel','Magnet','Piston','Door','Boat Motor','Thruster'].includes(kind))bad()
  add(kind,name,[source])
  nodes.at(-1).output=true
 }
 return layout(nodes,title,info,'logic')
}
function layout(nodes,title,info,mode){
 const last=Math.max(...nodes.map(n=>n.col))
 for(const n of nodes)if(n.kind==='Light Bulb'||n.output)n.col=last
 for(let c=0;c<=last;c++){
  const group=nodes.filter(n=>n.col===c)
  group.forEach((n,i)=>{n.row=i;n.x=(c-last/2)*3.9;n.z=(i-(group.length-1)/2)*3.6})
 }
 return {nodes,title,info,mode}
}
export function setting(n){
 if(n.key)return 'Bind '+n.key+' on the '+n.kind+'. Hold the key to test.'
 if(n.seconds)return 'Set the delay to '+n.seconds+' seconds.'
 return ({'Sensor Block':'Aim the sensor at the detection area. Click it here to simulate detection.',
 'Display Block':'Use the signal as a color input. Turn Additive off. For a black reset bind an inverted black driver too.',
 Wheel:'Align the axle. Test spin direction before attaching the chassis.',
 Magnet:'Face the magnet toward the load. Test its reach.',
 Piston:'Point the rod toward the moving part. Allow space for the full stroke.',
 'Boat Motor':'Mount at the stern and check thrust direction.',Thruster:'Aim the exhaust away from the hull.',
 Button:'Click for a short pulse.'})[n.kind]||''
}
export function stepsFor({nodes,info}){
 const steps=[]
 const hardware=nodes.some(n=>!['Switch','Gate','Light Bulb'].includes(n.kind))
 if(hardware){
  for(const n of nodes){
   steps.push({title:'Place '+n.kind+' · '+n.name,ids:[n.id],body:'Column '+(n.col+1)+', row '+(n.row+1)+'. '+setting(n),settings:n.kind==='Gate'?n:null})
  }
 }else for(const kind of ['Switch','Gate','Light Bulb']){
  const group=nodes.filter(n=>n.kind===kind)
  if(kind==='Gate'){
   for(const n of group)steps.push({title:'Set up '+n.name,ids:[n.id],body:'Place a Gate in column '+(n.col+1)+', row '+(n.row+1)+'. Select it with the Property Tool. Match these settings.',settings:n})
  }else if(group.length)steps.push({title:'Place '+(group.length===1?'a ':group.length+' ')+(kind==='Switch'?'switch':'light bulb')+(group.length===1?'':kind==='Switch'?'es':'s'),ids:group.map(n=>n.id),body:'Use the Building Tool. In the '+(kind==='Switch'?'left':'right')+' column, place '+group.map(n=>n.name).join(', ')+(group.length>1?' from top to bottom':'')+'. '+(kind==='Switch'?'Use Top view to copy the layout.':'Keep each bulb separate.')})
 }
 if(info.startsWith('Set switches from top to bottom to '))steps[0].body+=' '+info
 for(const kind of hardware?['parts']:['Gate','Light Bulb']){
  const targets=nodes.filter(n=>hardware?n.from.length:n.kind===kind)
  for(let i=0;i<targets.length;i+=2){
   const batch=targets.slice(i,i+2)
   steps.push({title:hardware?'Bind the parts':kind==='Gate'?'Bind the gates':'Bind the lights',ids:batch.flatMap(n=>[...n.from,n.id]),body:'Use the Binding Tool. Follow each arrow from source to target. Remove any extra links.',links:batch.flatMap(n=>n.from.map(id=>[id,n.id]))})
  }
 }
 steps.push({title:'Test your build',body:info+(hardware?' Click inputs or hold the marked keys. This previews signals only.':' Flip switches here and compare with your game.'),ids:[]})
 return steps
}
// Gate indices follow the switches. Bulbs mark outputs for the in-game mechanism.
function example(title,info,switches,gates,bulbs){
 return {title,info,switches:switches.split('|'),gates,bulbs}
}
export const mechanics={
 ...extras,
 'Boat controls':[
  example('Engine start','Ignition needs fuel and a released brake.','Key|Fuel|Brake',[['NOT',2],['AND',0,1,3]],[['Engine',4]]),
  example('Twin thruster steering','Steer by cutting one thruster. Both turns together stop both thrusters.','Throttle|Left|Right',[['NOT',1],['NOT',2],['AND',0,3],['AND',0,4]],[['Port motor',5],['Starboard motor',6]]),
  example('Boost cutoff','Boost needs throttle and a cool engine. Heat overrides boost.','Throttle|Boost|Hot',[['NOT',2],['AND',0,1,3],['AND',1,2]],[['Turbo',4],['Heat warning',5]]),
  example('Forward and reverse','Conflicting commands stop the drive and light the warning.','Forward|Reverse',[['XOR',0,1],['AND',0,2],['AND',1,2],['AND',0,1]],[['Drive',3],['Back up',4],['Conflict',5]]),
  example('Bilge pump','Water starts the pump in Auto. Manual runs it independently.','Water|Auto|Manual',[['AND',0,1],['OR',2,3]],[['Pump',4]])
 ],
 'Doors and security':[
  example('Airlock doors','Only one door opens at a time. Lockdown blocks both.','Inner request|Outer request|Lockdown',[['NOR',1,2],['NOR',0,2],['AND',0,3],['AND',1,4]],[['Inner door',5],['Outer door',6]]),
  example('Captain override','Two crew keys open the hatch. The captain can open it alone.','Crew A|Crew B|Captain',[['AND',0,1],['OR',2,3]],[['Hatch',4]]),
  example('Intruder alarm','Arm the alarm, then trip either entry. Mute silences only the siren.','Armed|Window|Door|Mute',[['OR',1,2],['AND',0,4],['NOT',3],['AND',5,6]],[['Alert',5],['Siren',7]]),
  example('Drawbridge signals','Show green only when the bridge is down and locked. Otherwise show red.','Bridge down|Locked',[['AND',0,1],['NAND',0,1]],[['Green',2],['Red',3]]),
  example('Vault tamper lock','Both keys must match the required on state. A wrong switch triggers an alarm.','Key A|Key B|Decoy A|Decoy B',[['NOR',2,3],['AND',0,1,4],['OR',2,3]],[['Vault',5],['Alarm',6]])
 ],
 'Lights and power':[
  example('Navigation lights','At night, show running lights while moving or an anchor light when stopped.','Night|Moving',[['NOT',1],['AND',0,1],['AND',0,2]],[['Running',3],['Anchor',4]]),
  example('Backup power','Prefer the main supply. Switch to backup if main fails and flag a blackout if both fail.','Main|Backup',[['NOT',0],['AND',1,2],['NOR',0,1]],[['Use main',0],['Use backup',3],['Blackout',4]]),
  example('Three-way cabin light','Flipping any of the three switches changes the light.','Bow|Cabin|Stern',[['XOR',0,1,2]],[['Cabin light',3]]),
  example('Load shedding','Critical loads stay on with power. Extras switch off when the battery is low.','Power|Low battery|Extras',[['NOT',1],['AND',0,2,3],['AND',0,1]],[['Critical',0],['Comfort',4],['Save power',5]]),
  example('Light brightness selector','Power lights one bank. Bright adds a second bank and Flood turns on all three.','Power|Bright|Flood',[['OR',1,2],['AND',0,3],['AND',0,2]],[['Bank A',0],['Bank B',4],['Bank C',5]])
 ],
 'Machines':[
  example('Elevator limits','Up and Down stop at their respective end switches. Both commands together stop the lift.','Up|Down|At top|At bottom',[['NOR',1,2],['NOR',0,3],['AND',0,4],['AND',1,5]],[['Raise',6],['Lower',7]]),
  example('Cargo sorting','Route incoming cargo to one of two lanes. Heavy cargo always goes right.','Cargo|Heavy|Route right',[['OR',1,2],['NOR',1,2],['AND',0,4],['AND',0,3]],[['Left lane',5],['Right lane',6]]),
  example('Cooling fans','Warm starts one fan. Hot starts both. Service disables both.','Warm|Hot|Service',[['OR',0,1],['NOT',2],['AND',3,4],['AND',1,4]],[['Fan A',5],['Fan B',6]]),
  example('Two-speed winch','Hold Run to wind slowly or quickly. Overload stops the winch.','Run|Fast|Overload',[['NOR',1,2],['NOT',2],['AND',0,3],['AND',0,1,4]],[['Slow motor',5],['Fast motor',6]]),
  example('Tank level indicators','Show empty, filling or full. A high sensor without a low sensor signals a fault.','Low sensor|High sensor',[['NOR',0,1],['NOT',1],['AND',0,3],['AND',0,1],['NOT',0],['AND',1,6]],[['Empty',2],['Filling',4],['Full',5],['Fault',7]])
 ],
 'Puzzles and games':[
  example('Matching puzzle','Match both switches to their corresponding targets to solve the puzzle.','A|B|Target A|Target B',[['XNOR',0,2],['XNOR',1,3],['AND',4,5]],[['Solved',6]]),
  example('Exactly two plates','Activate exactly two of three plates. Three is too many.','Plate A|Plate B|Plate C',[['OR',0,1,2],['XNOR',0,1,2],['AND',3,4]],[['Reward',5]]),
  example('Team ready check','Light each team when both members are ready. Start when both teams are ready.','Blue A|Blue B|Red A|Red B',[['AND',0,1],['AND',2,3],['AND',4,5]],[['Blue ready',4],['Red ready',5],['Start',6]]),
  example('Race finish judge','Show a winner while only one finish pad is active. Both pads together mean a tie.','Pad A|Pad B|Race active',[['NOT',0],['NOT',1],['AND',0,4,2],['AND',1,3,2],['AND',0,1,2]],[['A wins',5],['B wins',6],['Tie',7]]),
  example('Binary score lights','Count active switches. The two lamps are worth one and two points.','Point A|Point B|Point C',[['XOR',0,1,2],['AND',0,1],['AND',1,2],['AND',0,2],['OR',4,5,6]],[['One',3],['Two',7]])
 ]
}
