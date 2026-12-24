'use strict'
// Run against the same entry URL students receive. Never log names or HTML.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')

const appUrl=process.env.PORTAL_URL||'https://quds-preview.test/'
const preview=new URL(appUrl).hostname==='quds-preview.test'
const browsers={chromium,webkit}
const endpoint='https://ctffoxgbncavejqjqisj.supabase.co/functions/v1/quds-submit'
const crypto=require('node:crypto')

// Synthetic project only in intercepted local preview. Never exercise login
// or any authenticated operation against a production URL in this test.
function rehearsal(){
 const proof=Array.from(crypto.randomBytes(20),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('').match(/.{4}/g).join('-')
 const headers={'access-control-allow-origin':'https://quds-preview.test','access-control-allow-methods':'POST,OPTIONS','access-control-allow-headers':'content-type,x-quds-session'}
 const gate={ready:false,proof,errors:0,items:[],writes:0}
 let auth='',attempt,until
 gate.route=async route=>{
  const req=route.request()
  const reply=(json,status=200)=>route.fulfill({status,headers,json})
  if(req.method()==='OPTIONS')return route.fulfill({headers,status:204})
  const {action,data}=req.postDataJSON()
  const h=req.headers()
  if(h.cookie||h.referer||h.authorization||h.apikey||('team' in data)||('teamId' in data))gate.errors++
  if(action==='status')return reply({ready:gate.ready,version:1})
  if(!gate.ready){gate.errors++;return reply({},403)}
  if(action==='login'){
   if(data.code!==proof||h['x-quds-session']||Object.keys(data).length!==1)return reply({},403)
   auth=crypto.randomUUID();until=Date.now()+120000
   return reply({session:auth,team:3,until,items:gate.items})
  }
  if(!auth||h['x-quds-session']!==auth){gate.errors++;return reply({},401)}
  if(action==='logout'){auth='';return reply({ok:true})}
  if(action==='overview')return reply({team:3,until:gate.shorten?Date.now()+500:until,items:gate.items})
  if(action==='submit'){
   if(Object.keys(data).sort().join()!=='base,html,idea,request,url'||data.base!==0||!data.request||!data.html||!data.url||!data.idea)gate.errors++
   if(!gate.writes++){
    attempt=data.request
    gate.items.push({receipt:crypto.randomUUID(),team:3,version:1,idea:data.idea,url:data.url,bytes:Buffer.byteLength(data.html),created:new Date().toISOString(),confirmed:null})
    return reply({},503)
   }
   if(data.request!==attempt)gate.errors++
   return reply({ticket:gate.items[0],replay:true})
  }
  gate.errors++;return reply({},400)
 }
 return gate
}


async function verify(name,type){
 const exe=process.env[name.toUpperCase()+'_PATH']
 const proxyUrl=process.env.QUDS_BROWSER_HOME&&!preview&&name==='chromium'&&new URL(process.env.HTTPS_PROXY||process.env.https_proxy)
 const scopedLaunch=proxyUrl?{env:{...process.env,HOME:process.env.QUDS_BROWSER_HOME},proxy:{server:proxyUrl.origin,...(proxyUrl.username?{username:decodeURIComponent(proxyUrl.username),password:decodeURIComponent(proxyUrl.password)}:{})}}:{}
 const browser=await type.launch({headless:true,...scopedLaunch,...(exe?{executablePath:exe}:{}),...(name==='chromium'?{args:['--disable-gpu']}:{} )})
 const results={name,version:browser.version(),url:appUrl,widths:[],failures:[],checks:0}
 let phase='launch'
 const check=(ok,s)=>{++results.checks;assert.ok(ok,s)}
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'ar-SA',timezoneId:'Asia/Riyadh',acceptDownloads:true})
  const gate=preview?rehearsal():null
  if(preview){
   // Only in offline preview. Production mode uses real network requests.
   await context.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.href===endpoint)return gate.route(route)
    if(url.origin!==new URL(appUrl).origin)return route.abort()
    // WebKit also routes local Blob documents. Keep the sandboxed wrapper intact.
    if(url.protocol==='blob:')return route.continue()
    const pathname=url.pathname.replace(/\/$/,'/index.html')
    if(!/^\/(?:apps\/team-\d+\/)?[A-Za-z0-9.-]+\.(?:html|svg|js|css|json)$/.test(pathname))return route.fulfill({status:404})
    const file=path.join(__dirname,'../dist',pathname)
    if(process.env.QUDS_WIDE_TEST&&pathname==='/v3.css')return route.fulfill({
     contentType:'text/css',body:require('node:fs').readFileSync(file,'utf8')+'\nhtml{font-family:"DejaVu Sans",sans-serif!important}'
    })
    await route.fulfill({path:file})
   })
  }
  context.setDefaultTimeout(preview?10000:20000)
  const p=await context.newPage()
  p.setDefaultTimeout(preview?10000:20000)
  p.setDefaultNavigationTimeout(preview?15000:45000)
  const offsite=new Set(),problems=[],requests=[]
  p.on('pageerror',e=>problems.push(e.name))
  p.on('console',m=>{
    if(m.type()!=='error')return
    // The intercepted first submit deliberately records a server 503.
    if(preview&&gate.writes&&m.location().url===endpoint&&m.text().includes('503'))return
    problems.push('console error')
  })
  p.on('request',r=>{
   if(!/^https?:/.test(r.url()))return
   if(r.url()===endpoint){
    if(r.method()==='OPTIONS')return
    if(r.method()!=='POST'||(!preview&&r.postData()!==JSON.stringify({action:'status',data:{}})))offsite.add('unexpected access')
    return
   }
   if(new URL(r.url()).origin!==new URL(appUrl).origin)offsite.add('unexpected')
   requests.push([r.method(),new URL(r.url()).pathname,new URL(r.url()).search])
  })
  const widths=async label=>{
    await p.evaluate(async()=>{
      await document.fonts.ready
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))
    })
    const dims=await p.evaluate(()=>({
      width:innerWidth,height:innerHeight,
      overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,
      small:[...document.querySelectorAll('input,select,textarea')].some(el=>parseFloat(getComputedStyle(el).fontSize)<16),
      clip:getComputedStyle(document.body).overflowX
    }))
    if(dims.overflow){
      const boxes=await p.evaluate(()=>[...document.querySelectorAll('body *')].flatMap(e=>{
        const r=e.getBoundingClientRect()
        return r.left < -0.5 || r.right > innerWidth+0.5 ? [[e.localName,e.id,Math.round(r.left),Math.round(r.right)]] : []
      }).slice(0,8))
      assert.fail('overflow '+label+' '+JSON.stringify({dims,boxes}))
    }
    check(dims.overflow===0,'zero horizontal overflow')
    check(!dims.small,'small field '+label)
    check(dims.clip==='clip','clip '+label)
    if(label==='home'&&results.widths.length<5)results.widths.push([dims.width,dims.height,dims.overflow])
  }
  const shot=async id=>{if(preview&&process.env.QA_DIR)await p.screenshot({path:path.join(process.env.QA_DIR,name+'-'+id+'.png')})}
  const open=async id=>{
   const el=p.locator(id)
   if(!(await el.evaluate(e=>e.open)))await el.locator(':scope > summary').click()
   check(await el.evaluate(e=>e.open),'disclosure opened')
  }
  phase='public entry'
  const res=await p.goto(appUrl,{waitUntil:'load'})
  check(res?.ok(),'public HTTP response')
  check(await p.locator('body[data-edition="focus-4"]').count()===1,'published release')
  await p.waitForSelector('#project-door:is([data-gate=ready],[data-gate=closed],[data-gate=offline])')
  const ready=await p.locator('#project-door').getAttribute('data-gate')==='ready'
  check(!preview||!ready,'closed preview')
  check(await p.locator('html').getAttribute('dir')==='rtl','RTL')
  check((await p.locator('#nav a').allTextContents()).join('|')==='مهمتي|استكشف','two destinations')
  check(await p.locator('nav').count()===1,'one nav')
  check(await p.locator('[disabled],input[type=password]:not(#project-code),input[type=email],[data-member],[href="#teacher"]').count()===0,'honest front door')
  check(await p.locator('#project-code[type=password]').count()===(ready?1:0),'login requires positive server status')
  check(ready||(await p.innerText('body')).includes('التسليم لم يُفتح بعد')||(await p.innerText('body')).includes('تعذّر التحقق من التسليم'),'no unsupported claims')
  check(!await p.locator('[data-submit]').count(),'no submit before login')
  check(!/تسجيل دخول|سلّم مشروعك|ChatGPT|Google|دخول المعلم/.test(await p.innerText('body')),'no inactive service')
  check(await p.locator('#team option').count()===13,'team choices')
  check(requests.some(([method,url,q])=>method==='GET'&&url.endsWith('/state.json')&&/^\?t=\d+$/.test(q)),'fresh state')
  await widths('home')
  await shot('home')
  for (const [width,height] of [[320,720],[360,800],[1280,850],[390,844]]) {
   await p.setViewportSize({width,height});await widths('home')
   if(width===320)await shot('narrow')
   if(width<=390){
    const controls=await p.locator('.mast-row').evaluate(el=>[...el.querySelectorAll('.school,nav a')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().left>=0&&e.getBoundingClientRect().right<=innerWidth))
    check(controls,'fit school and navigation at '+width)
    if(preview){
     const style=await p.addStyleTag({content:'html{font-family:"DejaVu Sans",sans-serif!important}'})
     await widths('alternate Arabic font')
     await style.evaluate(el=>el.remove())
    }
   }
  }
  phase='team and role'
  await p.selectOption('#team','1')
  await p.selectOption('#role','2')
  await p.waitForFunction(()=>document.querySelector('[data-progress]')?.textContent.includes('من 3'))
  await widths('task');await shot('task')
  check((await p.innerText('h1')).includes('قدراتي اليوم'),'project title')
  await open('#steps');check(await p.locator('.tasks li').count()>1,'features')
  await p.locator('#advanced').check()
  check(await p.locator('#stretch').isVisible(),'challenge')
  await p.reload();await p.waitForSelector('#role')
  check(await p.inputValue('#role')==='2'&&await p.inputValue('#team')==='1','restored selection')
  await p.setViewportSize({width:320,height:720})
  for(let team=1;team<=12;team++){
   await p.selectOption('#team',''+team)
   check(await p.locator('#role option').count()===(team===6?5:6),'role count')
   await widths('team '+team)
   const title=await p.locator('#team').evaluate(el=>el.selectedOptions[0].textContent.split(' · ')[1])
   check((await p.innerText('h1')).trim()===title,'full project title '+team)
   if(preview){
    const style=await p.addStyleTag({content:'html{font-family:"DejaVu Sans",sans-serif!important;font-size:18px!important}'})
    await widths('wide team '+team)
    if(team===10)await shot('long-title')
    await style.evaluate(el=>el.remove())
   }
  }
  await p.selectOption('#team','1')
  phase='local preview'
  await open('#preview')
  await p.locator('[data-editor]').fill('<!doctype html><body><h1>QA</h1><button onclick="this.textContent=42">Test</button></body>')
  await p.setViewportSize({width:320,height:380})
  await widths('keyboard')
  check(await p.locator('#nav').evaluate(el=>getComputedStyle(el).position==='static'),'keyboard safe')
  await p.setViewportSize({width:390,height:844})
  await p.locator('[data-run]').click()
  const outer=p.locator('[data-screen] iframe'),inner=p.frameLocator('[data-screen] iframe').locator('iframe')
  await inner.waitFor()
  for(const frame of [outer,inner])check(await frame.getAttribute('sandbox')==='allow-scripts','opaque preview')
  const inside=p.frameLocator('[data-screen] iframe').frameLocator('iframe')
  await inside.locator('button').click()
  check(await inside.locator('button').textContent()==='42','isolated app runs')
  const [popup]=await Promise.all([context.waitForEvent('page'),p.locator('[data-expand]').click()])
  await popup.locator('iframe').waitFor()
  check(await popup.locator('iframe').getAttribute('sandbox')==='allow-scripts','separate window isolation')
  check(await popup.frameLocator('iframe').locator('h1').textContent()==='QA','independent viewer')
  await popup.close()
  const [download]=await Promise.all([p.waitForEvent('download'),p.locator('[data-save]').click()])
  check(download.suggestedFilename()==='index.html','save file')
  await p.locator('[data-stop]').click()
  check(await outer.count()===0,'stop')
  await p.selectOption('#team','2')
  check(await p.inputValue('[data-editor]')==='','local editor separated')
  await p.selectOption('#team','1')
  check((await p.inputValue('[data-editor]')).includes('QA'),'session draft recovered')
  phase='prepare team draft'
  if(preview)check((await p.innerText('.signal')).includes('عند فتحه ستدخل برمز مشروعك فقط'),'code not requested before opening')
  await open('#preview');await open('#kit')
  const idea='فكرة مشروع تجريبية',url='https://example.invalid/project',html='<html><body>محتوى تجريبي</body></html>'
  const kit={format:'quds-project-v1',team:1,idea,url,html}
  const current=()=>p.evaluate(()=>['idea','url','editor'].map(k=>document.querySelector('[data-'+k+']').value))
  const matches=async expected=>JSON.stringify(await current())===JSON.stringify(expected)
  await p.fill('[data-editor]',html)
  await p.fill('[data-idea]',idea)
  await p.fill('[data-url]',url)
  await widths('kit')
  await p.setViewportSize({width:320,height:380})
  await widths('kit keyboard')
  await p.setViewportSize({width:320,height:720})
  await widths('kit narrow')
  await p.setViewportSize({width:390,height:844})
  await shot('kit')
  const [draftDownload]=await Promise.all([p.waitForEvent('download'),p.locator('[data-export-kit]').click()])
  check(draftDownload.suggestedFilename()==='quds-team-1.json','draft filename')
  const payload=require('node:fs').readFileSync(await draftDownload.path())
  check(JSON.stringify(JSON.parse(payload.toString('utf8')))===JSON.stringify(kit),'only transport fields in JSON')
  check(!await p.evaluate(samples=>[localStorage,sessionStorage].some(s=>samples.some(x=>JSON.stringify(s).includes(x))),[idea,url,html]),'no persistent content')
  phase='draft isolation and recovery'
  const imported=async(buffer,expectedText)=>{
    await p.locator('[data-kit-file]').setInputFiles({name:'draft.json',mimeType:'application/json',buffer})
    await p.waitForFunction(text=>document.querySelector('[data-kit-state]').textContent.includes(text),expectedText)
    check(await p.locator('#preview[open] #kit[open]').count()===1,'kit remains available')
  }
  await p.selectOption('#team','2');await open('#preview');await open('#kit')
  check(await matches(['','','']),'draft separated')
  await imported(payload,'فريقًا آخر')
  check(await matches(['','','']),'different team import rejected')
  await p.selectOption('#team','1');await open('#preview');await open('#kit')
  check(await matches([idea,url,html]),'tab memory per team')
  await p.reload();await p.waitForSelector('#preview');await open('#preview');await open('#kit')
  check(await matches(['','','']),'no draft persisted across reload')
  const start=requests.length
  await imported(payload,'استُعيدت')
  check(await matches([idea,url,html]),'JSON roundtrip after reload')
  for(const [patch,reason] of [
    [{extra:true},'حزمة مشروع صالحة'],[{idea:'ت'.repeat(801)},'800 حرف'],
    [{url:'https://example.invalid/path?token=test'},'HTTPS مباشر'],[{html:'<p>'+('x'.repeat(1024*1024))},'1 ميغابايت'],
    [{url:'http://example.invalid/path'},'HTTPS مباشر'],[{html:'not markup'},'كود HTML']
  ]){
   await imported(Buffer.from(JSON.stringify({...kit,...patch})),reason)
   check(await matches([idea,url,html]),'rejected input preserves draft')
  }
  const markup='<script>document.body.setAttribute("data-injected","yes")</script>'
  p.once('dialog',d=>d.accept())
  await imported(Buffer.from(JSON.stringify({...kit,html:markup})),'استُعيدت')
  check(await matches([idea,url,markup])&&await p.locator('[data-screen] iframe,body[data-injected]').count()===0,'import does not execute HTML')
  check(requests.slice(start).every(([method,file])=>method==='GET'&&file.endsWith('/state.json')),'no draft requests')
  phase='explore'
  await p.locator('#nav [href="#apps"]').click()
  await p.waitForSelector('.listing')
  await widths('explore')
  check(await p.locator('.listing').count()===12,'12 public projects')
  await p.selectOption('#section','2');check(await p.locator('.listing').count()===6,'section')
  await p.selectOption('#section','0')
  await p.locator('[data-share="1"]').click()
  check(await p.locator('#modal .qr svg').count()===1,'local QR')
  check((await p.inputValue('#modal .url'))===new URL('apps/team-1/',appUrl).href,'QR first project link')
  await p.locator('[data-close]').click()
  await open('#cup-panel');await p.waitForSelector('.board')
  check(await p.locator('.board [data-progress]').count()===12,'public aggregate progress')
  await p.setViewportSize({width:320,height:720});await widths('cup')
  await p.locator('#cup-panel summary').click()
  await p.setViewportSize({width:390,height:844});await shot('explore')
  phase='old anchors'
  for(const [hash,sel] of [['home','#team'],['task','#role'],['guide','#calendar[open]'],['lab','#preview[open]'],['cup','#cup-panel[open]'],['apps','.listing'],['team-12','#role'],['teacher','.signal'],['account','.signal']]){
   await p.goto(appUrl+'#'+hash)
   await p.waitForSelector(sel)
   await widths(hash)
   if(hash==='team-12')check(await p.inputValue('#team')==='12','deep link')
   check(await p.locator('#teach,[data-member],a[href*="chatgpt"],input[type=password]:not(#project-code),[data-submit]').count()===0,'public only')
  }
  phase='project URLs'
  for(let team=1;team<=12;team++){
   const page=await p.goto(new URL('apps/team-'+team+'/',appUrl).href)
   check(page?.ok(),'project HTTP')
   check(await p.locator('a[href$="#team-'+team+'"]').count()===1,'route to team')
   await widths('project')
  }
  if(preview){
   phase='isolated project login'
   gate.ready=true
   await p.goto(appUrl);await p.waitForSelector('#project-code')
   await p.setViewportSize({width:320,height:720});await widths('project-code')
   await p.selectOption('#team','1')
   const signIn=async()=>{
    await p.fill('#project-code',gate.proof)
    await p.locator('[data-login]').click()
    await p.waitForSelector('[data-submit]')
    check(await p.isDisabled('#team')&&await p.inputValue('#team')==='3','server team only')
    check(!await p.locator('#project-code').count(),'cleared sign-in')
   }
   await signIn();await widths('project active')
   await p.goto(appUrl+'#team-4')
   await p.waitForSelector('[data-submit]')
   check(await p.inputValue('#team')==='3','hash cannot change authorized project')
   await p.setViewportSize({width:390,height:844});await widths('project active regular')
   await p.fill('[data-idea]',idea)
   await p.fill('[data-url]',url)
   await p.locator('[data-file]').setInputFiles({name:'sample.html',mimeType:'text/html',buffer:Buffer.from(html)})
   await p.waitForFunction(()=>!!document.querySelector('[data-editor]').value)
   check(gate.writes===0,'no automatic submission')
   phase='server response lost'
   const send=async()=>{
    p.once('dialog',d=>d.accept())
    await p.locator('[data-submit]').click()
   }
   await send()
   await p.waitForFunction(()=>document.querySelector('[data-send-state]').textContent.includes('لم يتأكد'))
   check(await p.locator('[data-receipt]').count()===0,'no local receipt')
   await send()
   await p.waitForSelector('[data-receipt]')
   check(await p.innerText('[data-receipt]')===gate.items[0].receipt&&gate.writes===2,'same request recovered')
   await widths('receipt')
   phase='new session and teacher confirmation'
   await p.locator('[data-logout]').click();await p.waitForSelector('#project-code')
   check(await p.locator('[data-receipt],[data-submit]').count()===0,'logout hides room')
   gate.items[0].confirmed=new Date().toISOString()
   await signIn();await p.waitForSelector('[data-receipt]')
   check(await matches(['','','']),'cleared after exit')
   check((await p.innerText('[data-confirmed]')).includes('أكّد')&&await p.innerText('[data-receipt]')===gate.items[0].receipt,'recovered server receipt')
   await p.setViewportSize({width:320,height:720});await widths('receipt narrow')
   gate.shorten=true
   await p.locator('[data-overview]').click()
   await p.waitForSelector('#project-code')
   check(!await p.locator('[data-submit],[data-receipt]').count(),'expiration')
   check(!gate.errors&&gate.items.length===1,'isolated contract')
  }
  check(!problems.length,'browser errors '+problems.length)
  check(!offsite.size&&!requests.some(([method])=>method!=='GET'),'public reads only')
  check(!requests.some(([,file])=>/\/(?:access|teacher|scores)\.js$/.test(file)),'no staff dependencies in visitor UI')
  console.log('PASS',JSON.stringify(results))
 }catch(err){console.error('FAIL',name,phase,err.name,err.message.split('\n')[0].slice(0,145));process.exitCode=1}
 finally{await browser.close()}
}
;(async()=>{
 for(const [name,type] of Object.entries(browsers))if(!process.env.ENGINE||process.env.ENGINE===name)await verify(name,type)
})().catch(e=>{console.error('Browser setup failed',e.name,e.message.split('\n')[0].slice(0,120));process.exitCode=1})
