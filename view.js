import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const V=T.Vector3
export function viewport(host,onSelect){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 const canvas=renderer.domElement
 host.append(canvas)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,500)
 const controls=new OrbitControls(camera,canvas)
 controls.maxPolarAngle=1.28;controls.minPolarAngle=.02;controls.screenSpacePanning=true
 controls.minZoom=.42;controls.maxZoom=16
 const light=new T.DirectionalLight(0xfffcf4,2.1)
 light.position.set(-8,18,6);light.castShadow=true
 light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-14,right:14,top:14,bottom:-14})
 light.shadow.normalBias=.018;light.shadow.bias=-.00015;light.shadow.radius=4
 scene.add(light,new T.HemisphereLight(0xf8fbff,0xd4ddf0,1.84))
 const fill=new T.DirectionalLight(0xe4eeff,1.1);fill.position.set(6,5,-8);scene.add(fill)
 const floor=new T.Mesh(new T.PlaneGeometry(300,300),new T.ShadowMaterial({opacity:.115}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const group=new T.Group();scene.add(group)
 let plan,labels=[],size=1,show=true,first
 const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.48,...options})
 function mesh(parent,g,m,x,y,z){
  const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);obj.castShadow=true;obj.receiveShadow=true;return obj
 }
 function box(p,w,h,d,x,y,z,color,r=.035){
  return mesh(p,new RoundedBoxGeometry(w,h,d,1,r),mat(color),x,y,z)
 }
 function cylinder(p,rt,rb,h,y,color){
  return mesh(p,new T.CylinderGeometry(rt,rb,h,24),mat(color),0,y,0)
 }
 function texture(draw){
  const c=document.createElement('canvas');c.width=c.height=256
  draw(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
 }
 const shade=texture(ctx=>{
  const g=ctx.createRadialGradient(128,128,0,128,128,128)
  g.addColorStop(0,'#0009');g.addColorStop(.52,'#17243640');g.addColorStop(1,'#13233600')
  ctx.fillStyle=g;ctx.fillRect(0,0,256,256)
 })
 function flat(p,w,y,map,opacity=1){
  const plane=mesh(p,new T.PlaneGeometry(w,w),new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}),0,y,0)
  plane.rotation.x=-Math.PI/2;plane.castShadow=false;plane.receiveShadow=false
 }
 function symbol(n){
  return texture(ctx=>{
   ctx.lineWidth=9;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#07111a'
   const draw=d=>ctx.stroke(new Path2D(d))
   if(n.op==='AND') draw('M68 57H126A71 71 0 0 1 126 199H68Z')
   else draw('M54 57Q147 50 202 128Q147 206 54 199Q102 128 54 57Z')
   if(n.op==='XOR')draw('M33 57Q81 128 33 199')
   const x=n.op==='XOR'?48:69
   draw('M5 91H'+x+' M5 165H'+x+' M'+(n.inv?227:201)+' 128H251')
   if(n.inv)draw('M227 128A13 13 0 1 1 201 128A13 13 0 1 1 227 128')
  })
 }
 const batches=new Map(),pickers=[],leds=[]
 const hitBox=new T.BoxGeometry(),hitMat=new T.MeshBasicMaterial()
 function instanced(key,geometry,material,x,y,z,id){
  let pair=batches.get(key)
  if(!pair){
   const g=geometry(),m=material(),dim=m.clone()
   dim.transparent=true;dim.opacity=m.opacity*.25;dim.depthWrite=false
   pair=[m,dim].map(mat=>{
    const mesh=new T.InstancedMesh(g,mat,plan.nodes.length*(key==='pin'?6:1))
    mesh.count=0;mesh.frustumCulled=false;group.add(mesh)
    return mesh
   })
   pair.items=[];batches.set(key,pair)
  }
  pair.items.push([id,new T.Matrix4().makeTranslation(x,y,z)])
 }
 function highlight(ids){
  for(const pair of batches.values()){
   for(const mesh of pair)mesh.count=0
   for(const [id,matrix] of pair.items){
    const mesh=pair[ids&&!ids.has(id)?1:0]
    mesh.setMatrixAt(mesh.count++,matrix)
   }
   for(const mesh of pair)mesh.instanceMatrix.needsUpdate=true
  }
 }
 function batchGate(n,on){
  const put=(key,g,m,x,y,z)=>instanced(key,g,m,n.x+x,y,n.z+z,n.id)
  put('base',()=>new T.BoxGeometry(1.72,.75,1.72),()=>mat(0x162334),0,.46,0)
  for(let i=-1;i<=1;i++)for(const side of [-1,1])
   put('pin',()=>new T.BoxGeometry(.44,.83,.265),()=>mat(0x9ea8b4),i*.57,.42,side*.858)
  put('lid'+on,()=>new T.BoxGeometry(1.99,.55,1.99),()=>mat(on?0x24ee39:0x385c7b),0,1.105,0)
  put(n.op+n.inv,()=>new T.PlaneGeometry(1.66,1.66).rotateX(-Math.PI/2),()=>new T.MeshBasicMaterial({map:symbol(n),transparent:true,depthWrite:false}),0,1.39,0)
 }
 function lightLED(led,lit){
  led.material.color.setHex(lit?0x42f397:0x263132)
  led.material.emissive.setHex(lit?0x24b74e:0)
 }
 function part(n,on,focus){
  const p=new T.Group();p.position.set(n.x,0,n.z);p.userData.id=n.id;group.add(p)
  const pick=new T.Mesh(hitBox,hitMat)
  pick.position.set(n.x,.65,n.z);pick.scale.set(...(n.kind==='Display'?[4.36,1,3.8]:n.kind==='Segment'?[2,1,2]:[2,1.45,2]))
  pick.userData.id=n.id;pick.updateMatrixWorld();pickers.push(pick)
  if(!plan.board||n.kind!=='Gate')flat(p,3.35,.006,shade,.84)
  const dark=0x202832,steel=0x9ea8b4
  if(n.kind==='Display'){
   box(p,4.36,.53,3.8,0,.29,0,dark,.14)
   box(p,4.12,.08,3.56,0,.58,0,0x151920,.1)
   const segments=[[0,-1.34],[.7,-.67],[.7,.67],[0,1.34],[-.7,.67],[-.7,-.67],[0,0]]
   for(let digit=0;digit<2;digit++)segments.forEach(([x,z],i)=>{
    const horizontal=i===0||i===3||i===6
    const lit=on[digit*7+i]
    const led=box(p,horizontal?1.18:.21,.055,horizontal?.21:1.12,x+digit*1.95-.975,.645,z,lit?0x42f397:0x263132,.045)
    lightLED(led,lit);leds.push(led)
   })
  }else if(n.kind==='Lever'||n.kind==='Button'){
   box(p,1.84,.32,1.56,0,.2,0,dark,.085)
   box(p,1.73,.075,1.44,0,.385,0,steel,.045)
   if(n.kind==='Button'){
    cylinder(p,.62,.65,.13,.48,dark)
    cylinder(p,.5,.5,.26,.655,0xf04a3f)
   }else{
    box(p,.65,.12,1.24,0,.47,0,0x1b2533,.08)
    const handle=new T.Group();p.add(handle);handle.position.y=.53;handle.rotation.x=on?-.58:.58
    box(handle,.19,.88,.18,0,.38,0,0x627283)
    box(handle,1.09,.4,.43,0,.86,0,on?0x4adb77:n.id>=9?0x3779ee:0x345577,.095)
   }
  }else if(n.kind==='Gate'&&plan.board){
   batchGate(n,on)
  }else if(n.kind==='Gate'){
   box(p,1.72,.75,1.72,0,.46,0,0x162334)
   for(let i=-1;i<=1;i++)for(const side of [-1,1]){
    mesh(p,new T.BoxGeometry(.44,.83,.265),mat(steel),i*.57,.42,side*.858)
   }
   box(p,1.99,.55,1.99,0,1.105,0,on?0x24ee39:0x385c7b,.035)
   flat(p,1.66,1.385,symbol(n))
  }else if(n.kind==='Segment'&&!n.bulb||n.kind==='Display Block'){
   const bar=n.kind==='Segment',wide=!bar||n.horizontal,tall=!bar||!n.horizontal
   box(p,wide?2:.76,.48,tall?2:.76,0,.26,0,dark,.09)
   box(p,wide?1.84:.6,.12,tall?1.84:.6,0,.55,0,on?0x36eb94:n.unused?0x475465:0x8db6ce,.06)
  }else if(n.kind==='Wheel'||n.kind==='Boat Motor'||n.kind==='Thruster'){
   const axle=new T.Group();p.add(axle);axle.position.y=.9;axle.rotation.z=Math.PI/2
   cylinder(axle,.9,.9,.8,0,dark);cylinder(axle,.57,.57,.88,0,steel)
   cylinder(axle,.31,.31,.95,0,on?0x29ee90:0xf5aa31)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    box(axle,.18,.81,.19,.88*Math.sin(a),0,.88*Math.cos(a),0x38414b).rotation.y=a
   }
  }else if(n.kind==='Piston'||n.kind==='Door'){
   box(p,1.4,.74,1.2,0,.42,-.43,0xe89d29)
   box(p,.49,.5,on?1.6:.66,0,.44,on?.89:.32,steel)
   box(p,1.6,.89,.23,0,.46,on?1.65:.65,dark)
  }else if(n.kind==='Magnet'){
   box(p,1.7,.65,.52,0,.38,-.6,dark)
   for(const side of [-1,1]){
    box(p,.52,.65,1.3,side*.59,.38,.2,side>0?0x3675eb:0xe54740)
    box(p,.52,.65,.32,side*.59,.38,.89,on?0x43f894:steel)
   }
  }else if(n.kind.endsWith('Seat')){
   box(p,1.65,.42,1.6,0,.28,0,dark)
   box(p,1.55,.24,1.4,0,.58,.05,on?0x41c988:0x4978be)
   box(p,1.65,1.42,.34,0,1,-.73,dark)
   box(p,1.19,.4,.4,0,1.81,-.73,steel)
  }else if(['Remote Controller','Sensor Block','Delay Block'].includes(n.kind)){
   box(p,1.76,.68,1.65,0,.4,0,dark)
   const tint=on?0x3cee89:0x429cf0
   if(n.kind==='Sensor Block'){
    for(const x of [-.4,.4])cylinder(p,.32,.38,.22,.85,tint).position.x=x
   }else if(n.kind==='Delay Block'){
    cylinder(p,.68,.68,.13,.78,0xf6f7fa)
    box(p,.09,.08,.56,0,.89,-.24,dark)
    box(p,.44,.08,.1,.2,.9,0,tint)
   }else{
    for(const x of [-.4,.4])for(const z of [-.36,.36]){
     const pad=cylinder(p,.26,.29,.2,.81,x>0?tint:steel);pad.position.set(x,.81,z)
    }
   }
  }else if(n.kind==='Switch'){
   box(p,1.68,.39,1.64,0,.22,0,dark,.09)
   box(p,1.61,.12,1.58,0,.452,0,0xb7c0cc,.06)
   for(const i of [-1,1])for(const j of [-1,1]){
    const bolt=cylinder(p,.075,.075,.034,.523,0x596370);bolt.position.x=.613*i;bolt.position.z=.596*j
    box(p,.093,.012,.02,.613*i,.545,.596*j,dark,.003)
   }
   box(p,1.34,.12,.87,0,.54,0,0x10151c,.12)
   const rocker=new T.Group();p.add(rocker);rocker.position.y=.69;rocker.rotation.z=on?-.32:.32
   box(rocker,1.12,.43,.715,0,0,0,on?0x54dc62:0xef4944,.09)
   box(rocker,.19,.015,.045,.268,.217,0,0xffffff,.005)
   const ring=mesh(rocker,new T.TorusGeometry(.098,.021,10,32),mat(0xffffff),-.268,.222,0);ring.rotation.x=Math.PI/2
  }else{
   box(p,1.48,.29,1.48,0,.17,0,dark,.095)
   box(p,1.42,.09,1.42,0,.346,0,steel,.045)
   cylinder(p,.47,.585,.21,.492,dark)
   for(let i=0;i<3;i++)cylinder(p,.403,.42,.099,.616+i*.104,i===1?0x677381:steel)
   const bulb=mesh(p,new T.SphereGeometry(.62,24,16),mat(on?0xffd24b:0xc9d5e0,{emissive:on?0xffaa09:0x182230,emissiveIntensity:on?.68:.15,roughness:.19}),0,1.335,0)
   bulb.scale.y=1.06
  }
  if(plan.intro)return
  const b=document.createElement('button');b.textContent=(n.kind==='Switch'?'Switch ':'')+(n.kind==='Display'?'Segment outputs':n.name)
  if(plan.board)b.textContent=n.cell||n.name
  if(n.kind==='Gate'){
   const mode=n.op+(n.inv?' +NOT':'')
   b.textContent=plan.board?n.cell+' '+mode:n.name.startsWith(n.op)&&!n.inv?n.name:n.name+' · '+mode
  }
  if(n.key)b.textContent='['+n.key+'] '+n.name
  if(n.seconds)b.textContent=n.seconds+'s delay'
  if(n.kind==='Segment')b.textContent=n.name
  b.className='label'+(focus?' chosen':'');b.onclick=()=>onSelect(n.id)
  b.title=n.kind==='Switch'?'Toggle switch '+n.name:['Lever','Button'].includes(n.kind)?'Press '+n.name:'Inspect '+n.name
  if(plan.board){b.dataset.part=n.id;b.title=(n.cell||'')+' '+n.name;b.setAttribute('aria-label',b.textContent+' '+n.name)}
  host.append(b);labels.push({b,p,n})
 }
 function wire(a,b,on,index,highlight){
  const start=new V(a.x+.65,.32,a.z),end=new V(b.x-.65,.32,b.z+(index-(b.from.length-1)/2)*.46)
  const d=end.x-start.x,h=.34+index*.17
  const curve=new T.CubicBezierCurve3(start,start.clone().add(new V(d*.54,h,0)),end.clone().add(new V(-d*.54,h,0)),end)
  const line=mesh(group,new T.TubeGeometry(curve,20,highlight?.083:.057,10,false),mat(highlight?0x2782ff:on?0x25c84a:0x363f4b),0,0,0)
  line.userData.wire=true
 }
 const overlay=new T.Group()
 scene.add(overlay)
 function release(root){
  root.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();if(o.material?.map&&o.material.map!==shade)o.material.map.dispose();o.material?.dispose()})
  root.clear()
 }
 function trace(id){
  release(overlay)
  const target=plan.nodes[id],visible=new Set()
  const pos=n=>new V(n.x,1.43,n.z)
  for(const {b,n,p} of labels){
   const src=target.from.includes(n.id),dst=n.from.includes(id)
   const role=n===target?'selected':src&&dst?'both':src?'src':dst?'dst':''
   if(n.kind==='Segment')b.textContent=role?(n.cell?n.cell+' → '+n.name:n.name+' · unused'):n.name
   b.className='label '+role+(n.kind==='Gate'?' gate':'')
   b.style.opacity=role?'1':'0.25'
   p.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material
    o.userData.original??={opacity:m.opacity,transparent:m.transparent,shadow:o.castShadow}
    const base=o.userData.original
    const transparent=base.transparent||!role
    if(m.transparent!==transparent){
     m.transparent=transparent
     m.needsUpdate=true
    }
    m.opacity=base.opacity*(role?1:.25)
    o.castShadow=base.shadow&&!!role
   })
   if(!role)continue
   visible.add(n.id)
   const color={selected:0x15181c,src:0x1674ff,dst:0x009964,both:0x913de3}[role]
   const width=n.kind==='Display'?4.8:2.55
   const halo=mesh(overlay,new RoundedBoxGeometry(width,.12,width,2,.08),new T.MeshBasicMaterial({color}),n.x,.085,n.z)
   halo.castShadow=false
   if(n===target)continue
   const a=pos(src?n:target),c=pos(src?target:n)
   const dir=c.clone().sub(a).normalize()
   const h=Math.min(5,.6+a.distanceTo(c)*.16)
   a.addScaledVector(dir,.88);c.addScaledVector(dir,-.88)
   if((src?n:target).kind!=='Gate')a.y=.95
   if((src?target:n).kind!=='Gate')c.y=.95
   const path=new T.QuadraticBezierCurve3(a,a.clone().lerp(c,.5).add(new V(0,h,0)),c)
   const material=new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true})
   const tube=mesh(overlay,new T.TubeGeometry(path,20,.065,8,false),material,0,0,0)
   tube.renderOrder=10;tube.castShadow=false
   for(const t of src&&dst?[.28,.72]:[.67]){
    const pt=path.getPoint(t)
    const head=mesh(overlay,new T.ConeGeometry(.26,.64,14),material,pt.x,pt.y,pt.z)
    head.quaternion.setFromUnitVectors(new V(0,1,0),path.getTangent(t).multiplyScalar(t<.5?-1:1))
    head.renderOrder=11;head.castShadow=false
   }
  }
  highlight(visible)
  const screen=pos(target).project(camera)
  if(Math.abs(screen.x)>.93||Math.abs(screen.y)>.9){
   const center=new V(target.x,.52,target.z)
   camera.position.add(center.clone().sub(controls.target));controls.target.copy(center);controls.update()
  }
  render()
 }
 function update(data,states,ids=[],links=[]){
  const fresh=plan!==data;plan=data
  if(!fresh&&plan.mode==='lever'&&leds.length){
   leds.forEach((led,i)=>lightLED(led,states[12][i]))
   render();return
  }
  renderer.shadowMap.enabled=!plan.board
  batches.clear();pickers.length=0;leds.length=0
  labels.forEach(l=>l.b.remove());labels=[]
  release(group);release(overlay)
  for(const n of plan.nodes){
   part(n,states[n.id],ids.includes(n.id))
   if(!plan.board)n.from.forEach((id,i)=>wire(plan.nodes[id],n,states[id],i,links.some(([a,b])=>a===id&&b===n.id)))
  }
  highlight()
  if(fresh)home()
  else render()
 }
 function home(top=false){
  controls.target.set(0,.52,0);camera.position.set(...(top?[0,50,.01]:plan?.board?[-9,43,33]:[-16,34,40]));camera.zoom=1
  controls.update();resize()
 }
 function resize(){
  if(!plan)return
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  renderer.setSize(w,h)
  const aspect=w/h
  const x=Math.max(...plan.nodes.map(n=>n.x))*2,z=Math.max(...plan.nodes.map(n=>n.z))*2
  const top=controls.getPolarAngle()<.1
  size=Math.max((x*(top?1:.93)+z*(top?0:.372)+3.7)/aspect,(top?z:(z*.93+x*.372)*.625)+4.9)
  if(plan.board){
   const dx=Math.max(...plan.nodes.map(n=>Math.abs(n.x)))*2,dz=Math.max(...plan.nodes.map(n=>Math.abs(n.z)))*2
   size=Math.max((dx*(top?1:.97)+dz*(top?0:.25)+5.6)/aspect, (top?dz:(dz*.97+dx*.25)*.79)+5.8)
  }
  if(plan.intro)size=Math.max(9.4/aspect,4.35)
  if(plan.mode==='lever')size=Math.max((top?15:18)/aspect,top?11.65:12)
  camera.left=-size*aspect/2;camera.right=-camera.left;camera.top=size/2;camera.bottom=-size/2
  camera.updateProjectionMatrix();render()
 }
 function render(){
  if(!plan)return
  renderer.render(scene,camera)
  const w=host.clientWidth,h=host.clientHeight,used=[]
  if(plan.board)host.classList.toggle('compact',h*camera.zoom/size<14)
  const projections=labels.map(({p})=>p.position.clone().project(camera)).map(v=>[w*(1+v.x)/2,h*(1-v.y)/2])
  for(const {b,n} of labels){
   const unit=h*camera.zoom/size
   const above=n.z<0&&plan.nodes.length<=8&&camera.position.z>0
   const height=n.kind==='Light Bulb'?1.91:n.kind==='Gate'?1.04:1.07
   const slope=Math.cos(controls.getPolarAngle())
   const lift=height*Math.sin(controls.getPolarAngle())+(n.kind==='Light Bulb'?.58:1.21)*slope
   const [cx,cy]=projections[n.id]
   let x=cx,y=cy+(above?-lift*unit-33:1.24*slope*unit+7)
   if(plan.board){
    b.hidden=!show||(plan.wide&&(cx<0||cx>w||cy<0||cy>h||unit<9&&b.style.opacity==='0.25'))
    if(b.hidden)continue
    if(n.kind==='Gate'){
     const fit=plan.wide&&unit<9?1:Math.min(1,unit*3.65/(n.inv?70:43))
     b.style.setProperty('--fit',String(fit))
    }
    b.style.transform='translate3d('+Math.round(cx)+'px,'+Math.round(cy+unit*(n.kind==='Display'?1.9:.87)*slope)+'px,0) translateX(-50%) scaleX(var(--fit,1))'
    continue
   }
   if(plan.mode==='lever'){
    y=cy+(n.kind==='Display'?2.15:.72)*slope*unit+4
   }else if(labels.length>8){
    const half=n.kind==='Switch'?50:31
    const positions=[[cx,y],[cx,cy-lift*unit-32],[cx-unit*1.25-half,cy-unit*.5-12],[cx+unit*1.25+half,cy-unit*.5-12]]
    if(n.kind==='Switch')positions.unshift(positions[2])
    if(n.kind==='Light Bulb')positions.unshift(positions[3])
    const pos=positions.find(([a,c])=>a>half&&a<w-half&&c>=0&&c<h-26&&
     !used.some(([u,v])=>Math.abs(u-a)<half+42&&Math.abs(v-c)<28)&&
     !projections.some(([u,v])=>Math.abs(u-a)<unit*1.12+half&&c<v+unit*slope&&c+25>v-unit*1.56))
    if(pos)[x,y]=pos
    else if(!b.classList.contains('chosen')){b.hidden=true;continue}
   }
   b.style.left=x+'px';b.style.top=y+'px'
   const conflict=used.some(([a,c])=>Math.abs(a-x)<85&&Math.abs(c-y)<26)
   b.hidden=!show||y<0||y>h-21||(plan.mode!=='lever'&&conflict&&!b.classList.contains('chosen'))
   if(!b.hidden)used.push([x,y])
  }
 }
 let frame
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()})}
 controls.addEventListener('change',schedule)
 const observer=new ResizeObserver(resize);observer.observe(host)
 function hit(e){
  const r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera)
  return ray.intersectObjects(pickers,false)[0]?.object.userData.id
 }
 canvas.onpointerdown=e=>first=[e.clientX,e.clientY]
 canvas.onpointermove=e=>canvas.style.cursor=e.buttons?'grabbing':hit(e)!=null?'pointer':'grab'
 canvas.onpointerup=e=>{
  if(!first||Math.hypot(first[0]-e.clientX,first[1]-e.clientY)>5)return
  const id=hit(e);if(id!=null)onSelect(id)
 }
 return {update,home,trace,dispose(){cancelAnimationFrame(frame);hitBox.dispose();hitMat.dispose();observer.disconnect();controls.dispose();release(group);release(overlay);shade.dispose();floor.geometry.dispose();floor.material.dispose();light.shadow.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove()},zoom(f){camera.zoom=T.MathUtils.clamp(camera.zoom*f,.42,16);camera.updateProjectionMatrix();render()},labels(){show=!show;render();return show},
 frame(ids){
  const pts=ids.map(i=>plan.nodes[i]),port=pts[0]
  const x1=Math.min(...pts.map(n=>n.x),23),x2=41
  const target=new V((x1+x2)/2,.52,0)
  camera.position.copy(target).add(new V(-.01,50,9))
  controls.target.copy(target)
  camera.zoom=size/Math.max(18,...pts.map(n=>Math.abs(n.z)*2+6),(x2-x1+3)*host.clientHeight/host.clientWidth)
  controls.update()
 },
 focus(id){const n=plan.nodes[id],target=new V(n.x,.5,n.z);camera.position.add(target.clone().sub(controls.target));controls.target.copy(target);camera.zoom=Math.min(16,Math.max(1,size/(plan.wide?22:8)));controls.update();resize()}}
}
