'use strict'
// Run against the same entry URL students receive. Never log names or HTML.
const {chromium,webkit}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const appUrl=process.env.PORTAL_URL||'https://quds-preview.test/'
const preview=new URL(appUrl).hostname==='quds-preview.test'
const browsers={chromium,webkit}
const source=require('../dist/public.js')
const button=(p,s)=>p.locator(s).first().click()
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
  if(preview){
   // Only in offline preview. Production mode uses real network requests.
   await context.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin!==new URL(appUrl).origin)return route.abort()
    const pathname=url.pathname.replace(/\/$/,'/index.html')
    if(!/^\/(?:apps\/team-\d+\/)?[A-Za-z0-9.-]+\.(?:html|svg|js|css|json)$/.test(pathname))return route.fulfill({status:404})
    await route.fulfill({path:path.join(__dirname,'../dist',pathname)})
   })
  }
  const p=await context.newPage()
  p.setDefaultTimeout(preview?10000:20000)
  p.setDefaultNavigationTimeout(preview?15000:45000)
  const offsite=new Set(),problems=[],requests=[]
  p.on('pageerror',e=>problems.push(e.name))
  p.on('console',m=>{if(m.type()==='error')problems.push('console error')})
  p.on('request',r=>{
   if(!/^https?:/.test(r.url()))return
   if(new URL(r.url()).origin!==new URL(appUrl).origin)offsite.add('unexpected')
   requests.push([r.method(),new URL(r.url()).pathname,new URL(r.url()).search])
  })
  const widths=async label=>{
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const dims=await p.evaluate(()=>({
      width:innerWidth,height:innerHeight,
      overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,
      small:[...document.querySelectorAll('input,select,textarea')].some(el=>parseFloat(getComputedStyle(el).fontSize)<16),
      clip:getComputedStyle(document.body).overflowX
    }))
    check(dims.overflow===0,'overflow '+label+' '+dims.overflow)
    check(!dims.small,'small field '+label)
    check(dims.clip==='clip','clip '+label)
    if(label==='home')results.widths.push([dims.width,dims.height,dims.overflow])
  }
  phase='home'
  await p.goto(appUrl+'#home',{waitUntil:'load'})
  await p.waitForSelector('[data-member]')
  await p.waitForSelector('[data-progress] .segments')
  check(await p.locator('[data-member]').count()===29,'section one')
  check(await p.locator('.all-team-grid a').count()===12,'all progress')
  check(await p.locator('[data-group]').count()===6,'teams one')
  check(await p.locator('meta[name=robots]').getAttribute('content').then(c=>c.includes('noindex')),'meta')
  check(await p.locator('input[type=password]').count()===0,'no credentials on home')
  check(requests.some(([method,url,q])=>method==='GET'&&url.endsWith('/state.json')&&/^\?t=\d+$/.test(q)),'fresh state')
  const values=await p.evaluate(()=>window.qudsDirectory.flatMap(g=>g.members.map(x=>x.name)))
  check(values.length===59&&new Set(values).size===59,'unique roster')
  check(await p.evaluate(()=>document.querySelectorAll('.three div').length===3),'summary')
  for(const [width,height] of [[390,844],[320,750],[360,780],[1280,850],[390,844]]){
   await p.setViewportSize({width,height})
   await widths('home')
  }
  if(preview&&process.env.QUDS_LAYOUT){
   await p.screenshot({path:path.resolve(process.env.QUDS_LAYOUT,name+'-home.png'),mask:[p.locator('[data-member] b')]})
  }
  phase='search'
  await button(p,'[data-section="2"]')
  check(await p.locator('[data-member]').count()===30,'section two')
  check(await p.locator('[data-group]').count()===6,'teams two')
  check(await p.locator('#results .segments').count()===6,'team progress after changing sections')
  const text=await p.locator('[data-member] b').first().textContent()
  await p.locator('#search').fill(text.replace(/أ|إ|آ/g,'ا').replace(/ /g,'   '))
  check(await p.locator('[data-member]').count()===1,'normalized search')
  check(await p.locator('#results .segments').count()===1,'matching progress')
  const interaction=await p.evaluate(()=>performance.now())
  await button(p,'[data-member]')
  await p.waitForSelector('.profile')
  results.cardMs=Math.round(await p.evaluate(()=>performance.now())-interaction)
  check(await p.locator('.identity h2').textContent()===text,'profile')
  check(await p.locator('.primary-actions>*').count()===3,'three actions')
  await widths('profile')
  await button(p,'[data-path="1"]')
  check(await p.locator('.path-text').textContent().then(t=>t.includes('التحدّي')),'challenge')
  await button(p,'[data-path="0"]')
  check(await p.locator('.primary-actions button:disabled').count()===3,'read only for unlinked')
  check(await p.locator('#personal').count()===0,'no private results')
  const prompt=await p.locator('.prompt').textContent()
  check(!values.some(n=>prompt.includes(n))&&!/05\d{8}|9665\d{8}/.test(prompt),'anonymous prompt')
  phase='blocked actions'
  await button(p,'#nav a[href="#lab"]');await p.waitForSelector('.locked-work')
  check(await p.locator('[data-code],input[type=file],iframe').count()===0,'guest lab gate')
  await button(p,'#teach');await p.waitForSelector('[data-report="2"]:enabled')
  check(await p.locator('#edit,#logs,#unlock,#private-file,input[type=password]').count()===0,'no teacher data')
  await widths('teacher')
  phase='cup'
  await button(p,'#nav a[href="#cup"]');await p.waitForSelector('.cup .progress')
  check(await p.locator('.cup .progress').count()===12,'cup tracks 12 teams')
  const teamText=await p.locator('#standings').textContent()
  check(!values.some(n=>teamText.includes(n)),'cup anonymized')
  await widths('cup')
  phase='store'
  await button(p,'#nav a[href="#apps"]');await p.waitForSelector('.app-card')
  check(await p.locator('.app-card').count()===12,'twelve projects')
  await button(p,'[data-filter="1"]')
  check(await p.locator('.app-card').count()===6,'filter one')
  await button(p,'[data-filter="2"]')
  check(await p.locator('.app-card').count()===6,'filter two')
  await button(p,'[data-filter="0"]')
  await widths('store')
  const links=await p.locator('.app-card a').evaluateAll(as=>as.map(a=>a.href))
  for(let i=1;i<=12;i++){
   phase='qr '+i
   await button(p,`[data-share="${i}"]`)
   await p.waitForSelector('#modal svg[role=img]')
   const url=await p.locator('.url').inputValue()
   check(url===new URL(`apps/team-${i}/`,appUrl).href,'QR route')
   await button(p,'[data-close]')
  }
  for(let i=0;i<links.length;i++){
   phase='route '+(i+1)
   const r=await p.goto(new URL('.',links[i]).href)
   check(r.ok(),'project HTTP')
   check(await p.locator('h1').count()===1,'project title')
   check(await p.locator('.poster .pill').count()===1,'placeholder only')
   await widths('project '+i)
  }
  phase='return to team'
  await button(p,'.poster a.main');await p.waitForSelector('[data-group="12"]')
  check(await p.locator('[data-member]').count()===30,'return path')
  check(offsite.size===0,'no third-party requests')
  check(requests.every(r=>r[0]==='GET'),'public read only')
  check(problems.length===0,'unhandled errors: '+problems.join(','))
  check(results.cardMs<15000,'profile timing')
  if(preview&&process.env.QUDS_PRIVATE_TEST==='1')await privateTests(context,check,phaseName=>phase=phaseName)
 }catch(e){
  results.failures.push(phase+' '+e.name+' '+(e.name==='AssertionError'?e.message:e.message.split('\n')[0].replace(/[\u0600-\u06ff]/g,'*').slice(0,180)))
  process.exitCode=1
 }finally{await browser.close()}
 console.log(JSON.stringify(results))
}
async function privateTests(context,check,phase){
 const fs=require('node:fs')
 const Q=require('../dist/scores.js')
 const browser=context.browser()
 const local=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true})
 // All offline page operations are kept off the network.
 await local.route(/^https?:\/\//,r=>r.abort())
 const p=await local.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.name))
 p.on('dialog',dialog=>dialog.accept())
 p.setDefaultTimeout(10000)
 phase('local book')
 await p.goto(pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href+'#teacher')
 await p.waitForSelector('#unlock')
 const key=require('node:crypto').randomUUID()
 const unlock=async first=>{
  await p.fill('#unlock',key)
  if(first)await p.fill('#again',key)
  await button(p,'#access button')
  await p.waitForSelector('#gs')
 }
 await unlock(true)
 const waitSaved=async()=>p.waitForFunction(()=>document.querySelector('#record-status')?.textContent==='محفوظ محليًا')
 const download=async sel=>{
  const [file]=await Promise.all([p.waitForEvent('download'),button(p,sel)])
  const data=await fs.promises.readFile(await file.path())
  await file.delete()
  return data
 }
 await waitSaved()
 const useFile=async buffer=>p.setInputFiles('#private-file',{name:'private.json',mimeType:'application/json',buffer})
 if(process.env.QUDS_V2_FILE){
  phase('private V2 compatibility')
  const sourcePath=fs.realpathSync(process.env.QUDS_V2_FILE)
  check(!sourcePath.startsWith(path.resolve(__dirname,'..')+path.sep),'original must remain external')
  await useFile(fs.readFileSync(sourcePath))
  await p.waitForFunction(()=>document.querySelector('#toast')?.textContent.includes('الاستيراد'))
  await waitSaved()
 }
 phase('local marking')
 check(await p.locator('[data-full]').count()===5,'five members')
 check(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),'teacher overflow')
 check(await p.evaluate(()=>[...document.querySelectorAll('input,select')].every(e=>parseFloat(getComputedStyle(e).fontSize)>=16)),'teacher inputs')
 await p.selectOption('#team','5')
 check(await p.locator('[data-full]').count()===4,'four-member team')
 await p.selectOption('#section','2')
 check(await p.locator('#team').inputValue()==='6','change section')
 await p.selectOption('#section','1')
 await p.fill('input[data-student="-1"][data-part="1"]','11')
 check(await p.locator('input:invalid').count()===1,'reject over-limit grade')
 for(let i=0;i<4;i++)await p.fill('input[data-student="-1"][data-part="'+i+'"]',String(Q.max[i]))
 await button(p,'[data-full="0"]')
 check((await p.textContent('#final0')).includes('40 من 40'),'40 point total')
 await button(p,'[data-timer="0"]')
 check((await p.textContent('[data-timer="0"]')).includes('20'),'timer starts at twenty')
 await button(p,'[data-timer="1"]')
 check(await p.locator('[data-timer][aria-pressed=true]').count()===1,'one active timer')
 await p.selectOption('[data-stage="0"]',{index:2})
 await waitSaved()
 check(await p.evaluate(()=>!JSON.stringify(localStorage).includes('marks')&&
  !JSON.stringify(localStorage).includes('scores')&&Object.values(localStorage).some(v=>v.includes('ciphertext'))),'no plaintext')
 phase('CSV BOM and recovery')
 const csv=await download('#csv')
 check(csv.subarray(0,3).equals(Buffer.from([239,187,191])),'UTF-8 BOM')
 check(csv.toString('utf8').trim().split('\r\n').length===60,'CSV rows')
 const raw=await download('#backup'),book=JSON.parse(raw.toString('utf8'))
 Q.validate(book)
 check(!raw.toString('utf8').includes('"name"')&&Q.sum(book.groups[0].marks[0])===15,'anonymous backup')
 await p.fill('input[data-student="0"][data-part="0"]','0')
 await waitSaved()
 check((await p.textContent('#final0')).includes('35 من 40'),'zero respected')
 await useFile(raw)
 await p.waitForFunction(()=>document.querySelector('#final0').textContent.includes('40 من 40'))
 await waitSaved()
 const wrong=structuredClone(book);wrong.groups[0].scores[0]=6
 await useFile(Buffer.from(JSON.stringify(wrong)))
 await p.waitForSelector('#note:not([hidden])')
 check((await p.textContent('#final0')).includes('40 من 40'),'invalid import preserved book')
 await button(p,'#public-tools summary')
 await button(p,'#review')
 const cleaned=source.validate(JSON.parse((await download('#public-save')).toString('utf8')))
 check(cleaned.teams[0].steps[0]===true,'approved step')
 check(!/marks|scores|name|audit|email|@/.test(JSON.stringify(cleaned)),'safe public export')
 await button(p,'#lock')
 await p.waitForSelector('#unlock')
 check(await p.locator('#edit').count()===0,'lock removes private DOM')
 await p.reload()
 await unlock(false)
 check((await p.textContent('#final0')).includes('40 من 40'),'encrypted reload')
 check(!errors.length,'offline unhandled errors '+errors.join('|'))
 await local.close()
 phase('linked browser fixture')
 await require('./private-ui.cjs')(browser,check,phase)
}
;(async()=>{
 for(const [name,type] of Object.entries(browsers)){
  if(!process.env.ENGINE||process.env.ENGINE===name)await verify(name,type)
 }
})().catch(e=>{console.error('Browser setup failed',e.name,e.message.split('\n')[0].slice(0,120));process.exitCode=1})
