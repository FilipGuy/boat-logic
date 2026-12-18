// All references are zero-based, with inputs first and then each gate or delay.
const sensor=name=>[name,'Sensor Block']
const remote=(name,key)=>[name,'Remote Controller',key]
const drive=(name,key)=>[name,'Car Seat',key]
const pilot=(name,key)=>[name,'Pilot Seat',key]
const delay=(id,s)=>['DELAY',id,s]
const make=(title,info,switches,gates,...bulbs)=>({title,info,switches,gates,bulbs})
export const extras={
 'Garage and flight':[
 make('Parking assist','Hold W to drive. A front obstacle stops the wheel and lights the warning.',[drive('Forward','W'),sensor('Obstacle')],[['NOT',1],['AND',0,2]],['Drive',3,'Wheel'],['Stop',1]),
 make('Landing legs','Hold G to extend both legs or trigger the ground sensor.',[pilot('Gear','G'),sensor('Ground')],[['OR',0,1]],['Port',2,'Piston'],['Starboard',2,'Piston']),
 make('Runway launch','Hold Space for two seconds to engage boost. Release to cut it.',[pilot('Launch','Space')],[delay(0,2),['AND',0,1]],['Boost',2,'Thruster']),
 make('Pit lane limiter','Hold W for cruise. Boost only works outside the pit lane.',[drive('Go','W'),sensor('Pit')],[['NOT',1],['AND',0,2]],['Cruise',0,'Wheel'],['Boost',3,'Thruster']),
 make('Reverse beeper light','Hold S to reverse. Light the danger lamp if the rear sensor trips.',[drive('Reverse','S'),sensor('Rear')],[['AND',0,1]],['Reverse wheel',0,'Wheel'],['Danger',2]),
 make('Wing fold','Fold only while parked with the ground sensor on.',[pilot('Fold','F'),sensor('Ground'),'Parked'],[['AND',0,1,2]],['Wing',3,'Piston']),
 make('Docking jets','Hold A or D to fire the opposite jet. Holding both cancels steering.',[pilot('Left','A'),pilot('Right','D')],[['XOR',0,1],['AND',0,2],['AND',1,2]],['Right jet',3,'Thruster'],['Left jet',4,'Thruster']),
 make('Twin propeller start','Start the left motor now and the right motor one second later.',[['Ignition','Lever']],[delay(0,1)],['Left',0,'Boat Motor'],['Right',1,'Boat Motor']),
 make('Retractable bumper','Extend the bumper on impact or hold B to test it.',[sensor('Front'),drive('Manual','B')],[['OR',0,1]],['Bumper',2,'Piston'])
 ],
 'Cargo and robotics':[
 make('Scrap crane','Hold Q to grab cargo only when it is in range.',[remote('Grab','Q'),sensor('Cargo')],[['AND',0,1]],['Clamp',2,'Magnet']),
 make('Conveyor jam stop','Run the roller until the exit is blocked. Hold J to override.', ['Run',sensor('Blocked'),remote('Jog','J')],[['NOT',1],['AND',0,3],['OR',2,4]],['Roller',5,'Wheel']),
 make('Auto loading ramp','Extend the ramp when docked and unlocked.',[sensor('Dock'),'Locked'],[['NOT',1],['AND',0,2]],['Ramp',3,'Piston']),
 make('Magnetic handoff','Select the receiving magnet while cargo is present.',[sensor('Load'),'Transfer'],[['NOT',1],['AND',0,2],['AND',0,1]],['Pickup',3,'Magnet'],['Receiver',4,'Magnet']),
 make('Delayed ejector','After detection, send a delayed signal to the pusher.',[sensor('Package')],[delay(0,1.5)],['Pusher',1,'Piston']),
 make('Double clamp','Require both guides to detect the part before clamping.',[sensor('Left'),sensor('Right')],[['AND',0,1]],['Grip',2,'Magnet'],['Ready',2]),
 make('Remote garage','Open with E or an arrival sensor unless locked.',[remote('Open','E'),sensor('Arrival'),'Lock'],[['OR',0,1],['NOT',2],['AND',3,4]],['Garage',5,'Door']),
 make('Press guard','Hold Q and E together with the beam clear.',[remote('Left','Q'),remote('Right','E'),sensor('Blocked')],[['NOT',2],['AND',0,1,3]],['Press',4,'Piston'])
 ],
 'Arcade and signals':[
 make('Photo finish flash','The first beam lights the flash immediately and sends a delayed replay signal.',[sensor('Finish')],[delay(0,1)],['Flash',0],['Replay',1]),
 make('Dock status pixel','Use two pixels. Paint the occupied signal red and the free signal green.',[sensor('Boat'),'Enabled'],[['AND',0,1],['NOT',2]],['Occupied',2,'Display Block'],['Free',3,'Display Block']),
 make('Secret wall','Open the wall with the hidden sensor and the remote key R.',[sensor('Hidden pad'),remote('Reveal','R')],[['AND',0,1]],['Wall',2,'Piston']),
 make('Reaction duel','Hold Z or M while the round is active. Both keys together light the tie lamp.',[remote('Blue','Z'),remote('Gold','M'),'Round'],[['XOR',0,1],['AND',0,2,3],['AND',1,2,3],['AND',0,1,2]],['Blue wins',4],['Gold wins',5],['Tie',6]),
 make('Beacon chase','Flip the lever to send a signal along three lamps at half-second intervals.',[['Start','Lever']],[delay(0,.5),delay(1,.5)],['First',0],['Second',1],['Third',2]),
 make('Trapdoor puzzle','Exactly one of the two plates opens the trapdoor.',[sensor('Plate A'),sensor('Plate B')],[['XOR',0,1]],['Trapdoor',2,'Door']),
 make('Prize machine','Press the button to light the lamp and send a delayed release pulse.',[['Play','Button']],[delay(0,1)],['Prize',1,'Piston'],['Playing',0]),
 make('Four corner alarm','Detect any corner and show which side triggered.',[sensor('Front left'),sensor('Front right'),sensor('Rear left'),sensor('Rear right')],[['OR',0,2],['OR',1,3],['OR',4,5]],['Left',4,'Display Block'],['Right',5,'Display Block'],['Alarm',6])
 ]
}
export function hardwareRule(prompt){
 const q=prompt.toLowerCase()
 const kinds=['Display Block','Wheel','Magnet','Piston','Door','Boat Motor','Thruster','Light Bulb']
 const outputs=kinds.filter(k=>new RegExp('\\b'+k.toLowerCase().replace('display block','display(?: block)?').replace('light bulb','(?:light|bulb)')+'s?\\b').test(q))
 if(!outputs.length||!/\b(sensor|remote|keyboard|seat|delay|seconds?|pistons?|magnets?|wheels?|thrusters?|display block|boat motor)\b/.test(q))return
 if(/\b(?:clock|blink|random|counter|memory|flip.flop|repeat)\b/.test(q))throw Error('Use a one-way delay or a sensor instead of a repeating circuit.')
 const inputs=[],gates=[]
 const key=q.match(/\b(?:key|hold|press|with|on|using)\s+([a-z0-9]|space)\b|\b([a-z0-9]|space) key\b/)
 const code=(key?.[1]||key?.[2]||'W').toUpperCase().replace('SPACE','Space')
 if(/seat/.test(q))inputs.push((/pilot/.test(q)?pilot:drive)('Drive',code))
 if(/remote|keyboard/.test(q)||key&&!/seat/.test(q))inputs.push(remote('Command',inputs.length?'E':code))
 if(/sensor/.test(q))inputs.push(sensor('Detect'))
 if(!inputs.length||/\bswitch\b/.test(q))inputs.push('Power')
 if(inputs.length>1)gates.push([/\bor\b/.test(q)?'OR':'AND',...inputs.map((_,i)=>i)])
 if(/delay|seconds?/.test(q))gates.push(delay(inputs.length+gates.length-1,Number(q.match(/(\d+(?:\.\d+)?)\s*[- ]?s(?:ec(?:ond)?s?)?\b/)?.[1]||1)))
 return make('Custom mechanism','Test '+inputs.map(i=>typeof i==='string'?i:i[0]).join(gates[0]?.[0]==='OR'?' or ':' and ')+'. Check the preview before building.',inputs,gates,...outputs.map(k=>[k,inputs.length+gates.length-1,k]))
}
