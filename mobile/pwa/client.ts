import {uuid,generateSecret,decodeSecret,publicKey,pairKey,seal,open} from '../src/connect/crypto.ts'
import {Pending,Replay,request,TIMEOUT_MS,LOST} from '../src/connect/rpc.ts'
import type {Method} from '../src/connect/rpc.ts'
import type {Device,TaskSummary} from '../src/connect/types.ts'

const el=(id:string)=>document.getElementById(id)!
const input=(id:string)=>el(id) as HTMLInputElement
const status=(value:string)=>{el('status').textContent=value}
const showError=(e:unknown)=>status(e instanceof Error ? e.message : 'Unable to complete the request.')
const pending=new Pending(), replay=new Replay()
const id=uuid(), secret=decodeSecret(generateSecret())!
let epoch=0, active=false, socket:WebSocket|null=null, peers:Device[]=[], task='', delay=1000
let timer=0, ping=0, heard=0, account=''
const current=()=>peers.find(d=>d.id===input('host').value)
function reset(){
  epoch++
  pending.failAll(LOST)
  task=''
  el('list').replaceChildren()
  el('detail').hidden=true
  input('digits').value=input('prompt').value=''
  for(const field of ['messages','title','diff'])el(field).textContent=''
}
async function api(path:string,data:object={}){
  const res=await fetch('/connect/api/'+path,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!res.ok)throw Error('Sign-in service unavailable. Check configuration or retry.')
  return res.json()
}
function end(){
  active=false
  clearTimeout(timer);clearInterval(ping)
  socket?.close();socket=null
  secret.fill(0)
  reset()
  el('devices').hidden=el('logout').hidden=true
  el('host').replaceChildren()
  status('Session ended. Reload to sign in.')
}
function rpc(method:Method,params:object){
  const peer=current()
  if(!peer||socket?.readyState!==WebSocket.OPEN)throw Error('Choose an online computer.')
  const req=request(method,params)
  const body=seal(pairKey(secret,id,peer.publicKey,peer.id),id,peer.id,JSON.stringify(req))
  const frame=JSON.stringify({to:peer.id,body,ref:req.id})
  if(frame.length>190000)throw Error('Message too long.')
  socket.send(frame)
  return pending.wait(peer.id,req.id,TIMEOUT_MS)
}
async function detail(t:TaskSummary){
  const generation=++epoch
  task=t.sessionId
  el('title').textContent=t.title
  input('prompt').value=''
  el('messages').textContent=el('diff').textContent=''
  el('detail').hidden=false
  const result:any=await rpc('task.messages',{sessionId:task,tail:true})
  if(generation!==epoch)return
  el('messages').textContent=result.messages.map((m:any)=>m.role+' · '+m.content).join('\n\n')
  el('detail').scrollIntoView()
}
async function refresh(){
  const generation=epoch
  const data:any=await rpc('tasks.list',{})
  if(generation!==epoch)return
  el('list').replaceChildren(...data.tasks.map((t:TaskSummary)=>{
    const button=document.createElement('button')
    button.textContent=t.title+' · '+t.status
    button.onclick=()=>detail(t).catch(showError)
    return button
  }))
  status('Connected · '+account)
}
function frame(raw:string){
  if(raw==='pong'){delay=1000;return}
  const f=JSON.parse(raw)
  if(f.kind==='presence'){
    const old=current()
    peers=f.devices.filter((d:Device)=>d.host&&d.online&&d.id!==id)
    el('host').replaceChildren(...peers.map(d=>new Option(d.name,d.id)))
    if(old&&peers.some(d=>d.id===old.id&&d.publicKey===old.publicKey))input('host').value=old.id
    else {reset(); if(old)input('host').value=''}
    el('devices').hidden=false
    status(peers.length?'Connected · '+account:'No computers online. Enable remote control on the desktop.')
    if(current())refresh().catch(showError)
    return
  }
  if(f.kind==='undeliverable'){pending.fail(f.to,f.ref,'Computer unavailable.');return}
  const peer=current()
  if(!peer||f.from!==peer.id||f.to!==id)return
  const msg=JSON.parse(open(pairKey(secret,id,peer.publicKey,peer.id),peer.id,id,f.body))
  if(msg.type==='res'&&replay.check(msg.ts,msg.nonce))pending.resolve(peer.id,msg)
}
function connect(){
  if(!active||socket)return
  const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/connect/api/socket')
  ws.onopen=()=>{
    heard=Date.now()
    ping=window.setInterval(()=>{if(Date.now()-heard>75000)ws.close();else if(ws.readyState===1)ws.send('ping')},30000)
  }
  ws.onmessage=e=>{if(ws===socket){heard=Date.now();try{frame(e.data)}catch{status('Invalid relay message.')}}}
  ws.onclose=e=>{
    if(ws!==socket)return
    socket=null;clearInterval(ping)
    if(e.code===4001){end();return}
    pending.failAll(LOST)
    status('Disconnected. Reconnecting…')
    if(e.code===4000)delay=60000
    timer=window.setTimeout(connect,delay);delay=Math.min(delay*2,60000)
  }
}
el('start').onclick=async()=>{
  input('start').disabled=true
  try{
    const code=await api('code')
    el('code').textContent=code.user_code
    el('verify').hidden=false
    const until=Date.now()+Math.min(900,code.expires_in)*1000
    let interval=Math.max(5,code.interval)
    while(Date.now()<until){
      await new Promise(r=>setTimeout(r,interval*1000))
      const auth=await api('finish',{id,publicKey:publicKey(secret)})
      if(auth.pending){if(auth.slow)interval+=5;continue}
      if(!auth.login)throw Error('Sign-in refused.')
      account=auth.login
      el('login').hidden=true;el('logout').hidden=false
      active=true;connect();return
    }
    throw Error('Code expired. Sign in again.')
  } catch(e){showError(e);input('start').disabled=false}
  finally{el('verify').hidden=true;el('code').textContent=''}
}
el('logout').onclick=()=>{end();api('logout',{id}).catch(()=>status('Session ended locally. Revoke this browser in desktop settings.'))}
el('host').onchange=()=>{reset();refresh().catch(showError)}
el('refresh').onclick=()=>refresh().catch(showError)
el('pair').onsubmit=async e=>{
  e.preventDefault()
  try{await rpc('pair.redeem',{code:input('digits').value});await refresh()}catch(e){showError(e)}
  finally{input('digits').value=''}
}
el('send').onsubmit=async e=>{
  e.preventDefault()
  const field=input('prompt'),text=field.value, generation=epoch
  if(!text.trim()||field.disabled)return
  field.disabled=true
  try{await rpc('task.send',{sessionId:task,text});if(generation===epoch){field.value='';status('Message delivered.')}}catch(e){showError(e)}
  finally{field.disabled=false}
}
el('stop').onclick=async()=>{try{await rpc('task.stop',{sessionId:task});status('Stop requested.')}catch(e){showError(e)}}
el('changes').onclick=async()=>{
  const generation=epoch
  try{const r:any=await rpc('task.diff',{sessionId:task,staged:false});if(generation===epoch)el('diff').textContent=r.diff||'No changes.'}catch(e){showError(e)}
}
window.addEventListener('online',()=>{clearTimeout(timer);connect()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active){if(socket&&Date.now()-heard>75000)socket.close();else connect()}})
if(!isSecureContext)status('Open Connect over HTTPS.')
else {
  status(navigator.onLine?'Ready to sign in':'Offline. Connect to sign in.')
  input('start').disabled=false
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/connect/sw.js',{scope:'/connect/'}).catch(()=>status('Offline shell unavailable.'))
}
