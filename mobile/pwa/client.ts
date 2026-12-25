import jsQR from 'jsqr'
import {uuid,generateSecret,decodeSecret,publicKey,pairKey,seal,open} from '../src/connect/crypto.ts'
import {Pending,Replay,request,TIMEOUT_MS,START_TIMEOUT_MS,LOST} from '../src/connect/rpc.ts'
import type {Method} from '../src/connect/rpc.ts'
import type {Device,TaskSummary,Changes,Project,Provider,PendingRequest} from '../src/connect/types.ts'
import {buildStartParams,buildSubscribeParams,createLiveState,handleInboundMessage,resetActiveLive,seedSubscribedTask} from './protocol.ts'

const el=(id:string)=>document.getElementById(id)!
const input=(id:string)=>el(id) as HTMLInputElement
const select=(id:string)=>el(id) as HTMLSelectElement
const status=(value:string)=>{el('status').textContent=value}
const showError=(e:unknown)=>status(e instanceof Error ? e.message : 'Unable to complete the request.')
const pending=new Pending(), replay=new Replay()
const id=uuid(), secret=decodeSecret(generateSecret())!
const live=createLiveState()
let epoch=0, active=false, socket:WebSocket|null=null, peers:Device[]=[], task='', delay=1000
let timer=0, ping=0, heard=0, account='', deleting=false, starting=false
let ready=false, expires=0, expiryTimer=0
let tasks:TaskSummary[]=[], projects:Project[]=[], providers:Provider[]=[], historyText=''
const knownKeys=new Map<string,string>()
const current=()=>peers.find(d=>d.id===select('host').value)
const REPO_OPTION='__repo__'

function renderMessages(){
  el('messages').textContent=live.streamText ? (historyText ? historyText+'\n\n'+live.streamText : live.streamText) : historyText
}

function renderTaskList(){
  el('list').replaceChildren(...tasks.map((t:TaskSummary)=>{
    const button=document.createElement('button')
    const st=live.statusByTask[t.sessionId]??t.status
    button.textContent=t.title+' · '+st
    button.onclick=()=>detail(t).catch(showError)
    return button
  }))
}

function renderRequests(){
  const box=el('requests')
  const cards:HTMLElement[]=[]
  for(const req of live.approvals){
    const card=document.createElement('div')
    card.className='request-card'
    const title=document.createElement('strong')
    title.textContent='Approval needed'
    const text=document.createElement('p')
    text.textContent=req.text||'The agent asks to continue.'
    card.append(title,text)
    if(req.tool){
      const tool=document.createElement('pre')
      tool.textContent=req.tool.name+(req.tool.input?'\n'+req.tool.input:'')
      card.append(tool)
    }
    const actions=document.createElement('div')
    actions.className='actions'
    const approve=document.createElement('button')
    approve.textContent='Approve'
    const deny=document.createElement('button')
    deny.textContent='Deny'
    deny.className='danger'
    const sendApproval=async(ok:boolean)=>{
      approve.disabled=deny.disabled=true
      try{
        await rpc('approval.respond',{sessionId:task,requestId:req.requestId,approve:ok})
        live.approvals=live.approvals.filter(p=>p.requestId!==req.requestId)
        renderRequests()
      }catch(e){approve.disabled=deny.disabled=false;showError(e)}
    }
    approve.onclick=()=>void sendApproval(true)
    deny.onclick=()=>void sendApproval(false)
    actions.append(approve,deny)
    card.append(actions)
    cards.push(card)
  }
  for(const req of live.inputs){
    cards.push(buildInputCard(req))
  }
  box.replaceChildren(...cards)
  el('activity').textContent=live.activity
}

