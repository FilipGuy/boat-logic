import {ports,keys,driverFor} from './calculator.js'
export function binderFile(title,nodes){
 const parts=nodes.map(n=>({
  id:n.cell,x:+(n.x/4).toFixed(3),y:+(n.z/4).toFixed(3),kind:n.kind,
  name:n.name,op:n.op||undefined,not:n.inv||undefined,seconds:n.seconds,key:n.key,
  role:n.kind==='Gate'||n.kind==='Delay Block'?'gate':n.from.length||n.output?'output':'input'
 }))
 const links=nodes.flatMap((n,j)=>n.from.map(i=>[parts[i].id,parts[j].id]))
 // Close the oscillator only after the rest of the board is wired.
 const feedback=parts.find(p=>p.kind==='Delay Block'&&p.name==='Return')
 if(feedback)links.sort(([a],[b])=>Number(a===feedback.id)-Number(b===feedback.id))
 return {format:'boat-logic/1',title,parts,links}
}
export function splitBinderFile(file){
 const gates=file.parts.filter(p=>p.role==='gate')
 const middle=Math.ceil(gates.length/2)
 const first=new Set(gates.slice(0,middle).map(p=>p.id))
 const half=id=>first.has(id)?1:2
 const sections=[1,2].map(number=>{
  const ids=new Set(file.parts.filter(p=>p.role!=='gate'||half(p.id)===number).map(p=>p.id))
  const links=file.links.filter(([a,b])=>ids.has(a)&&ids.has(b))
  return {...file,title:file.title+' · layout '+number,parts:file.parts.filter(p=>ids.has(p.id)),links}
 })
 const bridge=file.links.filter(([a,b])=>file.parts.find(p=>p.id===a)?.role==='gate'&&
  file.parts.find(p=>p.id===b)?.role==='gate'&&half(a)!==half(b))
 return [...sections,{...file,title:file.title+' · between layouts',links:bridge}]
}
export function leverFile(plan,dark){
 const gates=dark?plan.gates:plan.gates.slice(0,-9)
 const ids=new Map([...gates,...keys.map(name=>({name}))].map((n,i)=>[n.name,i]))
 const nodes=gates.map(n=>({...n,x:n.index%10*4-15,z:Math.floor(n.index/10)*4-(Math.ceil(gates.length/10)-1)*2,from:n.from.map(x=>ids.get(x))}))
 keys.forEach((name,i)=>nodes.push({cell:name,name,kind:i===11?'Button':'Lever',from:[],x:-26.5+i%3*3.5,z:(Math.floor(i/3)-1.5)*3.5}))
 ports.forEach((name,i)=>{
  const driver=driverFor(name)
  const [x,z]=[[0,-6],[3,-3],[3,3],[0,6],[-3,3],[-3,-3],[0,0]][i%7]
  nodes.push({cell:name,name,kind:dark?'Display Block':'Light Bulb',output:true,x:27+x+10*Math.floor(i/7),z,from:driver?[ids.get(driver),...(dark?[ids.get(driver+' dark')]:[])]:[]})
 })
 return binderFile(plan.title,nodes)
}
