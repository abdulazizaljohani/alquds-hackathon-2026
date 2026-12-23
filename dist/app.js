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
const screens={home:"الرئيسية",task:"بطاقتي",lab:"المختبر",apps:"المتجر",cup:"الكأس"}
const roles=[
['قائد المشروع ومخطط النظام','ارسم رحلة المستخدم من دخول التطبيق حتى النتيجة، وحدّد مسؤول كل شاشة.','صورة المخطط وجدول توزيع المهام','ما الذي تغيّر في خطتكم بعد أول تجربة؟','people'],
['محلل المحتوى والفكرة','اجمع أمثلة موثوقة، واكتب النص الذي سيراه المستخدم عند النجاح والخطأ.','جدول المحتوى ومصادره ومثال صحيح وآخر خاطئ','كيف راجعت معلومة قبل إدخالها؟','book'],
['مهندس البرمجة بالذكاء الاصطناعي','انسخ الأمر، وجرّب الناتج في المختبر، ثم عدّل وظيفة واحدة واختبرها.','الملف العامل ومثال على أمر قبل التحسين وبعده','كيف عرفت أن التعديل أصلح المشكلة؟','lab'],
['مصمم واجهة الجوال (UI/UX)','صمّم الشاشة الأولى وتحقّق من التباين وحجم الخط وسهولة النقر بيد واحدة.','صورتان لشاشة الجوال قبل التعديل وبعده','أي تغيير جعل الواجهة أسهل استخدامًا؟','phone'],
['مختبر الجودة وموثق العرض','جرّب إدخالًا صحيحًا وخاطئًا وفارغًا، ووثّق إصلاحًا ثم صوّر التجربة.','قائمة الاختبارات وفيديو عرض مدته 60 ثانية','كيف أعدت حدوث الخطأ ثم تأكدت من إصلاحه؟','check'],
['قائد المشروع ومحلل المحتوى','ارسم الشاشات ووزّع العمل على أربعة أعضاء، ثم راجع صحة المحتوى وحدود الحاسبات.','صورة التخطيط وجدول الأدوار ومثال محتوى موثوق','كيف وزعت العمل وما المعلومة التي تحققت منها؟','people']]
const stages=[
['الأربعاء',23,14,'الإطلاق','كوّنوا مجموعة الفريق ووزّعوا الأدوار.','حدّد دورك واقرأ متطلبات التطبيق.'],
['الأحد',27,18,'المخطط الورقي','سلّموا صورة الرسم وتوزيع الأدوار.','صوّر المخطط بعد مراجعته مع الفريق لتحصلوا على 5 درجات.'],
['الثلاثاء',29,20,'النسخة التجريبية','اعرضوا النسخة في عيادة الكود.','جرّب وظيفة أساسية وسجّل عطلًا أو تحسينًا لعرضه على المعلم.'],
['الخميس',31,22,'التسليم النهائي','ملف التطبيق وفيديو دقيقة ومناقشة.','أرفق index.html وفيديو 60 ثانية قبل إغلاق التسليم. استعد لسؤال 20 ثانية.']]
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
function go(id){
 if(modal.open)modal.close()
 if(location.hash===`#${id}`)render()
 else location.hash=id
}
function timeline(){
 return `<section class="section"><div class="row"><h2>محطات الهاكاثون</h2><span class="meta">ديسمبر 2026 · شهر رجب</span></div>
 <ol class="timeline">${stages.map(([d,g,h,t,s],i)=>`<li class="${i===today&&day>='2026-12-23'&&day<='2026-12-31'?'current':''}"><div><b>${d} ${g} ديسمبر</b><small>${h} رجب</small></div><span class="point"></span><h3>${t}</h3><p>${s}</p>${i===1?'<small class="badge">5 درجات</small>':''}</li>`).join('')}</ol></section>`
}
function rubric(){
 return `<div class="duo"><article class="card"><div class="row"><h2>التطبيقات العملية</h2><span class="pill">25 جماعية</span></div>${[['مخطط الأحد والأدوار',5],['التشغيل والوظائف',10],['واجهة الجوال',5],['الاختبار والفيديو',5]].map(([t,n])=>`<div class="line">${t}<b>${n}</b></div>`).join('')}</article>
 <article class="card"><div class="row"><h2>المهام والمشاركة</h2><span class="pill">15 فردية</span></div>${['تنفيذ دورك وإبراز دليله','فهم البرمجة بالذكاء الاصطناعي','المناقشة الشفهية في 20 ثانية'].map(t=>`<div class="line">${t}<b>5</b></div>`).join('')}</article></div>`
}
function shop(a){
 return `<article class="card app-card"><div class="row">${tile(a)}<span class="meta">فريق ${a.id} · شعبة ${a.id<=6?1:2}</span></div>
 <small class="release" data-status="${a.id}"></small><h3>${a.title}</h3><p>${a.tag}${a.award?' <span class="badge">وسام التميّز</span>':''}</p>
 <div class="row"><a class="btn outline" href="apps/team-${a.id}/index.html">${icon('play')}فتح المشروع</a><button class="btn plain square" aria-label="رمز QR ومشاركة ${a.title}" title="رمز QR ومشاركة" data-share="${a.id}">${icon('qr')}</button></div>
 </article>`
}
function storefront(mini=false){
 return `<section class="section"><div class="row">${mini?'<h2>متجر التطبيقات</h2><a href="#apps" class="btn plain">كل المشاريع (12)</a>':'<h1>متجر التطبيقات</h1><span class="pill">12 مشروعًا</span>'}</div>
 ${mini?'':`<p>تفتح البطاقة وصف المشروع حتى مراجعة التطبيق ونشره.</p>
 <div class="tabs fit">${['الكل','الشعبة 1','الشعبة 2'].map((t,i)=>`<button data-filter="${i}" aria-pressed="${filter===i}">${t}</button>`).join('')}</div>`}
 <div class="trio">${projects.filter(a=>mini?[1,8,12].includes(a.id):!filter||(a.id<=6?1:2)===filter).map(shop).join('')}</div></section>`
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

const auth=window.QudsAccess
const directory=window.qudsDirectory,api=window.QudsPublic
const people=directory.flatMap(group=>group.members.map(m=>({...m,team:group.team,section:group.section})))
let stage=today, section=1, filter=0, student, creative=false,timer,route='home',search='',pending='task'
let state=null,stateError=false,lastSync='',syncing=false
const selection='alquds.selection.v3'
try{
 const saved=JSON.parse(sessionStorage.getItem(selection))
 student=people.find(x=>x.team===saved?.team&&x.role===saved?.role)
 if(student)section=student.section
}catch{}
function choose(team,role){
 student=people.find(s=>s.team===team&&s.role===role)
 if(!student)return
 creative=false;stage=today;section=student.section;search=''
 try{sessionStorage.setItem(selection,JSON.stringify({team,role}))}catch{}
 go(pending)
}
function normalize(s){
 return s.normalize('NFKD').replace(/[\u064b-\u065f\u0670\u0640\u200c-\u200f]/gu,'')
  .replace(/[أإآٱ]/g,'ا').replace(/[ىئ]/g,'ي').replace(/ؤ/g,'و').replace(/ة/g,'ه')
  .replace(/[\s\-]+/gu,'').toLowerCase()
}
function directoryContent(){
 const text=normalize(search),rows=people.filter(p=>p.section===section&&normalize(p.name).includes(text))
 const extra=text?people.filter(p=>p.section!==section&&normalize(p.name).includes(text)).length:0
 const other=3-section
 const list=directory.filter(t=>t.section===section).map(group=>{
  const a=projects[group.team-1],members=rows.filter(p=>p.team===group.team)
  if(!members.length)return ''
  return `<section class="team-card" data-group="${group.team}">
    <div class="team-title">${tile(a)}<div><small>فريق ${group.team} · ${group.members.length} طلاب</small>
    <h3>${a.title}</h3></div></div>
    <div class="row group-state"><small>محطات الفريق المعتمدة</small><span data-progress="${group.team}">…</span></div>
    <ul>${members.map(p=>`<li><button data-member="${p.team}" data-role="${p.role}" type="button">
      ${icon(roles[p.role][4])}<span><b>${escape(p.name)}</b><small>${roles[p.role][0]}</small></span>
    </button></li>`).join('')}</ul></section>`
 }).join('')
 return `<p class="count meta" role="status">${text?`نتائج الشعبة ${section} · ${rows.length}`:`${rows.length} طالبًا في 6 فرق · المس اسمك لعرض تعليمات دورك`}</p>
 ${extra?`<button class="btn outline other-section" data-section="${other}">يوجد ${extra} في الشعبة ${other} · عرض النتائج</button>`:''}
 ${list?`<div class="team-list">${list}</div>`:'<p class="notice">لم نجد الاسم في هذه الشعبة. جرّب جزءًا أقصر أو غيّر الشعبة.</p>'}`
}

function overview(){
 return `<section class="all-progress"><div class="row"><h2>مؤشرات المشاريع الـ12</h2><a class="mini-link" href="#cup">كأس الشعبتين</a></div>
  <p class="meta">المصدر · مراحل الفرق المعتمدة في البوابة. المؤشرات للتسليمات وليست درجات.</p>
  <div class="all-team-grid">${projects.map(a=>`<a href="#team-${a.id}"><b>فريق ${a.id}</b><span data-progress="${a.id}">…</span></a>`).join('')}</div>
  <small id="sync-status"></small></section>`
}
function flags(t){
 return `<span class="segments" aria-hidden="true">${t.steps.map(done=>`<i class="${done?'complete':''}"></i>`).join('')}</span><bdi>${t.steps.filter(Boolean).length}/3</bdi>`
}
function projectStatus(id){
 const entry=state?.teams[id-1]
 if(!entry)return stateError?'لم تتوفر حالة معتمدة.':'جارٍ التحقق من الحالة…'
 return `<div class="row"><b>تقدّم مشروعك</b><span>${flags(entry)}</span></div>
  <ul class="steps-view">${entry.steps.map((done,i)=>`<li>${api.labels[i]} <b>${done?'معتمد':'لا اعتماد بعد'}</b></li>`).join('')}</ul>
  <p class="meta">المصدر · حالة التسليم المعتمدة، مستقلة عن التقييم.</p><a class="mini-link" href="#cup">تقدّم سائر الفرق</a>`
}
function readOnly(){
 return `<section class="card locked-work"><h2>المختبر والتسليم</h2>
  <p>الوضع الحالي للقراءة فقط. لا يمكن تعديل مشروع أو تسليمه باختيار اسم.</p>
  <p class="notice">${auth.enabled?'استخدم حساب Google الذي ربطته المدرسة بفريقك.':'تسجيل Google غير مفعّل حتى تتوفر خدمة التحقق من عضوية المدرسة.'}</p>
  ${auth.enabled?'<a href="#account" class="btn main">حساب Google</a>':''}
  <a class="btn outline" href="#cup">مؤشرات الفرق</a></section>`
}
function privatePanel(){
 if(auth.canUse(student))return '<section id="personal" class="card">جارٍ التحقق من التقييم…</section>'
 return `<section class="card no-marks"><h3>درجاتي ونشاطي</h3><p>تحتاج هذه البيانات إلى حساب مدرسي موثّق. اختيار الاسم يعرض دليل الدور فقط.</p>${auth.enabled?'<a href="#account" class="mini-link">حسابي</a>':''}</section>`
}

function home(){
 return `<section class="hero compact">
  <div class="hero-copy"><div class="eyebrow">${icon('cal')}<bdi>23 – 31</bdi> ديسمبر 2026</div>
   <h1>هاكاثون <em>ثانوية القدس</em></h1>
   <p>59 طالبًا · 12 فريقًا · تطبيق من جوالك</p>
  </div><img class="art" src="hero.svg" alt="" width="600" height="410">
 </section>
 <section class="brief" aria-labelledby="quick"><div class="row">
   <h2 id="quick">${icon('clock')}الزبدة في 3 ثوانٍ</h2><a class="mini-link" href="#guide">شرح في 30 ثانية</a>
 </div><div class="three">
   <div><b>40 درجة</b><small>25 جماعي + 15 فردي</small></div>
   <div><b>الأحد 18 رجب</b><small>المخطط · 5 درجات</small></div>
   <div><b>الخميس 22 رجب</b><small>التسليم النهائي</small></div>
 </div></section>
 <div id="announcement"></div>
 <div class="access-note">${icon('lock')}<span>${auth.enabled?(auth.active.role==='student'?'حساب طالب موثّق':'متابعة عامة لمراحل التسليم'):'للقراءة العامة · لم يُفعّل ربط Google بعد'}</span>${auth.enabled?'<a class="mini-link" href="#account">حسابي</a>':'<a class="mini-link" href="#cup">مؤشرات الفرق</a>'}</div>
 <section id="roster"><div class="row">
   <h2>اختر اسمك</h2>
   ${student?`<a href="#task" class="mini-link">متابعة بطاقتي</a>`:`<button data-share="0" class="btn plain tiny">${icon('qr')}مشاركة البوابة</button>`}
 </div><div class="finder"><div class="tabs" aria-label="الشعبتان">${[1,2].map(n=>`<button type="button" data-section="${n}" aria-pressed="${section===n}">الشعبة ${n} <small>${n===1?29:30}</small></button>`).join('')}</div>
 <div class="searchbox">${icon('search')}<input id="search" type="search" enterkeyhint="search" placeholder="ابحث باسمك أو جزء منه" aria-label="البحث بالاسم" autocomplete="off" autocorrect="off" spellcheck="false" value="${escape(search)}"></div></div>
 <div id="results">${directoryContent()}</div></section>
 ${overview()}${timeline()}`
}
function findMe(sectionNumber=section,highlightTeam){
 section=sectionNumber
 if(route!=='home'){go('home');return}
 document.querySelectorAll('.finder [data-section]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.section)===section))
 $('#results').innerHTML=directoryContent();updateStateView()
 const target=highlightTeam?$(`[data-group="${highlightTeam}"]`):$('#roster')
 target?.scrollIntoView({block:'start'})
}
function guide(){
 return `<section class="intro"><div><span class="kicker">التقنية الرقمية 3 · ثالث ثانوي</span><h1>الهاكاثون في 30 ثانية</h1>
 <p>اختر اسمك اليوم لقراءة المطلوب. بعد اعتماد حساب Google، نفّذ دورك واختبر التطبيق على الجوال.</p></div><a class="btn golden" href="#home">اختر اسمك</a></section>
 <section class="trio">${[['people','افتح بطاقتك','اختر شعبتك والمس اسمك. اقرأ المطلوب منك وكيف تثبت إنجازك.'],['spark','ابنِ تطبيقك','انسخ أمر المشروع ثم افتح Gemini والصقه بنفسك. ابدأ بالمسار المبسّط أو تحدّ نفسك.'],['lab','اختبر وسلّم','جرّب HTML واحفظ الملف. راجع مسودة واتساب وأرفق الملف والفيديو قبل الإرسال.']].map(([i,t,d])=>`<article class="card"><span class="tile c1">${icon(i)}</span><h2>${t}</h2><p>${d}</p></article>`).join('')}</section>
 ${timeline()}<h2>كيف تجمع 40 درجة؟</h2>${rubric()}`
}
function promptFor(p,advanced){
 const a=projects[p.team-1]
 const signature=`صنعه فريق ${p.team} · ثانوية القدس · ${roles[p.role][0]}`
 return `أنشئ تطبيق ويب عربيًا اسمه «${a.title}» (${a.tag}) في ملف index.html واحد يضم HTML وCSS وJavaScript. أعد كتلة HTML كاملة قابلة للنسخ. لا تستخدم مكتبات خارجية أو طلبات شبكة أو معلومات شخصية. اجعل الواجهة RTL للجوال من 320 بكسل، مع أزرار مريحة وحقول لا تقل عن 16px.
نفّذ كل وظيفة من الآتي:
${a.features.map(f=>'• '+f).join('\n')}
${tips[p.team-1]} استخدم أمثلة اصطناعية فقط، وتحقّق من المدخلات. لا ترسل شيئًا تلقائيًا، واجعل المشاركة يدوية. استمر في الذاكرة إذا مُنع التخزين المحلي.
${advanced?'تحدي المبدعين: '+a.challenge+' أضف وضعًا ليليًا واختبر إمكانية الوصول.':'المسار المبسّط: نظّم الوظائف في خطوات قصيرة وفسّر أهم خطوة للمبتدئ بعد الكود.'}
أضف هذا التوقيع أسفل التطبيق: «${signature}». لا تضف أسماء أشخاص أو بيانات اتصال. اقترح اختبارًا للنجاح وآخر للخطأ وآخر للإدخال الفارغ.`
}
function challengePanel(){
 const a=projects[student.team-1]
 return `<p class="path-text">${creative?`<strong>التحدّي الإضافي</strong> · ${a.challenge}`:'انسخ الأمر وافتح Gemini، ثم الصق الرد في المختبر وجرّب أول وظيفة.'}</p>
 <details><summary>ميزات التطبيق والأمر المخصص</summary><ul class="ticks">${a.features.map(f=>`<li>${f}</li>`).join('')}</ul><p class="prompt">${escape(promptFor(student,creative))}</p><p class="meta">التوقيع باسم الفريق والدور. لا يتضمن الأمر اسمك أو بيانات تواصل.</p></details>`
}
function work(lab=false){
 if(!student)return `<section class="intro"><div><h1>${lab?'المختبر':'بطاقتي الشخصية'}</h1><p>اختر اسمك لعرض دورك ومشروعك.</p></div><a href="#home" class="btn main">قائمة الطلاب</a></section>`
 const p=student,a=projects[p.team-1],r=roles[p.role],s=stages[stage]
 const phase=`<div class="phase"><label for="phase">المحطة</label><select id="phase">${stages.map((v,i)=>`<option value="${i}"${i===stage?' selected':''}>${v[3]} · ${v[1]} ديسمبر</option>`).join('')}</select></div>`
 if(lab&&!auth.canUse(p))return '<section class="intro"><h1>مختبر التطبيق</h1><a class="mini-link" href="#task">دليل الدور</a></section>'+readOnly()
 if(lab)return `<section class="intro"><div><span class="kicker">الشعبة ${p.section} · فريق ${p.team}</span><h1>${a.title}</h1></div><a class="mini-link" href="#task">بطاقتي الشخصية</a></section>
 <section class="card deadline">${phase}<p>${s[5]}</p></section><div id="lab"></div>`
 return `<section class="profile"><div class="row"><h1>بطاقتي الشخصية</h1><a class="mini-link" href="#home">تغيير الاسم</a></div>
 <article class="identity"><div class="row"><span>الشعبة ${p.section} · فريق ${p.team}</span><span>${a.title}</span></div>
 <h2>${escape(p.name)}</h2><p>${icon(r[4])} ${r[0]}</p></article>
 <section id="my-project" class="card"></section>${privatePanel()}
 <div class="duo profile-panels"><article class="card">
 <h2>ما لك</h2>
 <div class="grade-split"><div><b>25</b> تطبيقات عملية</div><span>+</span><div><b>15</b> مهام أدائية</div></div>
 <p class="meta">حدود التقييم من 40 · هذه معايير الرصد.</p>
 <h2>ما عليك</h2><p>${r[1]}</p>
 <div class="proof"><strong>دليل إنجازك</strong> · ${r[2]}.</div>
 <details><summary>التقييم وسؤال الـ20 ثانية</summary>
 <p>5 لتنفيذ دورك، و5 لفهم أمر الذكاء الاصطناعي، و5 للمناقشة.</p>
 <p>للفريق 5 للمخطط، و10 للتشغيل، و5 للواجهة، و5 للاختبار والفيديو.</p>
 <p class="notice">${r[3]}</p></details></article>
 <article class="card"><h2>مسار العمل</h2>
 <div class="tabs paths">${['🌱 مسار مبسّط','🚀 تحدي المبدعين'].map((label,i)=>`<button data-path="${i}" aria-pressed="${creative===!!i}">${label}</button>`).join('')}</div>
 <div id="challenge">${challengePanel()}</div>
 <div class="primary-actions">
  ${auth.canUse(p)?`<button class="btn main" data-prompt>${icon('copy')}نسخ أمر Gemini الجاهز</button>
  <a class="btn outline" rel="noopener noreferrer" target="_blank" href="https://gemini.google.com/">${icon('spark')}فتح Gemini</a>
  <a href="#lab" class="btn golden">${icon('lab')}معاينة HTML</a>`:`<button class="btn main" disabled>${icon('copy')}نسخ أمر Gemini الجاهز</button>
  <button class="btn outline" disabled>${icon('spark')}فتح Gemini</button>
  <button class="btn golden" disabled>${icon('lab')}معاينة HTML</button>`}
 </div>
 <p class="meta">${auth.canUse(p)?'افتح الأداة والصق الأمر بنفسك. لا تضع بيانات شخصية في الكود.':'إجراءات المشروع متاحة فقط بعد التحقق من حساب Google المرتبط بهذا الفريق.'}</p>
 </article></div>
 <section class="card deadline">${phase}<p>${s[5]}</p></section></section>`
}
function cup(){
 return `<section class="intro"><div><span class="kicker">التقدم المعتمد</span><h1>كأس الشعبتين</h1><p>المصدر · حالة التسليمات المعتمدة في البوابة. نعرض اكتمال المحطات، دون درجات الأفراد.</p></div><span class="tile c2">${icon('cup')}</span></section>
 <div class="row"><p class="meta" id="sync-status"></p><button class="btn outline" data-refresh>تحديث الآن</button></div>
 <div id="standings" aria-live="polite"></div>`
}
function renderCup(){
 if(!state)return '<p class="notice">لا توجد حالة معتمدة متاحة الآن.</p>'
 const counts=[1,2].map(i=>api.stats(state,i).count)
 const text=!counts.some(Boolean)?'لم يُعتمَد إنجاز أي محطة بعد.':counts[0]===counts[1]?'الشعبتان متعادلتان.':`الشعبة ${counts[0]>counts[1]?1:2} في المقدمة.`
 return `<p class="notice">${text} النسبة لمراحل الفرق المكتملة فقط.</p><div class="duo">${[1,2].map(n=>{
 const {teams,count,percent}=api.stats(state,n)
 return `<article class="card cup"><div class="row"><h2>الشعبة ${n}</h2><strong>${percent}٪</strong></div><p>${count} من 18 محطة</p>${teams.map(t=>`<div class="line"><span>فريق ${t.team}</span><div class="progress">${t.steps.map((done,i)=>`<i title="${api.labels[i]}" class="${done?'done':''}"></i>`).join('')}</div><b><bdi>${t.steps.filter(Boolean).length}/3</bdi></b></div>`).join('')}</article>`
 }).join('')}</div>`
}
function updateStateView(){
 if($('#my-project')&&student)$('#my-project').innerHTML=projectStatus(student.team)
 document.querySelectorAll('[data-progress]').forEach(el=>{
  const t=state?.teams[Number(el.dataset.progress)-1]
  el.innerHTML=t?flags(t):stateError?'غير متاح':'…'
 })
 const status=location.protocol==='file:'?'الرصد المحلي منفصل عن حالة الموقع الحي.':stateError?(state?'تعذّر التحديث. نعرض آخر حالة تحقّقنا منها.':'تعذّر تحميل الحالة العامة.'):(state?`آخر تحقق ${lastSync} · تحديث تلقائي`:'جارٍ التحقق من حالة الفرق…')
 if($('#sync-status'))$('#sync-status').textContent=status
 if($('#standings'))$('#standings').innerHTML=state?renderCup():stateError?'<p class="notice">أعد المحاولة عندما يتوفر الاتصال.</p>':''
 const announcement=state&&api.announcements[state.announcement]
 if($('#announcement'))$('#announcement').textContent=announcement&&state.announcement!=='kickoff'?announcement:''
 document.querySelectorAll('[data-status]').forEach(el=>{
   const t=state?.teams[Number(el.dataset.status)-1]
   el.textContent=t?api.levels[t.release]:'بانتظار التحديث'
 })
 if(route==='teacher')window.QudsTeacher.refreshSummary(state,status)
}
async function sync(){
 if(location.protocol==='file:'){stateError=true;updateStateView();return}
 if(syncing||document.hidden)return
 syncing=true
 try{
  const updated=await api.load()
  state=updated;stateError=false
  lastSync=new Intl.DateTimeFormat('ar-SA',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Riyadh'}).format(new Date())
 }catch{stateError=true}
 finally{syncing=false;updateStateView()}
}

 $('#nav').innerHTML=Object.entries(screens).map(([i,t])=>`<a href="#${i}">${icon(i)}${t}</a>`).join('')
 $('#teach').insertAdjacentHTML('afterbegin',icon('book'))
 function render(){
  const hash=location.hash.slice(1)
  if(hash==='content'){main.focus();return}
  const deep=/^team-([1-9]|1[0-2])$/.exec(hash)
  if(modal.open)modal.close()
  if(route==='teacher')window.QudsTeacher.leave()
  route=Object.hasOwn(screens,hash)||hash==='teacher'||hash==='guide'||hash==='account'?hash:'home'
  if(deep){section=Number(deep[1])<=6?1:2;search='';history.replaceState(null,'','#home')}
  if((route==='task'||route==='lab')&&!student){
   pending=route;route='home';history.replaceState(null,'','#home')
  }else if(route==='home')pending='task'
  document.querySelectorAll('.top a').forEach(a=>{
    if(a.getAttribute('href')==='#'+route)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  if(route==='account')auth.account(main)
  else if(route==='teacher')window.QudsTeacher.mount(main,{copy,toast,sync,icon,dialog})
  else main.innerHTML=({home,guide,apps:()=>storefront(),cup,task:()=>work(),lab:()=>work(true)})[route]()
  document.title=route==='home'?'هاكاثون ثانوية القدس 2026':`${main.querySelector('h1').textContent} · ثانوية القدس`
  if(route==='task'&&student)auth.studentView($('#personal'),student)
  if(route==='lab'&&auth.canUse(student)&&$('#lab'))window.renderLab($('#lab'),{student,
    team:student.team,section:student.section,app:projects[student.team-1].title,
    role:roles[student.role][0],stage:stages[stage][3],copy,toast
  })
  main.focus({preventScroll:true});scrollTo(0,0)
  if(deep)findMe(section,Number(deep[1]))
  updateStateView()
  if(['teacher','cup'].includes(route))sync()
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='search'){
   search=e.target.value
   $('#results').innerHTML=directoryContent();updateStateView()
  }
 })
 document.addEventListener('change',e=>{
  if(e.target.id==='phase'){stage=+e.target.value;render()}
 })
 document.addEventListener('click',async e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if('section'in d)findMe(+d.section)
  if('member'in d)choose(+d.member,+d.role)
  if('path'in d){
   creative=d.path==='1'
   document.querySelectorAll('[data-path]').forEach(button=>button.setAttribute('aria-pressed',button===b))
   $('#challenge').innerHTML=challengePanel()
  }
  if('prompt'in d&&auth.canUse(student))await copy(promptFor(student,creative))
  if('refresh'in d)await sync()
  if('filter'in d){filter=+d.filter;main.innerHTML=storefront();updateStateView();$(`[data-filter="${filter}"]`).focus({preventScroll:true})}
  if('share'in d)share(+d.share)
  if('native'in d)try{await navigator.share({url:publicLink})}catch(err){if(err.name!=='AbortError'&&$('#feedback'))$('#feedback').textContent='انسخ الرابط للمشاركة.'}
  if('link'in d&&await copy(publicLink))$('#feedback').textContent='نُسخ الرابط'
  if('close'in d)modal.close()
 })
 window.addEventListener('hashchange',render)
 window.addEventListener('pageshow',event=>{if(event.persisted){if(auth.enabled)location.reload();else render()}})
 window.addEventListener('pagehide',()=>{if(route==='teacher')window.QudsTeacher.leave();if(auth.enabled&&['task','teacher','lab','account'].includes(route))main.replaceChildren()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
 auth.ensure().then(()=>{
  if(auth.active.role==='student'){
   const {team,slot}=auth.active
   student=people.find(p=>p.team===team&&p.role===directory[team-1]?.members[slot]?.role)
   if(student)section=student.section
  }
  render()
  sync()
  setInterval(sync,45000)
 })

})();