function buildInputCard(req:PendingRequest):HTMLElement{
  const card=document.createElement('div')
  card.className='request-card'
  const title=document.createElement('strong')
  title.textContent='Input needed'
  const data=req.data&&typeof req.data==='object'?req.data as Record<string,unknown>:null
  card.append(title)
  const submit=async(response:unknown,buttons:HTMLButtonElement[])=>{
    for(const b of buttons)b.disabled=true
    try{
      await rpc('input.respond',{sessionId:task,requestId:req.requestId,response})
      live.inputs=live.inputs.filter(p=>p.requestId!==req.requestId)
      renderRequests()
    }catch(e){for(const b of buttons)b.disabled=false;showError(e)}
  }
  if(data?.kind==='questions'&&Array.isArray(data.questions)&&data.questions.length){
    const fields:{id:string;selectOrInput:HTMLInputElement|HTMLSelectElement;other?:HTMLInputElement}[]=[]
    for(const raw of data.questions){
      if(!raw||typeof raw!=='object')continue
      const q=raw as {id?:unknown;question?:unknown;options?:unknown;isOther?:unknown;isSecret?:unknown}
      if(typeof q.id!=='string')continue
      const label=document.createElement('label')
      label.textContent=typeof q.question==='string'?q.question:'Answer'
      const opts=Array.isArray(q.options)?q.options as {label?:unknown}[]:[]
      if(opts.length){
        const sel=document.createElement('select')
        sel.replaceChildren(...opts.filter(o=>typeof o?.label==='string').map(o=>new Option(String(o.label),String(o.label))))
        label.append(sel)
        card.append(label)
        let other:HTMLInputElement|undefined
        if(q.isOther){
          other=document.createElement('input')
          other.placeholder='Or enter another answer'
          if(q.isSecret)other.type='password'
          card.append(other)
        }
        fields.push({id:q.id,selectOrInput:sel,other})
      }else{
        const field=document.createElement('input')
        field.placeholder='Your answer'
        if(q.isSecret)field.type='password'
        label.append(field)
        card.append(label)
        fields.push({id:q.id,selectOrInput:field})
      }
    }
    const actions=document.createElement('div')
    actions.className='actions'
    const send=document.createElement('button')
    send.textContent='Send answer'
    const cancel=document.createElement('button')
    cancel.textContent='Cancel'
    send.onclick=()=>{
      const answers:Record<string,string[]>={}
      for(const f of fields){
        const custom=f.other?.value.trim()
        const value=custom||f.selectOrInput.value.trim()
        if(!value){showError(Error('Answer every question before sending.'));return}
        answers[f.id]=[value]
      }
      void submit({answers},[send,cancel])
    }
    cancel.onclick=()=>void submit({answers:{}},[send,cancel])
    actions.append(send,cancel)
    card.append(actions)
    return card
  }
  const text=document.createElement('p')
  text.textContent=req.text||(typeof data?.message==='string'?data.message:'The agent is waiting for an answer.')
  card.append(text)
  const actions=document.createElement('div')
  actions.className='actions'
  if(data?.kind==='url'){
    const cont=document.createElement('button')
    cont.textContent='Continue'
    const decline=document.createElement('button')
    decline.textContent='Decline'
    decline.className='danger'
    const cancel=document.createElement('button')
    cancel.textContent='Cancel'
    cont.onclick=()=>void submit({action:'accept'},[cont,decline,cancel])
    decline.onclick=()=>void submit({action:'decline',content:null},[cont,decline,cancel])
    cancel.onclick=()=>void submit({action:'cancel',content:null},[cont,decline,cancel])
    actions.append(cont,decline,cancel)
  }else{
    const cancel=document.createElement('button')
    cancel.textContent='Cancel'
    cancel.onclick=()=>void submit({action:'cancel',content:null},[cancel])
    actions.append(cancel)
  }
  card.append(actions)
  return card
}

function renderNewTaskOptions(){
  const projSel=select('new-project')
  const prevProj=projSel.value
  projSel.replaceChildren(
    ...projects.map(p=>new Option(p.name,p.id)),
    new Option('GitHub repository…',REPO_OPTION),
  )
  if(prevProj&&[...projSel.options].some(o=>o.value===prevProj))projSel.value=prevProj
  el('new-repo-label').hidden=projSel.value!==REPO_OPTION

  const installed=providers.filter(p=>p.installed)
  const provSel=select('new-provider')
  const prevProv=provSel.value
  provSel.replaceChildren(...installed.map(p=>new Option(p.name,p.id)))
  if(prevProv&&installed.some(p=>p.id===prevProv))provSel.value=prevProv
  renderModels()
}

