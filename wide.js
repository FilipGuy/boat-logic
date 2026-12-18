// A shared 10-bit adder, 20-bit shift register and a serial decimal converter.
// Signals are names until layout. Every feedback link is exported, including the clock.
export const wideTitle='3-digit calculator'
export const pad=['7','8','9','÷','4','5','6','×','1','2','3','−','Reset','0','=','+']
export const bars=['top','upper right','lower right','bottom','lower left','upper left','middle']
export const rowName=i=>i<26?String.fromCharCode(i+65):rowName(Math.floor(i/26)-1)+rowName(i%26)
export function buildWide(){
 const parts=[],memo=new Map(),inverse=new Map()
 let section='Input'
 const range=n=>Array.from({length:n},(_,i)=>i)
 function add(name,type,from=[],extra={}){
  const inv=type==='NOR'||type==='NAND'
  parts.push({name,kind:extra.kind||'Gate',op:inv?type.slice(1):type,inv,from,group:section,...extra})
  return name
 }
 for(const k of pad)add(k,'',[],{kind:'Button'})
 const gate=(type,...args)=>{
  if(type==='AND'&&args.includes(false))return false
  if(type==='OR'&&args.includes(true))return true
  if(args.some(x=>x===true)&&type==='XOR')throw Error('Constant XOR')
  const inputs=args.filter(x=>x!==(type==='AND'))
  if(!inputs.length)return type==='AND'
  const from=[...new Set(inputs)]
  if(type==='XOR'&&inputs.length!==from.length)throw Error('Repeated XOR input')
  if(from.length===1)return from[0]
  const key=type+':'+from.slice().sort().join(',')
  if(!memo.has(key))memo.set(key,add('N'+parts.length,type,from))
  return memo.get(key)
 }
 const and=(...x)=>gate('AND',...x),or=(...x)=>gate('OR',...x),xor=(...x)=>gate('XOR',...x)
 function not(x){
  if(typeof x==='boolean')return !x
  if(inverse.has(x))return inverse.get(x)
  const n=parts.find(p=>p.name===x)
  const y=n&&['OR','AND'].includes(n.op)&&!n.inv?add('N'+parts.length,'N'+n.op,n.from):add('N'+parts.length,'NOR',[x])
  inverse.set(x,y);inverse.set(y,x);return y
 }
 function latch(name,set,clear=false){
  const neg=name+' inv'
  add(neg,'NOR',[set,name])
  add(name,'NOR',[neg,'Reset',...(clear?[clear]:[])])
  inverse.set(name,neg);inverse.set(neg,name)
  return name
 }
 const delay=(name,x,seconds)=>add(name,'',[x],{kind:'Delay Block',seconds})
 function phases(x){
  const y=delay(x+' wait',x,.1)
  return [and(x,y),not(or(x,y)),and(x,not(y)),and(not(x),y)]
 }
 function reg(name,d,[sample,write,clearSample,clearWork]){
   // Fold the sample strobe into each product term for single-use multiplexers.
   const source=parts.find(n=>n.name===d)
   const terms=source?.op==='OR'&&!source.inv?source.from.map(x=>parts.find(n=>n.name===x)):[]
   let sampleBit
   if(terms.length&&terms.every(t=>t?.op==='AND'&&!t.inv)){
    sampleBit=name+' sample'
    add(sampleBit+' inv','NOR',[sampleBit,...terms.map(t=>and(sample,...t.from))])
    add(sampleBit,'NOR',[sampleBit+' inv','Reset',clearSample])
   }else sampleBit=latch(name+' sample',and(sample,d),clearSample)
   return latch(name,and(write,sampleBit),clearWork)
 }
 const bits=(name,n)=>range(n).map(i=>name+' '+i)
 function sum(a,b,carry=false){
  const result=a.map((x,i)=>{
   const y=b[i]||false
   const p=xor(x,y),s=xor(p,carry)
   carry=or(and(x,y),and(p,carry))
   return s
  })
  return [result,carry]
 }
 const digit=range(10).map(String),op=or('+','−','×','÷')
 const entry=bits('Entry',10),inputClock=phases(or(...digit,op))
 const A=entry.map((x,i)=>latch('First '+i,and(op,x)))
 const B=entry
 // 10x + digit. Old digit at most 99, so bit 7 and above need not feed back.
 const encoded=range(4).map(i=>or(...digit.filter(d=>Number(d)&(1<<i))))
 const [ten]=sum([false,false,false,...entry.slice(0,7)],[false,...entry.slice(0,7)])
 const [next]=sum(ten,encoded)
 entry.forEach((name,i)=>reg(name,and(or(...digit),next[i]),inputClock))
 const mul=latch('Multiply','×'),div=latch('Divide','÷'),sub=latch('Subtract','−')
 const go=latch('Go','=')
 const error=and(go,div,not(or(...B)))
 section='Clock and counters'
 const running=and(go,not('Done'),not(error),not('Reset'))
 const tick=add('Tick','AND',[running,not('Return')])
 delay('Return',tick,.3)
 const clock=phases(tick)
 const R=bits('Work',20),rem=bits('Remainder',4),count=bits('Cycle',5)
 const started=reg('Started',go,clock)
 const decimal='Decimal',fix='Absolute'
 const load=not(started),iter=and(started,not(decimal),not(fix))
 const times=and(iter,mul),over=and(iter,div),simple=and(iter,not(or(mul,div)))
 const equal=(bits,n)=>and(...bits.map((b,i)=>n&(1<<i)?b:not(b)))
 const last=equal(count,9),write=and(decimal,equal(count,20)),shift=and(decimal,not(write))
 const plusOne=count.map((x,i)=>i?xor(x,and(...count.slice(0,i))):not(x))
 const advance=or(shift,and(or(times,over),not(last)))
 count.forEach((n,i)=>reg(n,and(advance,plusOne[i]),clock))
 section='Shared arithmetic'
 const low=R.slice(0,10),high=R.slice(10)
 const minus=or(sub,div)
 const left=range(10).map(i=>or(and(simple,A[i]),and(times,high[i]),and(over,R[9+i])))
 const right=B.map((x,i)=>xor(minus,or(and(fix,low[i]),and(not(fix),x,or(not(mul),low[0])))))
 const [out,carry]=sum(left,right,minus)
 const negative=and(simple,sub,not(carry))
 reg(fix,negative,clock)
 const sign=latch('Negative',and(clock[0],negative))
 reg(decimal,or(decimal,fix,and(simple,not(negative)),and(or(times,over),last)),clock)
 section='Decimal conversion'
 // Divide by ten from the most significant bit. The low bit passes through unchanged.
 const take=and(shift,or(rem[3],and(rem[2],or(rem[1],rem[0]))))
 const nextRem=[R[19],xor(rem[0],take),xor(rem[1],and(take,not(rem[0]))),xor(rem[2],and(take,or(rem[0],rem[1])))]
 rem.forEach((n,i)=>reg(n,and(shift,nextRem[i]),clock))
 section='Work register'
 R.forEach((n,i)=>{
  const leftShift=i?R[i-1]:false
  const product=i<9?R[i+1]:i===19?carry:out[i-9]
  const quotient=i===0?carry:i<10?leftShift:or(and(carry,out[i-10]),and(not(carry),leftShift))
  const arithmetic=i<10?out[i]:i===10?and(carry,not(sub)):false
  const d=or(and(load,A[i]||false),and(times,product),and(i<10?over:and(over,not(last)),quotient),
   and(or(simple,fix),arithmetic),and(shift,i?leftShift:take),and(write,n))
  reg(n,d,clock)
 })
 section='Result and sign'
 const empty=not(or(...R))
 reg('Done',or('Done',and(write,empty)),clock)
 const cursor=bits('Digit',3)
 cursor.forEach((n,i)=>reg(n,xor(n,and(write,...cursor.slice(0,i))),clock))
 // Decode a single BCD remainder and reuse the seven lines for all six digits.
 const [a,b,c,d]=rem
 const segments=[
  or(b,d,not(xor(a,c))),
  or(not(c),not(xor(a,b))),
  or(a,not(b),c),
  or(d,and(not(c),or(b,not(a))),and(c,xor(a,b))),
  and(not(a),or(b,not(c))),
  or(d,and(not(a),not(b)),and(c,not(and(a,b)))),
  or(d,xor(b,c),and(c,not(a)))
 ]
 const lamps=[]
 for(let i=0;i<6;i++){
  section='Digit '+(6-i)+' from left'
  const store=and(clock[0],write,equal(cursor,i))
  segments.forEach((s,j)=>{
   const name='D'+(6-i)+'abcdefg'[j]
   lamps.push([name,latch('Show '+name,and(store,s)),bars[j]])
  })
 }
 section='Bulbs'
 for(const [name,x,label] of [...lamps,['Sign',sign,'negative'],['Error',error,'divide by zero'],['Busy',running,'wait']])
  add(name,'',[x],{kind:'Light Bulb',output:true,description:label})
 const used=new Set(parts.filter(n=>n.output||n.kind==='Button').map(n=>n.name))
 for(let count=-1;count!==used.size;){
  count=used.size
  for(const n of parts)if(used.has(n.name))for(const x of n.from)used.add(x)
 }
 const active=parts.filter(n=>used.has(n.name)),byName=new Map(active.map(n=>[n.name,n]))
 const fanout=new Map()
 for(const n of active)for(const x of n.from)fanout.set(x,(fanout.get(x)||0)+1)
 for(const n of active)if(n.op==='AND'||n.op==='OR'){
  n.from=[...new Set(n.from.flatMap(x=>{
   const t=byName.get(x)
   if(t.op===n.op&&!t.inv&&/^N\d+$/.test(x)&&fanout.get(x)===1){
    used.delete(x);return t.from
   }
   return [x]
  }))]
 }
 return layoutWide(active.filter(n=>used.has(n.name)))
}

