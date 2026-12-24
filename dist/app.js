(function boot(){
'use strict'
const $=q=>document.querySelector(q), main=$('#content'), modal=$('#modal'), projects=window.projects
const paths={
lock:"M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3",
search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0m-2 6 6 6',
home:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',
task:'M8 4h-3q-2 0-2 2v14q0 2 2 2h14q2 0 2-2V6q0-2-2-2h-3M8 2h8v5H8zM8 14l3 3 5-6',
apps:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
lab:'m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',cup:projects[10].path,
book:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',
play:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l6 4-6 4z',
spark:'M10 4q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9zM19 1v6m-3-3h6',
copy:'M8 8h13v13H8zM4 16H3V3h13v1',
qr:'M3 3h6v6H3zm12 0h6v6h-6zM3 15h6v6H3zm12 0h2v2h-2zm6 0v4h-2m-4 2h6',
phone:'M6 2h12v20H6zm5 17h2', check:'M4 12l5 5L20 6',cal:projects[0].path,
share:'m8 11 8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
close:'m6 6 12 12M18 6 6 18', clock:projects[8].path,
send:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',people:'M3 21v-2q0-5 6-5t6 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 4q6 3 0 7m1 4q4 1 4 6'
}
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]||k}"/></svg>`
const tile=a=>`<span class="tile c${a.id%6}">${icon(a.path)}</span>`
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const roles=[
['قائد المشروع ومخطط النظام','ارسم رحلة المستخدم من دخول التطبيق حتى النتيجة، وحدّد مسؤول كل شاشة.','صورة المخطط وجدول توزيع المهام','ما الذي تغيّر في خطتكم بعد أول تجربة؟','people'],
['محلل المحتوى والفكرة','اجمع أمثلة موثوقة، واكتب النص الذي سيراه المستخدم عند النجاح والخطأ.','جدول المحتوى ومصادره ومثال صحيح وآخر خاطئ','كيف راجعت معلومة قبل إدخالها؟','book'],
['مهندس البرمجة بالذكاء الاصطناعي','انسخ الأمر، وجرّب الناتج في المختبر، ثم عدّل وظيفة واحدة واختبرها.','الملف العامل ومثال على أمر قبل التحسين وبعده','كيف عرفت أن التعديل أصلح المشكلة؟','lab'],
['مصمم واجهة الجوال (UI/UX)','صمّم الشاشة الأولى وتحقّق من التباين وحجم الخط وسهولة النقر بيد واحدة.','صورتان لشاشة الجوال قبل التعديل وبعده','أي تغيير جعل الواجهة أسهل استخدامًا؟','phone'],
['مختبر الجودة وموثق العرض','جرّب إدخالًا صحيحًا وخاطئًا وفارغًا، ووثّق إصلاحًا ثم صوّر التجربة.','قائمة الاختبارات وفيديو عرض مدته 60 ثانية','كيف أعدت حدوث الخطأ ثم تأكدت من إصلاحه؟','check'],
['قائد المشروع ومحلل المحتوى','ارسم الشاشات ووزّع العمل على أربعة أعضاء، ثم راجع صحة المحتوى وحدود الحاسبات.','صورة التخطيط وجدول الأدوار ومثال محتوى موثوق','كيف وزعت العمل وما المعلومة التي تحققت منها؟','people']]
const stages=[
['الأربعاء',23,14,'الإطلاق','كوّنوا مجموعة الفريق ووزّعوا الأدوار.','حدّد دورك واقرأ متطلبات التطبيق.'],
['الأحد',27,18,'المخطط الورقي','جهّزوا صورة الرسم وتوزيع الأدوار.','صوّر المخطط بعد مراجعته مع الفريق لتحصلوا على 5 درجات.'],
['الثلاثاء',29,20,'النسخة التجريبية','اعرضوا النسخة في عيادة الكود.','جرّب وظيفة أساسية وسجّل عطلًا أو تحسينًا لعرضه على المعلم.'],
['الخميس',31,22,'التسليم النهائي','ملف التطبيق وفيديو دقيقة ومناقشة.','جهّز index.html وفيديو 60 ثانية. استعد لسؤال 20 ثانية.']]
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh'}).format(new Date())
const today=stages.reduce((n,s,i)=>day>=`2026-12-${s[1]}`?i:n,0)
function toast(message){
 const el=$('#toast')
 clearTimeout(timer);el.textContent=message;el.classList.add('on')
 timer=setTimeout(()=>el.classList.remove('on'),2800)
}
async function copy(value){
 try{await navigator.clipboard.writeText(value)}
 catch{
  const el=document.createElement('textarea')
  el.value=value;el.readOnly=true;el.className='ghost';(modal.open?modal:document.body).append(el)
  el.focus();el.select();el.setSelectionRange(0,value.length)
  let ok=false;try{ok=document.execCommand('copy')}catch{}el.remove()
  if(!ok){dialog('انسخ النص يدويًا','<textarea readonly rows="7" id="manual"></textarea>');$('#manual').value=value;$('#manual').select();return false}
 }
 toast('تم النسخ');return true
}
function dialog(title,body){
 modal.innerHTML=`<div class="row"><h2 id="modaltitle">${title}</h2><button data-close class="btn outline square" aria-label="إغلاق">${icon('close')}</button></div>${body}<p class="meta" id="feedback" role="status"></p>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
let publicLink=''
function share(id){
 const project=projects[id-1]
 const base=new URL('./',location.href)
 publicLink=new URL(id?`apps/team-${id}/`:'./',base).href
 if(!/^https?:$/.test(base.protocol)){dialog('مشاركة الرابط','<p>افتح نسخة الموقع المنشورة لإنشاء رمز QR ومشاركة رابط صالح.</p>');return}
 let svg=''
 try{svg=window.qrSvg(publicLink)}catch{}
 dialog(project?project.title:'هاكاثون ثانوية القدس',`<div class="qr">${svg}</div><p class="meta center">${svg?'امسح الرمز بكاميرا الجوال أو انسخ الرابط.':'انسخ رابط الصفحة وشاركه مع فريقك.'}</p>
 <input class="url" aria-label="رابط المشاركة" dir="ltr" readonly value="${escape(publicLink)}">
 <div class="actions"><button class="btn main" data-link>${icon('copy')}نسخ الرابط</button>${navigator.share?`<button class="btn outline" data-native>${icon('share')}مشاركة</button>`:''}</div>`)
}
const tips=['اجعل الأسئلة تدريبية أصلية مع شرح موجز لكل إجابة.','استخدم حقولًا يعدّلها المستخدم للمواقع وأرقام الخدمات ولا تخترع أرقامًا.','وضّح أن الأوزان أمثلة تعليمية قابلة للتعديل، واطلب التأكد من بوابة القبول.','استخدم أمثلة افتراضية بلا بيانات مالية حقيقية.','استخدم خدمات افتراضية من دون أرقام حقيقية واطلب إدخال الأرقام المعتمدة محليًا.','استخدم مدخلات افتراضية فقط. اشرح أن المثال تعليمي ولا يعالج أو يشخص أو يحدد أهدافًا صحية للقاصرين.','استخدم نصوصًا يُدخلها المستخدم من مصدر موثوق ولا تولّد نصوصًا دينية من الذاكرة.','اجعل سعر الوقود والمسافة قابلين للتعديل والنتائج تقديرية.','اجعل الصوت اختياريًا متاحًا بعد ضغط زر البدء.','اجعل الأسعار والضريبة افتراضية قابلة للتعديل، من دون بيع حقيقي.','استخدم فرقًا خيالية بلا أسماء أفراد.','اعرض إشارات الخطر في أمثلة قصيرة خيالية غير قابلة للإرسال. لا روابط ولا علامات تجارية ولا صفحات دخول أو جمع بيانات.']
function promptFor(p,advanced){
 const a=projects[p.team-1]
 const signature=`صنعه فريق ${p.team} · ثانوية القدس${roles[p.role]?" · "+roles[p.role][0]:""}`
 return `أنشئ تطبيق ويب عربيًا اسمه «${a.title}» (${a.tag}) في ملف index.html واحد يضم HTML وCSS وJavaScript. أعد كتلة HTML كاملة قابلة للنسخ. لا تستخدم مكتبات خارجية أو طلبات شبكة أو معلومات شخصية. اجعل الواجهة RTL للجوال من 320 بكسل، مع أزرار مريحة وحقول لا تقل عن 16px.
نفّذ كل وظيفة من الآتي:
${a.features.map(f=>'• '+f).join('\n')}
${tips[p.team-1]} استخدم أمثلة اصطناعية فقط، وتحقّق من المدخلات. لا ترسل شيئًا تلقائيًا، واجعل المشاركة يدوية. استمر في الذاكرة إذا مُنع التخزين المحلي.
${advanced?'تحدي المبدعين: '+a.challenge+' أضف وضعًا ليليًا واختبر إمكانية الوصول.':'المسار المبسّط: نظّم الوظائف في خطوات قصيرة وفسّر أهم خطوة للمبتدئ بعد الكود.'}
أضف هذا التوقيع أسفل التطبيق: «${signature}». لا تضف أسماء أشخاص أو بيانات اتصال. اقترح اختبارًا للنجاح وآخر للخطأ وآخر للإدخال الفارغ.`
}
const teams=window.qudsTeams,api=window.QudsPublic
const shortRoles=['القيادة والتخطيط','تحليل الفكرة','برمجة التطبيق','تصميم الواجهة','الاختبار والعرض','القيادة والمحتوى']
const storage='quds.read.v4',milestones=['انطلاقة الفريق','المخطط الورقي','النسخة التجريبية','التسليم النهائي']
const detailsOf=['وزّعوا الأدوار وارسموا أول شاشة للتطبيق.','جهّزوا صورة المخطط وتوزيع الأدوار.','اختبروا وظيفة أساسية وسجّلوا ما أصلحتموه.','جهّزوا ملف التطبيق وفيديو دقيقة للمناقشة.']
let team=0,role=-1,timer,route='task',state,failed=false,busy=false,time='',filter=0
function loadSelection(){
 try{
  const prev=JSON.parse(localStorage.getItem(storage)||'null')||JSON.parse(sessionStorage.getItem('alquds.selection.v3')||'null')
  if(Number.isInteger(prev?.team)&&teams[prev.team-1]){
   team=prev.team
   if(teams[team-1].roles.includes(prev.role))role=prev.role
  }
 }catch{}
}
function remember(){
 if(delivery.team())return
 try{localStorage.setItem(storage,JSON.stringify({team,role}))}catch{}
}
const delivery=window.createQudsDelivery(n=>{
 team=n;role=-1
 if(!n)loadSelection()
 if(location.hash!=='#task')history.replaceState(null,'','#task')
 render()
})
loadSelection()
const pending=()=>`<div class="signal" id="project-door">${icon('lock')}<span><b>التسليم لم يُفتح بعد</b><small>عند فتحه ستدخل برمز مشروعك فقط.</small></span></div>`
const date=i=>`${stages[i][0]} ${stages[i][2]} رجب · ${stages[i][1]} ديسمبر`
const picker=(id,label,items,current,hint)=>`<label class="select-label" for="${id}">${label}</label><div class="select-box"><select id="${id}" aria-label="${label}"><option value="-1" hidden>${hint}</option>${items.map(([n,t])=>`<option value="${n}" ${current===n?'selected':''}>${t}</option>`).join('')}</select></div>`
function block(id,key,title,body){
 return `<details class="piece" id="${id}"><summary>${icon(key)}<span>${title}</span></summary><div class="inside">${body}</div></details>`
}
function dates(){
 return `<ol class="dates">${stages.map((s,i)=>`<li><b>${milestones[i]}</b><span>${date(i)}</span></li>`).join('')}</ol>
 <div class="criteria"><b>25 للمشروع</b><span>المخطط 5 · التشغيل 10 · التصميم 5 · الاختبار والعرض 5</span>
 <b>15 لدورك</b><span>التنفيذ 5 · فهم الأمر 5 · المناقشة 5</span></div>`
}
function task(){
 const p=projects[team-1],r=roles[role],step=Math.max(today,0),up=step<3?step+1:3
 const teamPicker=picker('team','فريقك',projects.map(a=>[a.id,`${a.id} · ${a.title}`]),team,'اختر فريقك')
 const rolePicker=p?picker('role','دورك',teams[team-1].roles.map(n=>[n,shortRoles[n]]),role,'اختر دورك'):''
 const due=day>'2026-12-31'?'انتهت المواعيد المعلنة':date(up)
 return `<section class="hero4">
  <div class="copy4"><small>هاكاثون التطبيقات · 2026</small>
  <h1>${p?p.title:'مهمتي'}</h1>
  <p>${p?`الفريق ${team} · الشعبة ${teams[team-1].section}`:'اعرف دورك وابدأ التنفيذ.'}</p></div>
  <img src="hero.svg" width="600" height="410" alt="">
 </section>
 <section class="sheet">
  ${pending()}<div id="announcement"></div>
  <div class="choose ${p?'paired':''}"><div>${teamPicker}</div>${p?`<div>${rolePicker}</div>`:''}</div>
  ${p?`<div class="my-work">
   <div class="row"><h2>${r?'المطلوب منك':p.tag}</h2><span data-progress="${team}"></span></div>
   <p>${r?r[1]:detailsOf[step]}</p>${r?`<p class="proof"><b>جهّز</b> ${r[2]}.</p>`:''}
   <small class="due">${icon('cal')}${milestones[up]} · ${due}</small>
  </div>`:`<div class="next"><span>${icon('cal')}</span><div><b>${milestones[up]}</b><small>${due}</small></div></div>`}
 </section>
 <div class="pieces">
 ${p?block('steps','book','خطوات التنفيذ',`<p>${p.tag}</p><ol class="tasks">${p.features.map(f=>`<li>${f}</li>`).join('')}</ol>
 <small>${tips[team-1]}</small>
 <label class="challenge"><input type="checkbox" id="advanced"> تحدّي إضافي</label><p id="stretch" hidden>${p.challenge}</p>
 <button class="btn outline" data-prompt>${icon('copy')}نسخ أمر التنفيذ</button>
 ${r?`<p class="question">سؤال المناقشة · 20 ثانية<br>${r[3]}</p>`:''}`):''}
 ${p?block('preview','lab',delivery.team()?'تسليم مشروع الفريق':'معاينة HTML وحزمة المشروع','<div id="lab"></div>'):''}
 ${block('calendar','cal','المواعيد والتقييم · 40 درجة',dates())}
 </div>`
}
function explore(){
 return `<div class="explore-title"><div><h1>استكشف</h1><p>مشاريع الفرق · 12 مشروعًا</p></div>
 <button data-share="0" class="mini" aria-label="مشاركة البوابة">${icon('qr')}</button></div>
 <div class="pieces cup4">${block('cup-panel','cup','كأس الشعبتين',`<div id="standings"></div>
 <p class="origin">المصدر · مراحل المشاريع المعتمدة في البوابة. المؤشر مستقل عن الدرجات.</p>
 <div class="row"><small id="sync-status"></small><button class="mini" data-refresh aria-label="تحديث الحالة">${icon('clock')}</button></div>`)}</div>
 <div class="filter"><h2>المشاريع</h2><div class="select-box"><select id="section" aria-label="تصفية الشعبة">${['كل الشعب','الشعبة 1','الشعبة 2'].map((t,i)=>`<option value="${i}" ${filter===i?'selected':''}>${t}</option>`).join('')}</select></div></div>
 <div class="gallery" id="gallery">${cards()}</div>`
}
function cards(){
 return projects.filter(a=>!filter||teams[a.id-1].section===filter).map(p=>`<article class="listing">
 <a href="apps/team-${p.id}/">${tile(p)}<div><small>فريق ${p.id} · <span data-status="${p.id}"></span></small><h3>${p.title}</h3></div></a>
 <button data-share="${p.id}" class="mini" aria-label="رمز مشروع الفريق ${p.id}">${icon('qr')}</button>
 <div class="bar4"><small>${p.tag}</small><span data-progress="${p.id}"></span></div>
 </article>`).join('')
}
function cup(){
 if(!state)return failed?'تعذّر تحميل الحالة.':'جارٍ التحقق…'
 return `<div class="board">${[1,2].map(section=>{
 const {teams:rows,count,percent}=api.stats(state,section)
 return `<section><div class="row"><b>الشعبة ${section}</b><strong>${percent}٪</strong></div><small>${count} من 18 محطة</small>
 ${rows.map(t=>`<div class="row"><span>فريق ${t.team}</span><span data-progress="${t.team}"></span></div>`).join('')}</section>`
 }).join('')}</div>`
}
function update(){
 if($('#standings'))$('#standings').innerHTML=cup()
 const status=failed?(state?'تعذّر التحديث · آخر حالة محفوظة':'الحالة غير متاحة'):state?'آخر تحقق '+time:'جارٍ التحقق…'
 if($('#sync-status'))$('#sync-status').textContent=status
 const note=state&&state.announcement!=='kickoff'?api.announcements[state.announcement]:''
 if($('#announcement'))$('#announcement').textContent=note
 document.querySelectorAll('[data-progress]').forEach(el=>{
  const t=state?.teams[Number(el.dataset.progress)-1]
  const caption=t?t.steps.filter(Boolean).length+' من 3 محطات':status
  el.textContent=caption
  el.title=t?api.labels.map((label,i)=>label+(t.steps[i]?' ✓':' —')).join(' · '):status
 })
 document.querySelectorAll('[data-status]').forEach(el=>{const t=state?.teams[Number(el.dataset.status)-1];el.textContent=t?api.levels[t.release]:'الحالة غير متاحة'})
}
async function sync(){
 if(busy||document.hidden)return
 busy=true
 try{
  state=await api.load();failed=false
  time=new Intl.DateTimeFormat('ar-SA',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Riyadh'}).format(new Date())
 }catch{failed=true}
 finally{busy=false;update()}
}
$('#nav').innerHTML=`<a href="#task">${icon('task')}مهمتي</a><a href="#apps">${icon('apps')}استكشف</a>`
function render(focusId){
 const hash=location.hash.slice(1)
 if(hash==='content'&&main.childElementCount>1){main.focus();return}
 const prev=main.querySelector('details.piece[open]')?.id
 const deep=/^team-([1-9]|1[0-2])$/.exec(hash)
 if(!delivery.team()&&deep&&team!==+deep[1]){team=+deep[1];role=-1;remember()}
 route=['apps','cup','explore'].includes(hash)?'apps':'task'
 if(modal.open)modal.close()
 document.querySelectorAll('#nav a').forEach(a=>{
  if(a.hash==='#'+route)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 main.innerHTML=route==='task'?task():explore()
 document.title=(route==='task'?'مهمتي':'استكشف')+' · هاكاثون ثانوية القدس'
 if(delivery.team()&&$('#team'))$('#team').disabled=true
 const editor=$('#lab')?window.renderLab($('#lab'),team,icon,!!delivery.team()):null
 delivery.mount(editor)
 update()
 const panel=focusId==='role'?prev:({lab:'preview',guide:'calendar',cup:'cup-panel'})[hash]||(delivery.team()?'preview':'')
 const opened=panel&&document.getElementById(panel)
 if(opened){opened.open=true;if(!focusId&&(!delivery.team()||hash!=='task'))opened.scrollIntoView({block:'start'})}
 else if(!focusId)window.scrollTo(0,0)
 if(focusId)document.getElementById(focusId)?.focus({preventScroll:true})
 else main.focus({preventScroll:true})
}
document.addEventListener('change',event=>{
 const el=event.target
 if(!delivery.team()&&el.id==='team'&&teams[Number(el.value)-1]){
  team=Number(el.value);role=-1;remember()
  if(/^#team-/.test(location.hash))history.replaceState(null,'','#task')
  render('team')
 }else if(el.id==='role'&&teams[team-1].roles.includes(Number(el.value))){
  role=Number(el.value);remember();render('role')
 }else if(el.id==='section'){filter=Number(el.value);$('#gallery').innerHTML=cards();update()}
 else if(el.id==='advanced')$('#stretch').hidden=!el.checked
})
document.addEventListener('click',async event=>{
 const button=event.target.closest('button')
 if(!button)return
 const d=button.dataset
 if('prompt' in d&&team)await copy(promptFor({team,role},$('#advanced').checked))
 if('refresh' in d)await sync()
 if('share' in d)share(+d.share)
 if('link' in d)await copy(publicLink)
 if('native' in d)try{await navigator.share({url:publicLink})}catch(e){if(e.name!=='AbortError')toast('انسخ الرابط للمشاركة.')}
 if('close'in d)modal.close()
})
document.addEventListener('toggle',e=>{
 if(e.target.matches?.('details.piece')&&e.target.open){
  for(const other of main.querySelectorAll('details.piece[open]'))if(other!==e.target)other.open=false
  if(e.target.id==='cup-panel')sync()
 }else if(e.target.id==='preview')window.stopQudsLab?.()
},true)
// A reduced visual viewport on touch keyboards does not always resize the layout.
window.visualViewport?.addEventListener('resize',()=>{
 const active=document.activeElement
 if(!active?.matches('textarea,input:not([type=checkbox]):not([type=file])'))return
 requestAnimationFrame(()=>{
  const r=active.getBoundingClientRect(),v=window.visualViewport
  if(active===document.activeElement&&(r.bottom>v.offsetTop+v.height-12||r.top<v.offsetTop))
   active.scrollIntoView({block:'center',behavior:'instant'})
 })
})
window.addEventListener('hashchange',()=>render())
window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
render();delivery.start();sync();setInterval(sync,45000)
})();