function renderModels(){
  const prov=providers.find(p=>p.id===select('new-provider').value)
  const modelSel=select('new-model')
  const prev=modelSel.value
  modelSel.replaceChildren(...(prov?.models??[]).map(m=>new Option(m.name||m.id,m.id)))
  if(prev&&[...modelSel.options].some(o=>o.value===prev))modelSel.value=prev
}

function reset(){
  epoch++
  pending.failAll(LOST)
  task=''
  tasks=[];projects=[];providers=[];historyText=''
  resetActiveLive(live)
  el('list').replaceChildren()
  el('files').replaceChildren()
  el('requests').replaceChildren()
  el('detail').hidden=true
  el('activity').textContent=''
  input('digits').value=input('prompt').value=input('new-prompt').value=input('new-repo').value=''
  for(const field of ['messages','title','diff'])el(field).textContent=''
}
async function api(path:string,data:object={}){
  const res=await fetch('/connect/api/'+path,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  if(!res.ok){
    const body=await res.json().catch(()=>null) as {error?:unknown}|null
    throw Error(typeof body?.error==='string'?body.error:'Sign-in service unavailable. Check configuration or retry.')
  }
  return res.json()
}
function end(note='Session ended. Reload to sign in.'){
  active=false;ready=false;peers=[];knownKeys.clear();clearTimeout(expiryTimer)
  clearTimeout(timer);clearInterval(ping)
  socket?.close();socket=null
  secret.fill(0)
  reset()
  el('devices').hidden=el('account-actions').hidden=el('delete-confirm').hidden=true
  select('host').replaceChildren()
  status(note)
}
function rpc(method:Method,params:object,timeoutMs=TIMEOUT_MS){
  const peer=current()
  if(!ready||!peer||socket?.readyState!==WebSocket.OPEN)throw Error('Choose an online computer.')
  const req=request(method,params)
  const body=seal(pairKey(secret,id,peer.publicKey,peer.id),id,peer.id,JSON.stringify(req))
  const frame=JSON.stringify({to:peer.id,body,ref:req.id})
  if(frame.length>190000)throw Error('Message too long.')
  socket.send(frame)
  return pending.wait(peer.id,req.id,timeoutMs)
}
async function subscribeTask(sessionId:string,generation=epoch){
  if(!sessionId||!current())return
  const reply:any=await rpc('subscribe',buildSubscribeParams(sessionId,live))
  if(generation!==epoch||task!==sessionId)return
  if(typeof reply?.epoch==='string')live.epoch=reply.epoch
  if(Array.isArray(reply?.tasks)){
    for(const t of reply.tasks)seedSubscribedTask(t,task,live)
  }
  renderRequests()
  renderTaskList()
}
async function loadMessages(sessionId:string,generation=epoch){
  const result:any=await rpc('task.messages',{sessionId,tail:true})
  if(generation!==epoch||task!==sessionId)return
  historyText=(result?.messages??[]).map((m:any)=>m.role+' · '+m.content).join('\n\n')
  live.streamText=''
  renderMessages()
}
async function detail(t:TaskSummary){
  const generation=++epoch
  task=t.sessionId
  historyText=''
  resetActiveLive(live)
  el('files').replaceChildren()
  el('requests').replaceChildren()
  el('title').textContent=t.title
  input('prompt').value=''
  el('messages').textContent=el('diff').textContent=el('activity').textContent=''
  el('detail').hidden=false
  await loadMessages(task,generation)
  if(generation!==epoch)return
  await subscribeTask(task,generation).catch(()=>undefined)
  if(generation===epoch)el('detail').scrollIntoView()
}
async function refresh(){
  const generation=epoch
  const data:any=await rpc('tasks.list',{})
  if(generation!==epoch)return
  tasks=Array.isArray(data?.tasks)?data.tasks:[]
  projects=Array.isArray(data?.projects)?data.projects:[]
  for(const t of tasks)live.statusByTask[t.sessionId]=t.status
  renderTaskList()
  renderNewTaskOptions()
  status('Connected · '+account)
  // Best-effort provider list for the New task form.
  rpc('providers.list',{}).then((res:any)=>{
    if(generation!==epoch)return
    providers=Array.isArray(res?.providers)?res.providers:[]
    renderNewTaskOptions()
  }).catch(()=>undefined)
  // On reconnect, re-subscribe the open task (read-only; never replays write commands).
  if(task)subscribeTask(task,generation).catch(()=>undefined)
}
function frame(raw:string){
  if(raw==='pong'){delay=1000;return}
  const f=JSON.parse(raw)
  if(f.kind==='presence'){
    const old=current()
    peers=f.devices.filter((d:Device)=>{
      if(!d.host||!d.online||d.id===id)return false
      if(knownKeys.has(d.id))return knownKeys.get(d.id)===d.publicKey
      knownKeys.set(d.id,d.publicKey)
      return true
    })
    ready=true
    select('host').replaceChildren(...peers.map(d=>new Option(d.name,d.id)))
    if(old&&peers.some(d=>d.id===old.id&&d.publicKey===old.publicKey))select('host').value=old.id
    else {reset(); if(old)select('host').value=''}
    el('devices').hidden=false
    status(peers.length?'Connected · '+account:'No computers online. Enable remote control on the desktop.')
    if(current())refresh().catch(showError)
    return
  }
  if(f.kind==='undeliverable'){pending.fail(f.to,f.ref,'Computer unavailable.');return}
  const peer=current()
  if(!peer||f.from!==peer.id||f.to!==id)return
  const msg=JSON.parse(open(pairKey(secret,id,peer.publicKey,peer.id),peer.id,id,f.body))
  const handled=handleInboundMessage(msg,task,live,(ts,nonce)=>replay.check(ts,nonce))
  if(handled.kind==='res'){pending.resolve(peer.id,handled.message);return}
  if(handled.kind==='events'){
    if(handled.touchedActive){renderMessages();renderRequests()}
    renderTaskList()
    if(handled.lagged&&task)subscribeTask(task,epoch).catch(()=>undefined)
    return
  }
  if(handled.kind==='finished'){
    renderTaskList()
    if(handled.touchedActive){
      renderRequests()
      if(handled.status!=='running')loadMessages(task,epoch).catch(()=>undefined)
    }
  }
}
function connect(){
  if(!active||socket)return
  if(Date.now()>=expires){logout();return}
  ready=false
  const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/connect/api/socket')
  ws.onopen=()=>{
    heard=Date.now()
    ping=window.setInterval(()=>{if(Date.now()-heard>75000)ws.close();else if(ws.readyState===1)ws.send('ping')},30000)
  }
  ws.onmessage=e=>{if(ws===socket){heard=Date.now();try{frame(e.data)}catch{status('Invalid relay message.')}}}
  ws.onclose=e=>{
    if(ws!==socket)return
    socket=null;ready=false;clearInterval(ping)
    if(e.code===4001||e.code===4000){end();return}
    pending.failAll(LOST)
    status('Disconnected. Reconnecting…')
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
      el('login').hidden=true;el('account-actions').hidden=false
      expires=Date.now()+55*60000
      expiryTimer=window.setTimeout(logout,55*60000)
      active=true;connect();return
    }
    throw Error('Code expired. Sign in again.')
  } catch(e){showError(e);input('start').disabled=false}
  finally{el('verify').hidden=true;el('code').textContent=''}
}
function logout(){
  if(!active)return
  end()
  api('logout',{id}).catch(()=>status('Session ended locally. Revoke this browser in desktop settings.'))
}
el('logout').onclick=logout
el('delete-open').onclick=()=>{el('delete-confirm').hidden=false}
el('delete-no').onclick=()=>{if(!deleting)el('delete-confirm').hidden=true}
el('delete-yes').onclick=async()=>{
  if(deleting||!active)return
  deleting=true
  input('delete-yes').disabled=input('delete-no').disabled=true
  try{
    const res=await api('account/delete',{id,confirm:true})
    if(res?.ok!==true)throw Error('The relay did not confirm that the account was deleted.')
    end('Connect account deleted. Revoke the GitHub app grant in GitHub Settings if desired.')
  }catch(e){
    showError(e)
  }finally{
    deleting=false
    input('delete-yes').disabled=input('delete-no').disabled=false
  }
}
el('scan').onchange=async()=>{
  const field=input('scan'), file=field.files?.[0], peer=current(), generation=epoch
  field.value=''
  input('digits').value=''
  if(!file||!peer)return
  try{
    if(!/^image\/(png|jpeg|gif)$/.test(file.type)||file.size>12*1024*1024)throw Error('Choose a smaller QR photo or enter the digits.')
    const bitmap=await createImageBitmap(file)
    const canvas=document.createElement('canvas')
    const scale=Math.min(1,1440/Math.max(bitmap.width,bitmap.height))
    const w=canvas.width=Math.max(1,Math.round(bitmap.width*scale)), h=canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    const ctx=canvas.getContext('2d')!
    try{ctx.drawImage(bitmap,0,0,w,h)}finally{bitmap.close()}
    const result=jsQR(ctx.getImageData(0,0,w,h).data,w,h)
    canvas.width=canvas.height=0
    if(!ready||generation!==epoch||peer.id!==current()?.id)return
    const match=/^venky-pair:v1:([a-zA-Z0-9-]+):(\d{6})$/.exec(result?.data||'')
    if(!match||match[1]!==peer.id)throw Error('Choose the matching computer and scan its code again.')
    input('digits').value=match[2]
    status('Check the computer and code, then tap Pair.')
  }catch(e){showError(e)}
}
select('host').onchange=()=>{reset();refresh().catch(showError)}
select('new-project').onchange=()=>{el('new-repo-label').hidden=select('new-project').value!==REPO_OPTION}
select('new-provider').onchange=renderModels
el('refresh').onclick=()=>refresh().catch(showError)
el('pair').onsubmit=async e=>{
  e.preventDefault()
  try{await rpc('pair.redeem',{code:input('digits').value});await refresh()}catch(e){showError(e)}
  finally{input('digits').value=''}
}
el('new-task').onsubmit=async e=>{
  e.preventDefault()
  if(starting)return
  const generation=epoch
  starting=true
  input('new-start').disabled=true
  try{
    const projVal=select('new-project').value
    const params=buildStartParams({
      projectId:projVal===REPO_OPTION?'':projVal,
      repo:projVal===REPO_OPTION?input('new-repo').value:'',
      provider:select('new-provider').value,
      model:select('new-model').value,
      prompt:input('new-prompt').value,
      startId:uuid(),
    })
    const res:any=await rpc('task.start',params,START_TIMEOUT_MS)
    if(generation!==epoch)return
    input('new-prompt').value=''
    await refresh()
    const created=typeof res?.sessionId==='string'?tasks.find(t=>t.sessionId===res.sessionId):undefined
    if(created)await detail(created)
    else status('Task started.')
  }catch(e){showError(e)}
  finally{starting=false;input('new-start').disabled=false}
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
  const diff=async(path?:string,staged=false)=>{
    if(generation!==epoch)return
    const r:any=await rpc('task.diff',{sessionId:task,path,staged})
    if(generation===epoch)el('diff').textContent=(r.diff||'No changes.')+(r.truncated?'\nDiff truncated by desktop.':'')
  }
  try{
    const changes=await rpc('task.changes',{sessionId:task}) as Changes
    if(generation!==epoch)return
    el('files').replaceChildren(...changes.files.map(file=>{
      const button=document.createElement('button')
      button.textContent=(file.staged?'Staged · ':'')+file.path
      button.onclick=()=>diff(file.path,file.staged).catch(showError)
      return button
    }))
    await diff()
  }catch(e){showError(e)}
}
window.addEventListener('online',()=>{clearTimeout(timer);connect()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&active){if(Date.now()>=expires){logout();return}if(socket&&Date.now()-heard>75000)socket.close();else connect()}})
if((navigator as Navigator & {standalone?: boolean}).standalone===true)el('install').hidden=true
if(!isSecureContext)status('Open Connect over HTTPS.')
else {
  status(navigator.onLine?'Ready to sign in':'Offline. Connect to sign in.')
  input('start').disabled=false
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/connect/sw.js',{scope:'/connect/'}).catch(()=>status('Offline shell unavailable.'))
}