function layoutWide(nodes){
 const lookup=new Map(nodes.map((n,id)=>[n.name,id]))
 if(lookup.size!==nodes.length)throw Error('Duplicate part')
 const gates=nodes.filter(n=>!n.output&&n.kind!=='Button'),cols=Math.ceil(Math.sqrt(gates.length*1.35)),height=Math.ceil(gates.length/cols)
 let index=0
 nodes.forEach((n,id)=>{
  n.id=id
  n.from=n.from.map(k=>{
   if(!lookup.has(k))throw Error(n.name+' missing '+String(k))
   return lookup.get(k)
  })
  if(n.kind==='Button'){n.col=id%4-5;n.row=Math.floor(id/4)+Math.floor(height/2)-2;n.cell='Key '+n.name}
  else if(n.output){
   const digit=Number(n.name[1]),j=n.name.startsWith('D')?'abcdefg'.indexOf(n.name[2]):-1
   n.col=cols+1+(j<0?['Sign','Error','Busy'].indexOf(n.name):((digit-1)%3)*4+[1,2,2,1,0,0,1][j])
   n.row=Math.floor(height/2)+(j<0?6:(digit<=3?-6:0)+[0,1,3,4,3,1,2][j])
   n.cell=n.name
  }else{
   n.col=index%cols;n.row=Math.floor(index++/cols);n.cell=rowName(n.row)+(n.col+1)
  }
  n.x=(n.col-cols/2-3)*4;n.z=(n.row-(height-1)/2)*4
 })
 return {title:wideTitle,wide:true,nodes,cols,height}
}

