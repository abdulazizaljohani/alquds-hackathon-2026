(function teacher(){
'use strict'
const Q=window.QudsScores,P=window.QudsPublic
const $=id=>root?.querySelector('#'+id)
const bucket='alquds.2026.local.encrypted.v3'
const fmt=n=>n===null?'—':String(n)
const roles=['قائد المشروع ومخطط النظام','محلل المحتوى والفكرة','مهندس البرمجة بالذكاء الاصطناعي','مصمم واجهة الجوال (UI/UX)','مختبر الجودة وموثق العرض','قائد المشروع ومحلل المحتوى']
const questions=['كيف حوّلتم رسم التطبيق إلى مهام؟ اذكر قرارًا عدّلتموه بعد التجربة.','ما المعلومة التي راجعتها؟ كيف تأكدت من صحتها؟','اذكر أمرًا غيّر وظيفة في التطبيق واشرح طريقة اختبارها.','ماذا غيّرت ليسهل استخدام التطبيق بيد واحدة؟','كيف أعدت حدوث خطأ؟ كيف تأكدت من إصلاحه؟','كيف وزّعت المهام على أربعة أعضاء؟ ما المعلومة التي راجعتها؟']
const metadata=i=>window.qudsDirectory[i]
const title=i=>window.projects[i].title
const requireValid=ok=>{if(!ok)throw Error('تعذّر التحقق')}
function parsePrivate(data){
 if(data?.format==='quds-local-v3')return Q.validate(data)
 // V2 import is local only. Compare order before projecting the grades; ignore
 // legacy metadata and never retain any of the input's identity fields.
 const base=data?.schema==='alquds-roster-source-v1'
 requireValid(base||data?.schema==='alquds-grades-v1')
 requireValid(data.year===2026&&data.school==='ثانوية القدس'&&Array.isArray(data.teams)&&data.teams.length===12)
 const book=Q.blank()
 for(let i=0;i<12;i++){
  const expected=metadata(i),t=data.teams[i]
  requireValid(t.team===i+1&&t.section===expected.section&&t.app===title(i)&&Array.isArray(t.members)&&t.members.length===expected.members.length)
  t.members.forEach((member,j)=>{
   const m=expected.members[j]
   requireValid(member.name===m.name&&member.role===roles[m.role])
   if(base)requireValid(!Object.hasOwn(member,'scores'))
  })
  if(base)requireValid(!Object.hasOwn(t,'scores')&&!Object.hasOwn(t,'stages')&&!Object.hasOwn(t,'release'))
  else book.groups[i]={scores:t.scores,stages:t.stages,release:t.release,marks:t.members.map(m=>m.scores)}
 }
 return Q.validate(book)
}
function csv(book){
 Q.validate(book)
 const header=['الشعبة','الفريق','التطبيق','الاسم','الدور',...Q.stages,'حالة التطبيق',...Q.labels,'التطبيقات العملية من 25',...Q.individual,'المهام الأدائية والمشاركة من 15','المجموع من 40']
 const rows=book.groups.flatMap((g,i)=>g.marks.map((m,j)=>{
  const t=metadata(i),r=t.members[j]
  return [t.section,t.team,title(i),r.name,roles[r.role],...g.stages,g.release,...g.scores,Q.sum(g.scores),...m,Q.sum(m),Q.sum([...m,...g.scores])]
 }))
 const escape=cell=>{
  const value=String(cell??'')
  requireValid(!/^\s*[=+\-@]/.test(value))
  return '"'+value.replaceAll('"','""')+'"'
 }
 return '\uFEFF'+[header,...rows].map(row=>row.map(escape).join(',')).join('\r\n')+'\r\n'
}
let root=null,ui,session=null,selected=0,clock,publicView=null,epoch=0
let queue=Promise.resolve(),pending=0,failed=false,invalid=false
let activeData=()=>session.book.groups[selected]
function setMessage(text){
 if(!$('note'))return
 $('note').textContent=text
 $('note').hidden=!text
}
function refreshSummary(data,status){
 publicView=data
 if(!root||!$('sync-status'))return
 $('sync-status').textContent=status
 for(const b of root.querySelectorAll('[data-report]'))b.disabled=!data
}
function mount(host,context){
 root=host
 ui=context
 selected=0
 if(location.protocol==='file:')gate()
 else if(window.QudsAccess.active.role==='teacher')serverBook()
 else publicGuide()
}
function leave(){
 ++epoch
 clearInterval(clock)
 if(root)root.replaceChildren()
 session=null;root=null
 invalid=false
}
function gate(){
 const active=++epoch
 clearInterval(clock)
 session=null
 let saved,where
 try{
  saved=localStorage.getItem(bucket)
  where='localStorage'
  if(!saved&&sessionStorage.getItem(bucket)){saved=sessionStorage.getItem(bucket);where='sessionStorage'}
 }catch{
  where=null
 }
 const usable=where&&window.crypto?.subtle
 root.innerHTML=`<section class="teacher-panel">
  <section class="intro"><div><span class="kicker">التقنية الرقمية 3 · ثانوية القدس</span><h1>دخول المعلم</h1></div>
  <button data-share="0" class="btn outline">${ui.icon('qr')}مشاركة البوابة</button></section>
  <div class="duo entry"><article class="card">
  <h2>${saved?'فتح الرصد المحلي':'إعداد الرصد على هذا الجهاز'}</h2>
  <p>هذا قفل محلي للعرض، وليس حسابًا مدرسيًا. لكل جهاز سجلّه. لا تنتقل درجات الطلاب إلى الموقع العام.</p>
  ${usable?`<form id="access" autocomplete="off">
   <label for="unlock">${saved?'رمزك المحلي أو عبارة القفل':'اختر رمزًا محليًا أو عبارة قفل'}</label>
   <input type="password" id="unlock" name="local-lock" minlength="4" maxlength="160" required autocomplete="off" aria-describedby="lock-info">
   ${saved?'':'<label for="again">أعد الإدخال</label><input type="password" id="again" required autocomplete="off" maxlength="160">'}
   <p id="lock-info" class="meta">${saved?(where==='sessionStorage'?'السجل مؤقت في هذا التبويب. احفظ نسخة JSON قبل إغلاقه.':'محفوظ في هذا المتصفح. استخدم الجهاز والعبارة نفسيهما.'):'اختر عبارة من 10 أحرف فأكثر للحفظ المشفّر على هذا الجهاز، أو رمزًا رقميًا من 4 إلى 9 خانات لجلسة التبويب فقط. الرمز القصير سهل التخمين.'}</p>
   <button class="btn main" type="submit">${saved?'فتح لوحة المعلم':'بدء الرصد المحلي'}</button>
  </form>`:'<p class="notice">يلزم اتصال HTTPS ومتصفح يتيح التخزين والتشفير المحلي. لم تُحفظ أي بيانات.</p>'}
  <p id="note" class="notice" role="alert" hidden></p>
  </article>
  <article class="card"><h2>خطة الحصص</h2>
   ${['الأربعاء 23 · توزيع الفرق والأدوار','الأحد 27 · رصد المخطط والأدوار من 5','الثلاثاء 29 · تجربة التطبيق وعيادة الكود','الخميس 31 · ملف وفيديو دقيقة وسؤال 20 ثانية'].map(x=>`<p class="line">${x}</p>`).join('')}
   <p class="meta">للنقل من الإصدار السابق، افتح سجلًا محليًا ثم استورد نسخة JSON الخاصة. احتفظ بها بعيدًا عن مجلد النشر.</p>
  </article></div></section>`
 if(!usable)return
 $('access').onsubmit=async e=>{
  e.preventDefault()
  const submit=e.target.querySelector('button')
  if(submit.disabled)return
  const password=$('unlock').value.normalize('NFC')
  if(!saved){
   if(password!==$('again').value.normalize('NFC')){setMessage('لم يتطابق الإدخالان.');return}
   if(password.trim().length<10){
    if(!/^[0-9٠-٩]{4,9}$/.test(password)){setMessage('استخدم عبارة طويلة أو رمزًا قصيرًا من أرقام فقط.');return}
    where='sessionStorage'
   }
  }
  e.target.reset()
  submit.disabled=true
  setMessage('جارٍ فتح مساحة الرصد المحلية…')
  try{
   await queue
   if(active!==epoch)return
   if(window[where].getItem(bucket)!==saved){gate();setMessage('تغيّر السجل في تبويب آخر. افتحه من جديد.');return}
   const unlocked=await Q.open(password,saved)
   if(active!==epoch)return
   session={...unlocked,where,dirty:false}
   failed=false;invalid=false;selected=0
   dashboard()
   if(!saved)persist()
  }catch{
   if(active!==epoch)return
   setMessage('تعذّر فتح الرصد. راجع عبارة القفل أو إعدادات التخزين. بقي السجل كما هو.')
   submit.disabled=false
  }
 }
}
function persist(){
 const s=session, text=JSON.stringify(Q.validate(s.book))
 pending++
 s.dirty=true
 $('record-status').textContent='جارٍ الحفظ…'
 queue=queue.then(async()=>{
  if(s.online){
   const result=await window.QudsAccess.call('book',{base:s.revision,book:JSON.parse(text)})
   s.revision=result.revision;s.dirty=false
   if(s===session&&pending===1)$('record-status').textContent='حُفظ على الخادم الخاص'
   failed=false;return
  }
  const sealed=await Q.seal(s,text)
  const write=()=>{
   const target=window[s.where]
   if(target.getItem(bucket)!==s.stored)throw Error('conflict')
   target.setItem(bucket,sealed)
   requireValid(target.getItem(bucket)===sealed)
   s.stored=sealed
  }
  if(navigator.locks)await navigator.locks.request(bucket,write)
  else write()
  failed=false
  if(s===session&&pending===1){
   s.dirty=false
   $('record-status').textContent=s.where==='sessionStorage'?'محفوظ في التبويب':'محفوظ محليًا'
  }
 }).catch(()=>{
  failed=true
  if(s===session){
   $('record-status').textContent='لم يُحفظ'
   setMessage('تغيّر السجل أو تعذّر التخزين. صدّر نسخة JSON الآن، ثم أعد الفتح. لم تُستبدل نسخة أخرى.')
  }
 }).finally(()=>{pending--})
}
function dashboard(){
 root.innerHTML=`<section class="teacher-panel">
 <section class="intro"><div><span class="kicker">59 طالبًا · 12 فريقًا</span><h1>لوحة المعلم</h1></div>
 <div class="actions"><small id="record-status" role="status">${session.online?'محفوظ على الخادم الخاص':session.where==='sessionStorage'?'محفوظ في التبويب':'محفوظ محليًا'}</small><button id="lock" class="btn outline">قفل اللوحة</button></div></section>
 ${session.where==='sessionStorage'?'<p class="notice">هذه جلسة مؤقتة. صدّر نسخة JSON خاصة قبل إغلاق التبويب.</p>':''}
 <p id="note" class="notice" role="alert" hidden></p>
 <section class="card tools">
  <h2>الرصد الخاص</h2><p class="meta">${session.online?'الرصد محفوظ على الخادم الخاص.':'الدرجات على جهازك فقط.'} لا تنشر النسخ الخاصة. الفراغ يعني أن الرصد معلّق والصفر درجة فعلية.</p>
  <div class="actions"><button class="btn main" id="csv">تصدير CSV لنور</button>
  <button class="btn outline" id="backup">نسخة JSON خاصة</button>
  <button class="btn outline" id="restore">استيراد JSON</button>
  <input hidden type="file" id="private-file" accept=".json,application/json"></div>
  <div class="duo overview" id="overview"></div>
 </section>
 <details class="card public-tools" id="public-tools"><summary>حالة النشر وتقارير الشعبتين</summary>
  <p id="sync-status" class="meta"></p>
  <p>التقارير تنسخ آخر حالة عامة معتمدة، دون أسماء أو درجات.</p>
  <div class="actions"><button class="btn outline" data-report="1">نسخ تقرير الشعبة 1</button><button class="btn outline" data-report="2">نسخ تقرير الشعبة 2</button><button class="btn plain" data-refresh>تحديث الآن</button></div>
  <hr><h3>تجهيز تحديث عام</h3>
  <p>يشمل فقط اكتمال المحطات وحالة التطبيقات والإعلان المحدد. ${session.online?'راجع الملخص قبل اعتماد الحالة.':'تصدير محلي منفصل. لا تُنشر نسخة الرصد.'}</p>
  <label for="bulletin">الإعلان المعتمد</label>
  <select id="bulletin">${Object.entries(P.announcements).map(([value,label])=>`<option value="${value}">${label||'بلا إعلان'}</option>`).join('')}</select>
  <button class="btn outline" id="review">مراجعة التصدير العام</button>
  <div id="safe-preview" hidden></div>
 </details>
 <div class="teacher-nav"><label>الشعبة<select id="section"><option value="1">الشعبة 1</option><option value="2">الشعبة 2</option></select></label>
 <label>الفريق<select id="team"></select></label></div>
 <div id="edit"></div>
 </section>`
 $('section').onchange=e=>move(Number(e.target.value)===1?0:6)
 $('team').onchange=e=>move(Number(e.target.value))
 $('lock').onclick=async()=>{
  if(!ready())return
  const ref=session
  await queue
  if(ref!==session)return
  if(failed){setMessage('احفظ نسخة JSON قبل قفل اللوحة.');return}
  if(ref.online){await window.QudsAccess.logout();return}
  gate();window.scrollTo(0,0)
 }
 $('csv').onclick=()=>{if(ready())download(csv(session.book),'private-noor.csv','text/csv;charset=utf-8')}
 $('backup').onclick=()=>{if(ready())download(JSON.stringify(session.book,null,2),'private-grades.json','application/json')}
 $('restore').onclick=()=>{if(ready())$('private-file').click()}
 $('private-file').onchange=loadPrivate
 $('bulletin').value=publicView?.announcement||'none'
 $('bulletin').onchange=hideReview
 $('review').onclick=previewPublic
 for(const b of root.querySelectorAll('[data-report]'))b.onclick=()=>{if(publicView)ui.copy(P.report(publicView,Number(b.dataset.report)))}
 refreshSummary(publicView,publicView?'التقارير من ملف الحالة المعتمد.':'جارٍ التحقق من حالة النشر…')
 $('edit').oninput=updateScore
 $('edit').onchange=updateStage
 $('edit').onclick=onScoreAction
 show(0)
}

function download(text,filename,type){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([text],{type}))
 link.download=filename
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function loadPrivate(event){
 const file=event.target.files[0],s=session
 event.target.value=''
 if(!file||!ready())return
 try{
  requireValid(file.size>0&&file.size<1000000)
  const parsed=parsePrivate(JSON.parse((await file.text()).replace(/^\uFEFF/,'')))
  if(!root||s!==session||!ready())return
  if(!confirm('استبدال الرصد الحالي بمحتوى الملف؟ استيراد سجل الأسماء الأصلي يعيد الدرجات فارغة.'))return
  s.book=parsed;show(0);hideReview();persist()
  ui.toast('تم التحقق من الاستيراد')
 }catch{if(s===session)setMessage('تعذّر الاستيراد. راجع صيغة السجل وترتيب الفرق والأدوار وحدود الدرجات. لم يتغير الرصد.')}
}
function hideReview(){
 if(!$('safe-preview'))return
 $('safe-preview').hidden=true
 $('safe-preview').replaceChildren()
}
function previewPublic(){
 if(!ready())return
 const proposed=P.project(session.book.groups,$('bulletin').value)
 const summary=[1,2].map(i=>`الشعبة ${i} · ${P.stats(proposed,i).count} من 18 محطة`).join(' / ')
 $('safe-preview').innerHTML=`<p>${summary}</p><p>${P.announcements[proposed.announcement]||'بلا إعلان'}</p>
 <pre dir="ltr"></pre><button id="public-save" class="btn main">${session.online?'اعتماد الحالة العامة':'تصدير state.json العام'}</button>`
 $('safe-preview').querySelector('pre').textContent=JSON.stringify(proposed,null,2)
 $('safe-preview').hidden=false
 $('public-save').onclick=async()=>{
  if(!session.online){download(JSON.stringify(P.validate(proposed),null,2),'state.json','application/json');return}
  await queue
  if(!session||failed)return
  try{
   await window.QudsAccess.call('public',{base:session.revision,announcement:proposed.announcement})
   ui.toast('اعتُمدت حالة المراحل فقط')
   ui.sync();hideReview()
  }catch{setMessage('تعذّر تحديث حالة النشر. حدّث الصفحة وتحقق من الصلاحية.')}
 }
}
function refresh(){
 const groups=session.book.groups
 $('overview').innerHTML=[1,2].map(n=>{
  const g=groups.slice((n-1)*6,n*6)
  const personal=g.flatMap(t=>t.marks)
  return `<div class="panel"><b>الشعبة ${n}</b><small>${g.filter(t=>Q.sum(t.scores)!==null).length} من 6 فرق · ${personal.filter(m=>Q.sum(m)!==null).length} من ${personal.length} رصد فردي</small></div>`
 }).join('')
 const t=activeData()
 $('gs').textContent=fmt(Q.sum(t.scores))+' / 25'
 t.marks.forEach((m,j)=>{
   $('ms'+j).textContent=fmt(Q.sum(m))+' / 15'
   $('final'+j).textContent='المجموع '+fmt(Q.sum([...t.scores,...m]))+' من 40'
 })
}
function inputs(labels,scores,limits,student){
 return labels.map((label,k)=>`<label>${label} (${limits[k]})<input type="number" min="0" max="${limits[k]}" step="0.01" dir="ltr" placeholder="—" inputmode="decimal" data-student="${student}" data-part="${k}" value="${scores[k]??''}"></label>`).join('')
}
function select(label,options,v,k){
 return `<label>${label}<select data-stage="${k}">${options.map(s=>`<option${s===v?' selected':''}>${s}</option>`).join('')}</select></label>`
}
function show(i){
 selected=i;clearInterval(clock);invalid=false
 if($('logs'))$('logs').replaceChildren()
 const t=activeData(),group=metadata(i)
 $('section').value=group.section
 $('team').innerHTML=window.qudsDirectory.filter(x=>x.section===group.section).map(g=>`<option value="${g.team-1}">فريق ${g.team} · ${title(g.team-1)}</option>`).join('')
 $('team').value=selected
 $('edit').innerHTML=`<section class="card"><div class="row"><h2>${title(i)}</h2><span class="badge">فريق ${group.team} · ${t.marks.length} أعضاء</span></div>
 <div class="stations">${Q.stages.map((s,k)=>select(s,Q.states,t.stages[k],k)).join('')}</div>
 ${select('حالة التطبيق',Q.releases,t.release,3)}</section>
 <section class="card"><div class="row"><h2>التطبيقات العملية</h2><bdi id="gs" class="badge" dir="ltr"></bdi></div>
 <p class="meta">درجة جماعية لجميع أعضاء الفريق</p><div class="scores">${inputs(Q.labels,t.scores,Q.max,-1)}</div></section>
 <h2>المهام الأدائية والمشاركة</h2>
 ${t.marks.map((marks,j)=>{
  const member=group.members[j]
  return `<article class="card"><div class="row"><h3>${member.name}</h3><bdi id="ms${j}" class="badge" dir="ltr"></bdi></div>
  <p class="meta">${roles[member.role]}</p>
  <p class="question">${questions[member.role]}</p>
  <div class="actions"><button class="btn outline" data-timer="${j}">ابدأ 20 ثانية</button><button class="btn main" data-full="${j}">رصد 15/15</button></div>
  <div class="stations">${inputs(Q.individual,marks,Q.personal,j)}</div><b id="final${j}"></b></article>`
 }).join('')}`
 refresh()
}
function ready(){
 const field=$('edit').querySelector('input:invalid')
 if(!field)return true
 field.focus();field.reportValidity();ui.toast('صحّح الدرجة قبل المتابعة.');return false
}
function move(i){
 if(ready())show(i)
 else{$('section').value=metadata(selected).section;$('team').value=selected}
}
function updateScore(e){
 const field=e.target,d=field.dataset
 if(d.part===undefined)return
 const j=Number(d.student),k=Number(d.part),value=field.value===''?null:field.valueAsNumber
 const target=j===-1?activeData().scores:activeData().marks[j]
 if(!field.validity.valid||!Q.validGrade(value,Number(field.max))){
  invalid=true;ui.toast('الدرجة خارج النطاق. الحد الأعلى '+field.max);return
 }
 target[k]=value
 invalid=!!$('edit').querySelector('input:invalid')
 refresh();persist()
}
function updateStage(e){
 const field=e.target,k=field.dataset.stage
 if(k===undefined)return
 if(k==='3')activeData().release=field.value
 else activeData().stages[k]=field.value
 hideReview();refresh();persist()
}
function onScoreAction(e){
 const field=e.target,{timer,full}=field.dataset
 if(timer!==undefined){
  const stop=field.getAttribute('aria-pressed')==='true'
  clearInterval(clock)
  for(const btn of $('edit').querySelectorAll('[data-timer]')){
   btn.textContent='ابدأ 20 ثانية';btn.setAttribute('aria-pressed','false')
  }
  if(stop)return
  const end=Date.now()+20000
  field.setAttribute('aria-pressed','true')
  const tick=()=>{
   const sec=Math.ceil((end-Date.now())/1000)
   if(sec<=0){clearInterval(clock);field.textContent='انتهى الوقت · أعد المؤقت';field.setAttribute('aria-pressed','false');ui.toast('انتهت 20 ثانية')}
   else field.textContent='إيقاف · '+sec+' ث'
  }
  clock=setInterval(tick,200);tick()
 }else if(full!==undefined&&ready()){
  const marks=activeData().marks[Number(full)]
  if(marks.some(n=>n!==null&&n!==5)&&!confirm('هل تستبدل الرصد السابق بالدرجة الكاملة؟'))return
  marks.fill(5)
  for(const input of field.closest('article').querySelectorAll('input'))input.value=5
  refresh();persist();ui.toast('رُصدت الدرجة الكاملة')
 }
}
function publicGuide(){
 const access=window.QudsAccess
 root.innerHTML=`<section class="intro"><div><span class="kicker">ثانوية القدس · التقنية الرقمية 3</span><h1>دخول المعلم</h1></div>
 <button class="btn outline" data-share="0">${ui.icon('qr')}مشاركة البوابة</button></section>
 <section class="duo"><article class="card"><h2>الرصد ومتابعة التسليمات</h2>
 <p class="notice">${access.enabled?'يقتصر فتح الرصد على حساب المعلم المخوّل.':'القراءة العامة متاحة. الرصد الخاص يحتاج إلى تسجيل Google معتمد وخادم مدرسي، ولم يُفعّلا هنا.'}</p>
 ${access.enabled?'<a class="btn main" href="#account">حسابي</a>':''}
 <a class="btn outline" href="#cup">تقدّم الفرق المعتمد</a></article>
 <article class="card"><h2>خطة الحصص</h2>
 ${['الأربعاء 23 · توزيع الفرق والأدوار','الأحد 27 · رصد المخطط والأدوار من 5','الثلاثاء 29 · تجربة التطبيق وعيادة الكود','الخميس 31 · ملف وفيديو دقيقة وسؤال 20 ثانية'].map(x=>`<p class="line">${x}</p>`).join('')}</article></section>
 <section class="card"><h2>التقرير العام للشعبتين</h2><p class="meta" id="sync-status"></p>
 <p>ملخص المراحل المعتمدة فقط. لا يتضمن أسماء أو درجات.</p>
 <div class="actions"><button disabled class="btn outline" data-report="1">نسخ تقرير الشعبة 1</button><button disabled class="btn outline" data-report="2">نسخ تقرير الشعبة 2</button></div></section>`
 for(const b of root.querySelectorAll('[data-report]'))b.onclick=()=>{if(publicView)ui.copy(P.report(publicView,Number(b.dataset.report)))}
}
async function serverBook(){
 const id=++epoch
 root.innerHTML='<h1>لوحة المعلم</h1><p>جارٍ التحقق من صلاحية الرصد…</p>'
 try{
  const result=await window.QudsAccess.call('book')
  if(id!==epoch)return
  session={online:true,book:Q.validate(result.book),revision:result.revision}
  failed=false;invalid=false;dashboard()
  const holder=root.querySelector('.teacher-panel')
  holder.insertAdjacentHTML('beforeend',`<article class="card"><h2>سجل التدقيق والإصدارات</h2>
   <p>راجع التغييرات ومحاولات الوصول المرفوضة. الاسترجاع ينشئ إصدارًا جديدًا.</p>
   <div class="actions"><button class="btn outline" id="audit">عرض سجل التدقيق</button><button class="btn outline" id="history">إصدارات تسليم الفريق</button>
   <button class="btn outline" id="undo-book">نسخ الرصد السابقة</button>
   <button class="btn outline" id="undo-public">إصدارات الحالة العامة</button>
   <button class="btn outline" id="permissions">تفويض أعضاء الفريق</button></div><div id="logs"></div></article>`)
  $('audit').onclick=()=>historyList('audit')
  $('history').onclick=()=>historyList('teams/'+(selected+1))
  $('undo-book').onclick=()=>historyList('book')
  $('undo-public').onclick=()=>historyList('public')
  $('permissions').onclick=()=>permissions(selected)
 }catch{if(id===epoch)publicGuide()}
}
async function permissions(index){
 const current=session,path='permissions/'+(index+1)
 try{
  const data=await window.QudsAccess.call(path)
  if(current!==session||index!==selected)return
  const logs=$('logs')
  logs.replaceChildren()
  if(!data.rows.length)logs.textContent='لا توجد حسابات مرتبطة بهذا الفريق.'
  for(const entry of data.rows){
   const member=metadata(index).members[entry.slot]
   const row=document.createElement('div'),label=document.createElement('span'),btn=document.createElement('button')
   row.className='line';btn.className='btn outline'
   label.textContent=member.name+' · '+(entry.canSubmit?'مفوّض بالتسليم':'قراءة فقط')
   btn.textContent=entry.canSubmit?'سحب التفويض':'تفويض التسليم'
   btn.onclick=async()=>{
    if(!confirm(btn.textContent+' لهذا العضو في الفريق '+(index+1)+'؟'))return
    btn.disabled=true
    try{
     await window.QudsAccess.call(path,{slot:entry.slot,canSubmit:!entry.canSubmit})
     if(current===session&&index===selected)await permissions(index)
    }catch{btn.disabled=false;ui.toast('تعذّر تعديل التفويض.')}
   }
   row.append(label,btn);logs.append(row)
  }
 }catch{ui.toast('تعذّرت قراءة التفويضات.')}
}
async function historyList(resource){
 const current=session,index=selected
 try{
  await queue
  const audit=resource==='audit'
  const list=await window.QudsAccess.call(audit?'audit':'history/'+resource)
  if(current!==session||index!==selected)return
  const logs=$('logs');logs.replaceChildren()
  if(!list.rows.length)logs.textContent='لا توجد عمليات مسجلة.'
  for(const entry of list.rows){
   const row=document.createElement('div')
   row.className='line'
   const info=document.createElement('span')
   info.textContent=[...(audit?[entry.id]:[]),entry.at,entry.actor,entry.resource,entry.action,entry.outcome,'نسخة '+entry.revision].join(' · ')
   row.append(info)
   if(!audit){
    const restore=document.createElement('button')
    restore.className='btn outline'
    restore.textContent='استعادة'
    restore.onclick=async()=>{
     if(!confirm('استعادة هذا الإصدار مع الاحتفاظ بالسابق؟'))return
     try{
      await window.QudsAccess.call('restore/'+resource,{revision:entry.revision,base:list.latest})
      if(current===session){ui.toast('تمت الاستعادة');await serverBook();ui.sync()}
     }catch{ui.toast('تغيّرت النسخة أو تعذّرت الاستعادة. حدّث القائمة.')}
    }
    row.append(restore)
    if(resource.startsWith('teams/')&&!entry.deleted){
     const view=document.createElement('button')
     view.className='btn outline';view.textContent='معاينة معزولة'
     view.onclick=async()=>{
      try{
       const response=await window.QudsAccess.call('read/'+resource+'/'+entry.revision)
       if(current===session)window.previewSubmission(row,response.html)
      }catch{ui.toast('تعذّر فتح هذه النسخة.')}
     }
     row.append(view)
    }
   }
   logs.append(row)
  }
 }catch{ui.toast('تعذّرت قراءة السجل.')}
}
window.addEventListener('beforeunload',e=>{if(session&&(invalid||pending||failed)){e.preventDefault();e.returnValue=''}})
window.QudsTeacher=Object.freeze({mount,leave,refreshSummary})
})();
