// Same-origin Worker on a dedicated HTTPS origin. RELAY is a service binding
// to the existing Connect worker. Never put bearer tokens in a URL or page.
const json=(value,status=200,cookies=[])=>{
  const headers=new Headers({'Cache-Control':'no-store'})
  for(const cookie of cookies)headers.append('Set-Cookie',cookie)
  return Response.json(value,{status,headers})
}
const cookie=(key,value,age)=>'__Host-'+key+'='+encodeURIComponent(value)+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age
const denied=()=>json({error:'Unavailable'},403)
export async function gateway(req,env,send=fetch){
  const url=new URL(req.url)
  if(url.protocol!=='https:'||url.origin!==env.ORIGIN)return denied()
  if(url.pathname==='/connect'&&req.method==='GET')return Response.redirect(new URL('/connect/',url),308)
  if(!url.pathname.startsWith('/connect/'))return denied()
  if(!url.pathname.startsWith('/connect/api/')){
    if(req.method!=='GET')return denied()
    const res=await env.ASSETS.fetch(req)
    const headers=new Headers(res.headers)
    headers.set('Content-Security-Policy',"default-src 'self'; connect-src 'self' wss://"+url.host+"; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
    headers.set('X-Content-Type-Options','nosniff')
    headers.set('Referrer-Policy','no-referrer')
    if(res.ok){
      if(['/connect/','/connect/index.html','/connect/sw.js','/connect/manifest.webmanifest'].includes(url.pathname)){
        headers.set('Cache-Control','no-cache')
      }
      if(url.pathname==='/connect/sw.js')headers.set('Content-Type','text/javascript; charset=utf-8')
      if(url.pathname==='/connect/manifest.webmanifest')headers.set('Content-Type','application/manifest+json')
    }
    return new Response(res.body,{status:res.status,headers})
  }
  if(req.headers.get('Origin')!==url.origin||url.search)return denied()
  const get=name=>decodeURIComponent((req.headers.get('Cookie')||'').split('; ').find(x=>x.startsWith('__Host-'+name+'='))?.split('=')[1]||'')
  const action=url.pathname.slice('/connect/api/'.length)
  const token=get('connect')
  if(action==='socket'){
    if(!token||req.method!=='GET'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return denied()
    return env.RELAY.fetch('https://relay/v1/connect?host=0',{headers:{Upgrade:'websocket',Authorization:'Bearer '+token}})
  }
  if(req.method!=='POST'||req.headers.get('Content-Type')!=='application/json'||Number(req.headers.get('Content-Length')??9999)>1024)return denied()
  if(!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)return denied()
  const client_id=env.GITHUB_CLIENT_ID
  const github=async(path,params)=>{
    const r=await send('https://github.com/login/'+path,{method:'POST',redirect:'error',headers:{Accept:'application/json'},body:new URLSearchParams({client_id,...params})})
    if(!r.ok)throw Error()
    return r.json()
  }
  if(action==='code'){
    const c=await github('device/code',{scope:''})
    if(!c.device_code||!c.user_code)return denied()
    return json({user_code:c.user_code,expires_in:c.expires_in,interval:c.interval},200,[cookie('flow',c.device_code,900)])
  }
  const {id,publicKey}=await req.json()
  if(!/^[a-f0-9-]{36}$/.test(id))return denied()
  if(action==='logout'){
    const revoked=token&&id===get('device')&&await env.RELAY.fetch('https://relay/v1/devices/'+id,{method:'DELETE',headers:{Authorization:'Bearer '+token}})
    return json({},revoked?.ok?200:403,[cookie('connect','',0),cookie('device','',0),cookie('flow','',0)])
  }
  if(action!=='finish'||!get('flow'))return denied()
  const reply=await github('oauth/access_token',{device_code:get('flow'),grant_type:'urn:ietf:params:oauth:grant-type:device_code'})
  if(['authorization_pending','slow_down'].includes(reply.error))return json({pending:true,slow:reply.error==='slow_down'})
  if(!reply.access_token)return denied()
  const registered=await env.RELAY.fetch('https://relay/v1/auth/github',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({githubToken:reply.access_token,device:{id,name:'VENKY Code Web',platform:'web',publicKey}})})
  if(!registered.ok)return denied()
  const {token:fresh,account}=await registered.json()
  if(!fresh||!account?.login)return denied()
  return json({login:account.login},200,[cookie('flow','',0),cookie('connect',fresh,3600),cookie('device',id,3600)])
}
export default {async fetch(request,env){try{return await gateway(request,env)}catch{return denied()}}}