// Compile the same gate graph used for export into Boolean event simulation.
// Delays propagate both edges. Each tick represents 0.1 s of simulated time.
export function machine(plan){
 const nodes=plan.nodes,v=new Uint8Array(nodes.length),ids=new Map(nodes.map(n=>[n.name,n.id]))
 const gates=nodes.filter(n=>n.op||n.output)
 const delays=nodes.filter(n=>n.seconds).map(n=>({n,q:Array(Math.round(n.seconds*10)-1).fill(0)}))
 const get=name=>v[ids.get(name)]
 function settle(){
  for(let t=0;t<80;t++){
   let changed=false
   for(const g of gates){
    let x=g.op==='AND'?1:0
    for(const k of g.from){
     if(g.op==='XOR')x^=v[k]
     else if(g.op==='AND')x&=v[k]
     else x|=v[k]
    }
    x^=Number(g.inv)
    if(v[g.id]!==x){v[g.id]=x;changed=true}
   }
   if(!changed)return
  }
  throw Error('Gate loop did not settle.')
 }
 function step(){
  settle()
  for(const {n,q} of delays)q.push(v[n.from[0]])
  for(const {n,q} of delays){v[n.id]=q.shift()}
  settle()
 }
 function press(k){
  v[ids.get(k)]=1
  for(let i=0;i<4;i++)step()
  v[ids.get(k)]=0
  for(let i=0;i<4;i++)step()
 }
 function result(){
  if(get('Error'))return 'DIV 0'
  const masks=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
  let s=''
  for(let i=1;i<=6;i++){
   const lit=[...'abcdefg'].filter(l=>get('D'+i+l)).join('')
   if(lit)s+=masks.indexOf(lit)
  }
  return (get('Sign')?'−':'')+s
 }
 function run(keys){
  press('Reset')
  for(const k of keys)press(k)
  let t=0
  while(get('Busy')&&t++<1300)step()
  if(get('Busy'))throw Error('Clock stalled')
  return result()
 }
 return {get,run,press,step,result,v}
}
