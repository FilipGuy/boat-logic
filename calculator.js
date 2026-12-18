export const calculatorTitle='Lever calculator'
export const isCalculator=q=>typeof q==='string'&&(
 /\b(?:lever calculator|simple calculator)\b/i.test(q)||
 (/\b(?:calculator|calculate|addition and subtraction|add and subtract)\b/i.test(q)&&/\b(?:digits?|segments?|levers?|reset|minus|subtract)\b/i.test(q))
)
export const symbols=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
export const positions=['top','upper right','lower right','bottom','lower left','upper left','middle']
export const ports=Array.from('LR').flatMap(side=>Array.from('abcdefg',letter=>side+letter))
export const keys=['1','2','3','4','5','6','7','8','9','+','−','Reset']
const digits=keys.slice(0,9)
export const usage='Flip a digit on and back off. Do the same for + or −, then the second digit. Read the result and press Reset. In Roblox, leave all levers off before resetting.'
export function buildCalculator(buffered=false){
 const groups=[],gates=[],byName=new Map()
 function group(title,body){groups.push({title,body,gates:[],ids:[]})}
 function gate(name,type,...from){
  const n={name,op:type==='NOR'?'OR':type,inv:type==='NOR',from,kind:'Gate',index:gates.length}
  n.cell=String.fromCharCode(65+Math.floor(n.index/10))+(n.index%10+1)
  n.group=groups.at(-1).title
  gates.push(n);groups.at(-1).gates.push(n);byName.set(name,n)
  return name
 }
 function memory(name,...sources){
  const back=buffered?name+' link':name
  const inverse=gate(name+' inv','NOR',...sources,back)
  gate(name,'NOR','Reset',inverse)
  if(buffered)gate(back,'OR',name)
  return name
 }
 group('Place the controls',usage+' A click here pulses a lever automatically. Open Gate map for exact placements.')
 group('Test memory first','Place the first '+(buffered?3:2)+' gates before wiring. Reset, then pulse +. Second should stay on until Reset. '+(buffered?'The OR gate routes the return signal.':'If you cannot bind both ways, select Buffered loops on the map before continuing.')+' Stop if memory does not hold.')
 memory('Second','+','−')
 memory('Minus','−')
 group('Encode the levers','These four OR gates turn the nine lever inputs into four shared signals.')
 const weights=[1,2,4,8]
 for(const w of weights)gate('Key '+w,'OR',...digits.filter(d=>Number(d)&w))
 const bit=(letter,w)=>(letter==='A'?'First ':'Last ')+w
 for(const letter of ['A','B']){
  group('Remember digit '+letter,'Each group stores one part of the '+(letter==='A'?'first':'second')+' digit. Place the whole group before wiring its loop.')
  for(const w of weights)memory(bit(letter,w),gate(bit(letter,w)+' read','AND','Key '+w,letter==='A'?'Second inv':'Second'))
 }
 group('Add or subtract','Use XOR for odd parity. The carry gates are shared by both operations. Do not bind a lever directly to this row.')
 let carry
 for(const w of weights){
  const a=bit('A',w),b=bit('B',w)
  const x=gate('Flip '+w,'XOR',a,'Minus')
  const s=gate('Sum '+w,'XOR',a,b,...(carry?[carry]:[]))
  // For 3 bits, OR xor AND xor parity is the majority bit.
  if(!carry)carry=gate('Carry '+w,'AND',x,b)
  else{
   const any=gate('Any '+w,'OR',x,b,carry)
   const all=gate('All '+w,'AND',x,b,carry)
   carry=gate('Carry '+w,'XOR',any,all,s,'Minus')
  }
 }
 group('Drive the left digit','Tens drives the two right bars together. Sign drives the middle bar. Leave the other four left segments black.')
 gate('Sign','AND','Minus',carry)
 gate('Middle','OR','Sum 2','Sum 4')
 gate('Over nine','AND','Sum 8','Middle')
 gate('High','OR','Over nine',carry)
 gate('Tens','AND','High','Minus inv')
 group('Correct the answer','Negative numbers use their absolute value on the right. For sums of ten or more these gates subtract ten.')
 // Flipping higher bits negates a negative two’s complement value.
 // Adding 6 modulo 16 converts 10..18 to the decimal ones digit.
 gate('Neg 2','AND','Sign','Sum 1')
 gate('Unit 2','XOR','Sum 2','Neg 2','Tens')
 gate('Low pair','OR','Sum 1','Sum 2')
 gate('Neg 4','AND','Sign','Low pair')
 gate('Ten 4','AND','Tens','Sum 2')
 gate('Unit 4','XOR','Sum 4','Neg 4','Tens','Ten 4')
 gate('Low three','OR','Sum 1','Middle')
 gate('Neg 8','AND','Sign','Low three')
 gate('Ten 8','AND','Tens','Middle')
 gate('Unit 8','XOR','Sum 8','Neg 8','Ten 8')
 group('Prepare the right digit','Ready keeps the display blank until both digits have been entered. The remaining AND gates share signals across all seven bars.')
 const terms=[gate('Ready','OR',...weights.map(w=>bit('B',w)))]
 for(let mask=1;mask<=9;mask++){
  const factors=weights.filter(w=>mask&w)
  const sources=factors.length===1?['Ready',mask===1?'Sum 1':'Unit '+mask]:factors.map(w=>terms[w])
  terms.push(gate('Mix '+mask,'AND',...sources))
 }
 group('Connect the right digit','Ra through Rg each drive one segment. Use Gate map to see the segment positions. Stop here for active-high inputs.')
 // Boolean Möbius transform of each segment truth table. Terms 10–15
 // are unnecessary because no valid decimal digit contains those masks.
 for(const ch of 'abcdefg'){
  const coeff=symbols.map(s=>Number(s.includes(ch)))
  for(const w of weights)for(let i=0;i<10;i++)if(i&w)coeff[i]^=coeff[i-w]
  gate('R'+ch,'XOR',...terms.filter((_,i)=>coeff[i]))
 }
 group('Optional dark drivers','Only for color-memory Display Blocks. Turn Additive off. Paint the signal gate bright and its dark partner black. Bind both to the same segment. Keep unused segments black.')
 for(const out of ['Tens','Sign',...ports.slice(7)])gate(out+' dark','NOR',out)
 group('Test and reset','Press Reset with all levers off. Try 9 + 9 for 18, 3 − 8 for −5 and 4 − 4 for 0. Reset between examples.')
 const nodes=keys.map((name,id)=>({id,name,kind:id===11?'Button':'Lever',from:[],x:(id%3-1)*2.85,z:(Math.floor(id/3)-1.5)*2.45,col:id%3,row:Math.floor(id/3)}))
 nodes.push({id:12,name:'Display',kind:'Display',from:[],x:7.15,z:0})
 for(const n of nodes)n.x-=2.75
 return {buffered,nodes,groups,gates,byName,title:calculatorTitle,info:usage,mode:'lever',rule:calculatorTitle}
}
// Hold each input long enough to reach a stable state, then release it.
export function simulate(plan,sequence){
 const values=new Map(keys.map(k=>[k,false]))
 function settle(){
  for(let i=0;i<32;i++){
   let changed=false
   for(const g of plan.gates){
    const high=g.op==='XOR'?g.from.filter(k=>values.get(k)).length%2===1:g.op==='AND'?g.from.every(k=>values.get(k)):g.from.some(k=>values.get(k))
    const result=high!==g.inv
    if(values.get(g.name)!==result){values.set(g.name,result);changed=true}
   }
   if(!changed)return
  }
  throw Error('Memory loop did not settle.')
 }
 for(const key of ['Reset',...sequence]){
  values.set(key,true);settle()
  values.set(key,false);settle()
 }
 for(const p of ports.slice(0,7)){
  const driver=driverFor(p)
  values.set(p,driver?values.get(driver):false)
  values.set(p+' dark',driver?values.get(driver+' dark'):true)
 }
 return values
}
export function readDisplay(values){
 const mask=side=>Array.from('abcdefg').filter(l=>values.get(side+l)).join('')
 const left=mask('L'),right=mask('R')
 return !right?'':(left==='g'?'−':left==='bc'?'1':'')+symbols.indexOf(right)
}
export function driverFor(p){
 return p[0]==='R'?p:p==='Lg'?'Sign':['Lb','Lc'].includes(p)?'Tens':null
}
export const typeOf=g=>g.inv?'NOR':g.op
export function wiringText(plan,includeDark=true){
 const ref=k=>plan.byName.has(k)?plan.byName.get(k).cell+' '+k:'Control '+k
 return [plan.title,usage,'Count rows from the top and columns from the left. A1 is top left. Place gates before binding. Test the Second loop first.',
 (plan.gates.length-9)+(includeDark?' gates plus 9 dark drivers. ':' gates for active-high outputs. ')+'NOR = OR with NOT on. All other gates use NOT off.',
 ...plan.groups.filter(g=>includeDark||!g.title.startsWith('Optional')).map((g,i)=>[i+1+'. '+g.title,g.body,...g.gates.map(n=>ref(n.name)+'  ['+typeOf(n)+']  ←  '+n.from.map(ref).join(', '))].join('\n')),
 ...ports.map((p,i)=>{
  const driver=driverFor(p)
  return p+' '+(i<7?'left':'right')+' '+positions[i%7]+' ← '+(driver?ref(driver)+(includeDark?' (dark driver '+ref(driver+' dark')+')':''):'leave black')
 })].join('\n\n')
}
