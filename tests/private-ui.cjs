'use strict'
// An isolated Playwright origin with the real in-memory API and a synthetic
// school directory. The only mocked identity boundary is Google's verifier.
const fs=require('node:fs')
const path=require('node:path')
const {createRequire}=require('node:module')
const {mock}=require('node:test')
const {OAuth2Client}=createRequire(path.resolve(__dirname,'../server/package.json'))('google-auth-library')
const Q=require('../dist/scores.js')
const P=require('../dist/public.js')
const origin='https://fixture.invalid'
const clientId='unit.apps.googleusercontent.com'
module.exports=async function integration(browser,check,phase){
 const {createService}=await import('../server/service.mjs')
 const directory=Q.blank().groups.map((g,i)=>({team:i+1,section:i<6?1:2,members:g.marks.map((_,j)=>({
  name:'عضو تجريبي '+(i+1)+' '+(j+1),role:i===5?[5,2,3,4][j]:j
 }))}))
 const service=createService({origin,clientId,teacherSub:'teacher',directory,dbPath:':memory:',
  approvals:[{email:'learner@school.invalid',team:1,slot:0,canSubmit:true}],initial:P.project(Q.blank().groups,'none')})
 let profile
 const verify=mock.method(OAuth2Client.prototype,'verifyIdToken',async()=>({getPayload:()=>profile}))
 async function authenticated(id){
  const post=async (route,body,cookie='')=>service.handle(new Request(origin+'/api/'+route,{
   method:'POST',body:JSON.stringify(body),headers:{origin,cookie,'X-Quds-Request':'portal','content-type':'application/json'}
  }))
  const nonce=await post('nonce',{})
  profile={iss:'accounts.google.com',aud:clientId,nonce:(await nonce.json()).nonce,sub:id,
   email:id+'@school.invalid',hd:'school.invalid',email_verified:true,exp:Math.ceil(Date.now()/1000)+300}
  const sign=await post('login',{credential:'test-credential'},nonce.headers.getSetCookie()[0].split(';')[0])
  const session=sign.headers.getSetCookie()[0].split(';')[0]
  if(id==='learner'){
   const linked=await post('register',{name:directory[0].members[0].name},session)
   check((await linked.json()).role==='student','student mapping')
  }
  return session
 }
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true})
 const attempted=[],errors=[]
 let cookie=await authenticated('learner')
 try{
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url())
   if(url.protocol==='blob:'||url.protocol==='data:')return route.continue()
   if(url.origin!==origin){
    attempted.push(url.protocol)
    return route.abort()
   }
   if(url.pathname.startsWith('/api/')||url.pathname==='/state.json'){
    const result=await service.handle(new Request(url,{method:req.method(),body:req.postData()||undefined,
     headers:{...req.headers(),cookie}}))
    return route.fulfill({body:await result.text(),contentType:'application/json',status:result.status})
   }
   const file=url.pathname==='/'?'index.html':url.pathname.slice(1)
   if(!/^[a-z0-9-]+\.(?:css|svg|js|html)$/.test(file))return route.fulfill({status:404})
   if(file==='directory.js')return route.fulfill({contentType:'text/javascript',body:'window.qudsDirectory='+JSON.stringify(directory)})
   const local=path.resolve(__dirname,'../dist',file)
   if(file==='index.html')return route.fulfill({contentType:'text/html; charset=utf-8',
     body:fs.readFileSync(local,'utf8').replace('<head>','<head><meta name="quds-service" content="v3">')})
   await route.fulfill({path:local})
  })
  const p=await context.newPage()
  p.setDefaultTimeout(10000)
  p.on('dialog',dialog=>dialog.accept())
  p.on('pageerror',e=>errors.push(e.name))
  await p.goto(origin+'/#task')
  await p.waitForSelector('#personal h3')
  check((await p.textContent('#personal')).includes('بانتظار الرصد'),'no synthetic grades displayed')
  check(await p.locator('[data-prompt]:enabled').count()===1,'linked tools')
  check((await p.getAttribute('.primary-actions a[href^="https"]','href'))==='https://gemini.google.com/','blank AI destination')
  check(!(await p.textContent('.prompt')).includes('عضو تجريبي'),'no names in prompt')
  await p.click('.primary-actions [href="#lab"]')
  await p.waitForSelector('[data-submit-project]')
  check(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),'lab viewport')
  await p.click('[data-example]')
  await p.click('[data-run]')
  const frame=p.frameLocator('[data-preview] iframe').frameLocator('iframe')
  await frame.locator('button').click()
  check(await frame.locator('#count').textContent()==='1','live isolated script')
  await p.click('[data-stop]')
  check(await p.locator('[data-preview] iframe').count()===0,'preview removed')
  phase('opaque origin preview')
  const source='<p id="result">pending</p><script>let blocked=0;try{parent.document.body.childNodes}catch(e){blocked++}try{top.document.body.childNodes}catch(e){blocked++}try{localStorage.length}catch(e){blocked++}document.getElementById("result").textContent=String(blocked)</script>'
  await p.fill('[data-code]','')
  await p.setInputFiles('[data-file]',{name:'index.html',mimeType:'text/html',buffer:Buffer.from(source)})
  await p.waitForFunction(()=>document.querySelector('[data-code]').value.length>100)
  await p.click('[data-run]')
  await frame.locator('#result').waitFor()
  check(await frame.locator('#result').textContent()==='3','parent, top and storage blocked')
  check(await p.getAttribute('[data-preview] iframe','sandbox')==='allow-scripts','sandbox outer')
  check(await p.frameLocator('[data-preview] iframe').locator('iframe').getAttribute('sandbox')==='allow-scripts','sandbox inner')
  const [tab]=await Promise.all([context.waitForEvent('page',{timeout:10000}),p.click('[data-expand]')])
  phase('standalone wrapper')
  tab.setDefaultTimeout(8000)
  await tab.waitForSelector('iframe')
  check(tab.url().startsWith('blob:'),'standalone wrapper')
  check(await tab.locator('iframe').getAttribute('sandbox')==='allow-scripts','standalone sandbox')
  check(await tab.frameLocator('iframe').locator('#result').textContent()==='3','standalone denied access')
  check(await tab.evaluate(()=>window.opener===null),'no opener')
  await tab.close()
  phase('HTML download')
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('[data-save]')])
  check(file.suggestedFilename()==='index.html','save filename')
  check(fs.readFileSync(await file.path(),'utf8')===source,'unaltered HTML')
  await file.delete()
  await p.locator('[data-list] input').first().check()
  const draft=new URL(await p.getAttribute('[data-whatsapp]','href'))
  check(draft.origin==='https://wa.me'&&/^\/9665\d{8}$/.test(draft.pathname),'draft destination')
  check(!draft.searchParams.get('text').includes('عضو تجريبي')&&!draft.searchParams.get('text').includes('<script>'),'minimal message')
  check(draft.searchParams.get('text')===await p.textContent('[data-report]'),'preview matches')
  phase('verified team submit')
  await p.click('[data-submit-project]')
  await p.waitForSelector('[data-remove-project]:enabled')
  await p.reload()
  await p.waitForSelector('[data-remove-project]:enabled')
  check(await p.locator('[data-list] input').first().isChecked(),'draft survives reload')
  await p.click('#nav a[href="#task"]')
  await p.waitForSelector('#personal li')
  check(await p.locator('#personal li').count()===1,'own activity')
  await p.click('#nav a[href="#home"]')
  await p.click('[data-member="2"]')
  await p.waitForSelector('.profile')
  check(await p.locator('#personal').count()===0&&await p.locator('.primary-actions :disabled').count()===3,'other card public only')
  phase('teacher approvals and history')
  cookie=await authenticated('teacher')
  await p.goto(origin+'/?teacher#teacher')
  await p.waitForSelector('#audit')
  await p.click('#history')
  await p.waitForSelector('#logs button')
  await p.locator('#logs button').last().click()
  const review=p.frameLocator('#logs iframe').frameLocator('iframe')
  check(await review.locator('#result').textContent()==='3','teacher preview isolated')
  await p.click('#permissions')
  await p.waitForSelector('#logs button')
  await p.click('#logs button')
  await p.waitForFunction(()=>document.querySelector('#logs').textContent.includes('قراءة فقط'))
  await p.click('#audit')
  await p.waitForFunction(()=>document.querySelector('#logs').textContent.includes('revoke'))
  check((await p.textContent('#logs')).includes('save'),'teacher sees changes')
  check(attempted.length===0,'no external drafts or identity traffic')
  check(errors.length===0,'no private page errors')
 }finally{verify.mock.restore();await context.close();service.close()}
}
