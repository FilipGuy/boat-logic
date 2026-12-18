const instructions = `Design Build a Boat for Treasure switch circuits. Reply with ONLY one JSON object. No markdown.
For supported standard requests use {"preset":"2-bit calculator"} replacing the text with one of: 1-bit calculator to 8-bit calculator (unsigned binary addition), Full adder, Half subtractor, Majority vote, 2-to-4 decoder, Multiplexer, 1-bit comparator to 4-bit comparator, lock 1011 (substitute actual 2-16 bit binary password, a combination of simultaneous switch states, not a sequence).
Otherwise design a combinational circuit with one or more output bulbs, e.g. {"title":"Safety lamp","info":"Enable power and release the brake to light Run.","switches":["Power","Brake"],"gates":[["NOT",1],["AND",0,2]],"bulbs":[["Run",3]]}.
Use 1-16 switches, up to 60 gates, 1-16 bulbs. Each signal index is zero based, switches first then each gate in order. A gate takes earlier signal indices only. Operations AND, OR, XOR (odd parity), NAND, NOR, XNOR take two or more distinct signals. NOT takes one. Each bulb takes exactly one index. Keep names unique and short, alphanumeric and spaces only, 16 characters max. Explain how to use it in one plain sentence. For physical builds use actual parts. switches entries may be [name,"Sensor Block"], [name,"Lever"], [name,"Button"], [name,"Car Seat",key], [name,"Pilot Seat",key] or [name,"Remote Controller",key]. Driver seat means Car Seat. key is a unique uppercase letter, digit or Space. A delay is a gates entry ["DELAY",priorIndex,seconds] with 0.1 to 60 seconds. bulbs entries may be [name,index,kind] where kind is Display Block, Wheel, Magnet, Piston, Door, Boat Motor, Thruster or Light Bulb. One separate output block per entry. Use Display Block for color input. Never reference an output index. If the idea needs clocks, feedback, memory, or is unrelated return {"unsupported":true}.`
export async function design(provider,key,prompt,send=fetch){
 const google=provider==='Gemini'
 const url=google?'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent':'https://api.openai.com/v1/responses'
 const body=google?{
  systemInstruction:{parts:[{text:instructions}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json'}
 }:{model:'gpt-4.1-mini',store:false,instructions,input:prompt,text:{format:{type:'json_object'}}}
 const headers=google?{'x-goog-api-key':key}:{Authorization:'Bearer '+key}
 let res
 try{res=await send(url,{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(45000),redirect:'error'})}
 catch{throw Error('Could not reach '+provider+'. Check your connection and try again.')}
 if(!res.ok)throw Error(provider+(res.status===429?' reached its rate or billing limit.': [400,401,403].includes(res.status)?' rejected the request. Check the key and model access.':' returned error '+res.status+'. Try again later.'))
 let data
 try{
  const result=await res.json()
  const raw=google?result.candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text).join(''):result.output.flatMap(o=>o.content||[]).find(p=>p.type==='output_text').text
  data=JSON.parse(raw)
 }catch{throw Error('The AI returned an unreadable plan. Try rephrasing.')}
 if(data?.unsupported)throw Error('Try inputs, gates, delay blocks and outputs without feedback or clocks.')
 if(typeof data?.preset==='string'&&/^(?:[1-8]-bit calculator|full adder|half subtractor|majority vote|2-to-4 decoder|multiplexer|[1-4]-bit comparator|lock [01]{2,16})$/i.test(data.preset))return data.preset
 if(!data||typeof data!=='object')throw Error('No circuit returned. Try rephrasing.')
 return data
}
