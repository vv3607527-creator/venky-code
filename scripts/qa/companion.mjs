import qrcode from 'qrcode-generator'
import test from 'node:test'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {chromium,webkit} from 'playwright'
import {readFileSync} from 'node:fs'
import {gateway} from '../../mobile/pwa/gateway.mjs'
import {decodeSecret,generateSecret,publicKey,uuid,pairKey,seal,open} from '../../mobile/src/connect/crypto.ts'
const site='http://127.0.0.1:4173/connect/'
test('dedicated HTTPS origin, device flow, HttpOnly session, authenticated upgrade and logout',async()=>{
  const ORIGIN='https://fixture.invalid', id=uuid(),key=publicKey(decodeSecret(generateSecret()))
  const env={ORIGIN,GITHUB_CLIENT_ID:'fixture',LIMIT:{limit:async()=>({success:true})},RELAY:{async fetch(url,opt){
    if(url.endsWith('auth/github')){
      const auth=JSON.parse(opt.body)
      assert.equal(auth.device.publicKey,key)
      assert.equal(auth.githubToken,'temporary')
      return Response.json({account:{login:'tester'},token:'session'})
    }
    assert.equal(opt.headers.Authorization,'Bearer session')
    return new Response('ok')
  }}}
  const fake=async(url,opts)=>{
    assert.equal(opts.body.get('client_id'),'fixture')
    if(url.endsWith('device/code'))return Response.json({device_code:'private',user_code:'public',expires_in:900,interval:5})
    assert.equal(opts.body.get('device_code'),'private')
    return Response.json({access_token:'temporary'})
  }
  const post=(action,cookie='',origin=ORIGIN)=>gateway(new Request(ORIGIN+'/connect/api/'+action,{method:'POST',headers:{Origin:origin,'Content-Length':'150','Content-Type':'application/json',cookie},body:JSON.stringify({id,publicKey:key})}),env,fake)
  assert.equal((await post('code','','https://wrong.invalid')).status,403)
  assert.equal((await post('finish')).status,403)
  const code=await post('code')
  assert.equal((await code.json()).device_code,undefined)
  const session=await post('finish',code.headers.get('set-cookie').split(';')[0])
  assert.deepEqual(await session.json(),{login:'tester'})
  const cookies=session.headers.getSetCookie()
  for(const c of cookies)assert.match(c,/Secure; HttpOnly; SameSite=Strict/)
  const cookie=cookies.map(c=>c.split(';')[0]).join('; ')
  const socket=(origin,cookie)=>gateway(new Request(ORIGIN+'/connect/api/socket',{headers:{origin,cookie,Upgrade:'websocket'}}),env,fake)
  assert.equal((await socket('https://wrong.invalid',cookie)).status,403)
  assert.equal((await socket(ORIGIN,'')).status,403)
  assert.equal((await socket(ORIGIN,cookie)).status,200)
  assert.equal((await post('logout',cookie)).status,200)
})
test('manifest and icon dimensions',async()=>{
  const root='mobile/pwa/dist/'
  const m=JSON.parse(readFileSync(root+'manifest.webmanifest'))
  assert.equal(m.display,'standalone')
  assert.equal(new URL(m.start_url,site).href,site)
  for(const icon of m.icons.concat({src:'apple.png',sizes:'180x180'})){
    const png=readFileSync(root+icon.src)
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),icon.sizes)
  }
})
for(const engine of [chromium,webkit]){
  const launch=()=>engine.launch(engine===chromium?{executablePath:process.env.VENKYCODE_TEST_CHROME}:{})
  test(engine.name()+' shell, rotation, keyboard focus and responsive layout',async t=>{
    const browser=await launch();t.after(()=>browser.close())
    const page=await browser.newPage({isMobile:true,hasTouch:true})
    await page.goto(site)
    await page.waitForSelector('#start:enabled')
    for(const [w,h] of [[375,667],[430,932],[768,1024],[1024,1366]]){
      for(const [width,height] of [[w,h],[h,w]]){
        await page.setViewportSize({width,height})
        await page.keyboard.press('Tab')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('#start').getBoundingClientRect().height>=44))
      }
    }
  })
  test(engine.name()+' service worker caches only the shell and opens offline',async t=>{
    const browser=await launch();t.after(()=>browser.close())
    const context=await browser.newContext()
    const page=await context.newPage()
    // Stop the origin itself. WebKit's offline emulation can reject a navigation before dispatching a fetch event.
    const server=createServer(async(req,res)=>{
      try {
        const resource=new URL(req.url,site)
        if(resource.origin!==new URL(site).origin)throw Error()
        const upstream=await fetch(resource)
        res.writeHead(upstream.status,{'Content-Type':upstream.headers.get('content-type'),'Cache-Control':'no-store'})
        res.end(Buffer.from(await upstream.arrayBuffer()))
      }catch{res.writeHead(503);res.end()}
    })
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    t.after(()=>server.close())
    const url='http://127.0.0.1:'+server.address().port+'/connect/'
    await page.goto(url)
    await page.waitForFunction(()=>navigator.serviceWorker?.controller,null,{timeout:15000})
    const paths=await page.evaluate(async()=>Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname))))
    assert.ok(paths.flat().includes('/connect/'))
    assert.ok(paths.flat().every(p=>!p.includes('/api/')))
    server.closeAllConnections()
    await new Promise(resolve=>server.close(resolve))
    await assert.rejects(fetch(url))
    await page.close()
    const reopened=await context.newPage()
    await reopened.goto(url,{waitUntil:'domcontentloaded',timeout:12000})
    await reopened.waitForSelector('#start:enabled')
    assert.ok(await reopened.evaluate(()=>Boolean(navigator.serviceWorker.controller)))
  })
  test(engine.name()+' encrypted fixture, pairing, task controls, file diff and reconnect',async t=>{
    const browser=await launch();t.after(()=>browser.close())
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'})
    const peer=uuid(),key=decodeSecret(generateSecret())
    let phone,ws,count=0,paired=false
    const methods=[]
    await page.route('**/connect/api/*',async route=>{
      const op=route.request().url().split('/').pop()
      if(op==='finish')phone=route.request().postDataJSON()
      await route.fulfill({json:op==='code'?{user_code:'FIXTURE',expires_in:60,interval:5}:{login:'tester'}})
    })
    await page.routeWebSocket('**/connect/api/socket',socket=>{
      ws=socket;count++
      socket.onMessage(raw=>{
        const f=JSON.parse(raw)
        const shared=pairKey(key,peer,phone.publicKey,phone.id)
        const req=JSON.parse(open(shared,phone.id,peer,f.body))
        methods.push(req.method)
        if(req.method==='pair.redeem')paired=req.params.code==='123456'
        const result={'tasks.list':{tasks:[{title:'Review edits',sessionId:'s1',status:'idle'}]},'task.messages':{messages:[{role:'assistant',content:'<b>Safe text</b>'}]},'task.changes':{files:[{path:'notes.txt',staged:true}]},'task.diff':{diff:req.params.path&&req.params.staged?'+ staged note':'+ synthetic file'}}[req.method]||{}
        const msg={type:'res',ok:paired,error:'Pair first',result,id:req.id,ts:Date.now(),nonce:uuid()}
        socket.send(JSON.stringify({from:peer,to:phone.id,body:seal(shared,peer,phone.id,JSON.stringify(msg))}))
      })
      socket.send(JSON.stringify({kind:'presence',devices:[{id:peer,publicKey:publicKey(key),name:'Local fixture',host:true,online:true}]}))
    })
    await page.goto(site)
    await page.locator('#start').tap()
    await page.getByText('Pair first').waitFor()
    const scan=async host=>{
      const qr=qrcode(0,'M')
      qr.addData('venky-pair:v1:'+host+':123456')
      qr.make()
      const buffer=Buffer.from(qr.createDataURL(4,16).split(',')[1],'base64')
      await page.locator('#scan').setInputFiles({name:'fixture.gif',mimeType:'image/gif',buffer})
    }
    await scan(uuid())
    await page.getByText(/matching computer/).waitFor()
    assert.equal(await page.locator('#digits').inputValue(),'')
    await scan(peer)
    await page.getByText(/then tap Pair/).waitFor()
    assert.equal(await page.locator('#digits').inputValue(),'123456')
    assert.ok(!methods.includes('pair.redeem'))
    await page.locator('#pair button').tap()
    await page.locator('#list button').tap()
    await page.getByText('<b>Safe text</b>').waitFor()
    assert.equal(await page.locator('#messages b').count(),0)
    await page.locator('#prompt').fill('Review')
    await page.locator('#send button').first().tap()
    await page.getByText('Message delivered.').waitFor()
    await page.locator('#stop').tap()
    await page.getByText('Stop requested.').waitFor()
    await page.locator('#changes').tap()
    await page.getByText('+ synthetic file').waitFor()
    await page.getByText('Staged · notes.txt').tap()
    await page.getByText('+ staged note').waitFor()
    await ws.close({code:1000})
    await page.getByText(/Disconnected/).waitFor()
    await page.getByText(/Connected · tester/).waitFor()
    assert.equal(count,2)
    assert.equal(methods.filter(m=>m==='task.send').length,1)
    await page.locator('#logout').tap()
    assert.equal(await page.locator('#messages').textContent(),'')
  })
}
