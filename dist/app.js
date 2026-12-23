(function boot(){
'use strict'
const $=q=>document.querySelector(q), main=$('#content'), modal=$('#modal'), projects=window.projects
const paths={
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
const screens={home:"الرئيسية",task:"مهمتي",lab:"المختبر",apps:"المتجر",cup:"الكأس"}
const roles=[
['قائد المشروع ومخطط النظام','ارسم رحلة المستخدم من دخول التطبيق حتى النتيجة، وحدّد مسؤول كل شاشة.','صورة المخطط وجدول توزيع المهام','ما الذي تغيّر في خطتكم بعد أول تجربة؟','people'],
['محلل المحتوى والفكرة','اجمع أمثلة موثوقة، واكتب النص الذي سيراه المستخدم عند النجاح والخطأ.','جدول المحتوى ومصادره ومثال صحيح وآخر خاطئ','كيف راجعت معلومة قبل إدخالها؟','book'],
['مهندس البرمجة بالذكاء الاصطناعي','انسخ الأمر، وجرّب الناتج في المختبر، ثم عدّل وظيفة واحدة واختبرها.','الملف العامل ومثال على أمر قبل التحسين وبعده','كيف عرفت أن التعديل أصلح المشكلة؟','lab'],
['مصمم واجهة الجوال (UI/UX)','صمّم الشاشة الأولى وتحقّق من التباين وحجم الخط وسهولة النقر بيد واحدة.','صورتان لشاشة الجوال قبل التعديل وبعده','أي تغيير جعل الواجهة أسهل استخدامًا؟','phone'],
['مختبر الجودة وموثق العرض','جرّب إدخالًا صحيحًا وخاطئًا وفارغًا، ووثّق إصلاحًا ثم صوّر التجربة.','قائمة الاختبارات وفيديو عرض مدته 60 ثانية','كيف أعدت حدوث الخطأ ثم تأكدت من إصلاحه؟','check'],
['قائد المشروع ومحلل المحتوى','ارسم الشاشات ووزّع العمل على أربعة أعضاء، ثم راجع صحة المحتوى وحدود الحاسبات.','صورة التخطيط وجدول الأدوار ومثال محتوى موثوق','كيف وزعت العمل وما المعلومة التي تحققت منها؟','people']]
const rolesFor=n=>n===6?[5,2,3,4]:[0,1,2,3,4]
const stages=[
['الأربعاء',23,14,'الإطلاق','كوّنوا مجموعة الفريق ووزّعوا الأدوار.','حدّد دورك واقرأ متطلبات التطبيق.'],
['الأحد',27,18,'المخطط الورقي','سلّموا صورة الرسم وتوزيع الأدوار.','صوّر المخطط بعد مراجعته مع الفريق لتحصلوا على 5 درجات.'],
['الثلاثاء',29,20,'النسخة التجريبية','اعرضوا النسخة في عيادة الكود.','جرّب وظيفة أساسية وسجّل عطلًا أو تحسينًا لعرضه على المعلم.'],
['الخميس',31,22,'التسليم النهائي','ملف التطبيق وفيديو دقيقة ومناقشة.','أرفق index.html وفيديو 60 ثانية قبل إغلاق التسليم. استعد لسؤال 20 ثانية.']]
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh'}).format(new Date())
const today=stages.reduce((n,s,i)=>day>=`2026-12-${s[1]}`?i:n,0)
let stage=today, section=1, filter=0, team,role,level=0,pending='task',timer
let choice=1
const key='alquds-role-1'
try{
 const v=JSON.parse(localStorage.getItem(key))
 if(Number.isInteger(v?.team)&&projects[v.team-1]&&rolesFor(v.team).includes(v.role)){team=v.team;role=v.role;section=team<=6?1:2;choice=section}
}catch{}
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
function pickTeam(){
 dialog('اختر فريقك',`<p>اختر الشعبة ثم مشروع فريقك.</p><div class="tabs">${[1,2].map(i=>`<button data-class="${i}" aria-pressed="${i===choice}">الشعبة ${i}</button>`).join('')}</div>
 <div class="choices">${projects.filter(a=>(a.id<=6?1:2)===choice).map(a=>`<button data-team="${a.id}">${tile(a)}<span><small>فريق ${a.id}</small>${a.title}</span></button>`).join('')}</div>
 <p class="meta">نحفظ اختيار الفريق والدور فقط على هذا الجهاز. لا تحتاج إلى كتابة اسمك.</p>`)
}
function pickRole(id){
 const a=projects[id-1]
 dialog('ما دورك؟',`<p>فريق ${id} · ${a.title}</p><div class="choices one">${rolesFor(id).map(i=>`<button data-role="${i}" data-choice="${id}">${icon(roles[i][4])}${roles[i][0]}</button>`).join('')}</div>
 <button class="btn plain" data-change>تغيير الفريق</button>`)
}
function selectRole(n,i){
 if(!projects[n-1]||!rolesFor(n).includes(i))return
 team=n;role=i;section=n<=6?1:2;choice=section;level=0;stage=today
 try{localStorage.setItem(key,JSON.stringify({team,role}))}catch{toast('الحفظ غير متاح في هذا المتصفح')}
 go(pending)
}
const start=()=>`<button class="btn golden" data-start>${icon('lab')}${team?'متابعة مهمتي':'ابدأ مهمتك'}</button>`
function timeline(){
 return `<section class="section"><div class="row"><h2>محطات الهاكاثون</h2><span class="meta">ديسمبر 2026 · رجب ١٤٤٨هـ</span></div>
 <ol class="timeline">${stages.map(([d,g,h,t,s],i)=>`<li class="${i===today&&day>='2026-12-23'&&day<='2026-12-31'?'current':''}"><div><b>${d} ${g} ديسمبر</b><small>${h} رجب</small></div><span class="point"></span><h3>${t}</h3><p>${s}</p>${i===1?'<small class="badge">5 درجات</small>':''}</li>`).join('')}</ol></section>`
}
function home(){
 return `<section class="hero"><div class="hero-copy">
 <div class="eyebrow">${icon('cal')} <bdi>23 – 31</bdi> ديسمبر 2026</div>
 <h1>هاكاثون <em>ثانوية القدس</em></h1>
 <p>من فكرة على ورقة إلى تطبيق يعمل على جوالك.</p>
 <div class="actions">${start()}<a href="#guide" class="btn glass">${icon('play')}شرح في 30 ثانية</a></div>
 <div class="stats"><span><b>59</b> طالبًا</span><span><b>12</b> فريقًا</span><span><b>40</b> درجة</span></div>
 </div><img class="art" src="hero.svg" alt="" width="600" height="410"></section>
 ${team?`<div class="resume row"><strong>فريق ${team} · ${projects[team-1].title}</strong><button class="btn plain" data-change>تغيير الفريق أو الدور</button></div>`:''}
 ${timeline()}${storefront(true)}`
}
function rubric(){
 return `<div class="duo"><article class="card"><div class="row"><h2>التطبيقات العملية</h2><span class="pill">25 جماعية</span></div>${[['مخطط الأحد والأدوار',5],['التشغيل والوظائف',10],['واجهة الجوال',5],['الاختبار والفيديو',5]].map(([t,n])=>`<div class="line">${t}<b>${n}</b></div>`).join('')}</article>
 <article class="card"><div class="row"><h2>المهام والمشاركة</h2><span class="pill">15 فردية</span></div>${['تنفيذ دورك وإبراز دليله','فهم البرمجة بالذكاء الاصطناعي','المناقشة الشفهية في 20 ثانية'].map(t=>`<div class="line">${t}<b>5</b></div>`).join('')}</article></div>`
}
function guide(teacher=false){
 return `<section class="intro"><div><span class="kicker">هاكاثون ثانوية القدس · 2026</span><h1>${teacher?'دليل المعلم':'الهاكاثون في 30 ثانية'}</h1>
 <p>${teacher?'12 فريقًا في شعبتين · 29 طالبًا في الأولى و30 في الثانية.':'اختر دورك، ابنِ تطبيقًا مع فريقك، ثم اختبروه وسلّموه من الجوال.'}</p></div>${teacher?'<button class="btn outline" data-share="0">'+icon('qr')+'مشاركة البوابة</button>':start()}</section>
 ${teacher?`<article class="card guide"><h2>لوحة الرصد على جهازك</h2>
 <p>نزّل اللوحة الفارغة وافتح الملف المحفوظ على حاسوبك الخاص. استورد السجل الخاص الذي تسلّمته بشكل منفصل. لا ترفعه إلى موقع المدرسة.</p>
 <div class="actions"><a class="btn main" href="Teacher.html" data-teacher-file download="Teacher.html">${icon('send')}تنزيل لوحة المعلم</a><a class="btn outline" href="Teacher.html" target="_blank" rel="noopener">تجربة ببيانات اصطناعية</a></div>
 <p class="meta">استخدم الملف نفسه في المتصفح نفسه، واحفظ نسخة JSON بعد كل حصة. تصدير CSV مهيأ لفتح الدرجات ومراجعتها قبل نقلها إلى نور.</p></article>
 <article class="card guide"><h2>خطة الحصص</h2>${['الأربعاء 23 · شكّل الفرق وثبّت الأدوار.','الأحد 27 · راجع المخطط والأدوار وارصد 5 درجات.','الثلاثاء 29 · اختبر النسخة التجريبية وافتح عيادة الكود.','الخميس 31 · استلم الملف وفيديو الدقيقة واسأل كل طالب 20 ثانية.'].map(x=>`<p>${x}</p>`).join('')}</article>`:
 `<section class="trio">${[['people','اختر فريقك','حدّد شعبتك وفريقك ودورك. ستجد المطلوب منك ودليله.'],['spark','حوّل الفكرة إلى كود','انسخ أمر مشروعك والصقه بنفسك في Gemini أو ChatGPT.'],['lab','اختبر وسلّم','جرّب الكود في المختبر. احفظ الملف وانسخ تقريرك وأرفق الفيديو.']].map(([i,t,d])=>`<article class="card"><span class="tile c1">${icon(i)}</span><h2>${t}</h2><p>${d}</p></article>`).join('')}</section>`}
 ${timeline()}<h2>كيف تجمع 40 درجة؟</h2>${rubric()}`
}
function shop(a){
 return `<article class="card app-card"><div class="row">${tile(a)}<span class="meta">فريق ${a.id} · شعبة ${a.id<=6?1:2}</span></div>
 <h3>${a.title}</h3><p>${a.tag}${a.award?' <span class="badge">وسام التميّز</span>':''}</p>
 <div class="row"><a class="btn outline" href="apps/team-${a.id}/index.html">${icon('play')}تشغيل التطبيق</a><button class="btn plain square" aria-label="رمز QR ومشاركة ${a.title}" title="رمز QR ومشاركة" data-share="${a.id}">${icon('qr')}</button></div>
 </article>`
}
function storefront(mini=false){
 return `<section class="section"><div class="row">${mini?'<h2>متجر التطبيقات</h2><a href="#apps" class="btn plain">كل المشاريع (12)</a>':'<h1>متجر التطبيقات</h1><span class="pill">12 مشروعًا</span>'}</div>
 ${mini?'':`<p>صفحات تعريفية للمشاريع القادمة. تُستبدل كل صفحة بالتطبيق بعد مراجعة التسليم.</p>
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
function cup(){
 // Synthetic progress only. Never access grades, offline imports or teacher storage.
 const done=[3,2,2,1,2,1,2,2,2,1,1,2]
 return `<section class="intro"><div><span class="kicker">تحدّي الفرق</span><h1>كأس الشعبتين</h1><p>نسبة إنجاز المحطات الثلاث في ستة فرق لكل شعبة.</p></div><span class="tile c2">${icon('cup')}</span></section>
 <p class="notice">عرض توضيحي بأرقام اصطناعية. لا يعكس إنجازات الطلاب أو درجاتهم الفعلية.</p>
 <div class="duo">${[1,2].map(n=>{
  const start=(n-1)*6,items=done.slice(start,start+6),count=items.reduce((a,b)=>a+b,0)
  return `<article class="card cup"><div class="row"><h2>الشعبة ${n}</h2><strong>${Math.round(count*100/18)}٪</strong></div><p>${count} من 18 محطة</p>${items.map((v,i)=>`<div class="line"><span>فريق ${start+i+1}</span><div class="progress">${[1,2,3].map(j=>`<i class="${j<=v?'done':''}"></i>`).join('')}</div><b><bdi>${v}/3</bdi></b></div>`).join('')}</article>`
 }).join('')}</div>`
}

const tips=['اجعل الأسئلة تدريبية أصلية مع شرح موجز لكل إجابة.','استخدم حقولًا يعدّلها المستخدم للمواقع وأرقام الخدمات ولا تخترع أرقامًا.','وضّح أن الأوزان أمثلة تعليمية قابلة للتعديل، واطلب التأكد من بوابة القبول.','استخدم أمثلة افتراضية بلا بيانات مالية حقيقية.','استخدم خدمات افتراضية من دون أرقام حقيقية واطلب إدخال الأرقام المعتمدة محليًا.','استخدم مدخلات افتراضية فقط. اشرح أن المثال تعليمي ولا يعالج أو يشخص أو يحدد أهدافًا صحية للقاصرين.','استخدم نصوصًا يُدخلها المستخدم من مصدر موثوق ولا تولّد نصوصًا دينية من الذاكرة.','اجعل سعر الوقود والمسافة قابلين للتعديل والنتائج تقديرية.','اجعل الصوت اختياريًا متاحًا بعد ضغط زر البدء.','اجعل الأسعار والضريبة افتراضية قابلة للتعديل، من دون بيع حقيقي.','استخدم فرقًا خيالية بلا أسماء أفراد.','اعرض إشارات الخطر في أمثلة قصيرة خيالية غير قابلة للإرسال. لا روابط ولا علامات تجارية ولا صفحات دخول أو جمع بيانات.']
const improve=[
 ['وضع ليلي','أضف مفتاحًا لوضع ليلي عالي التباين واحترم تفضيل النظام.'],
 ['وضوح الألوان','حسّن الألوان والقراءة في الشمس، واستخدم النص بجوار رموز الحالات.'],
 ['تنبيه صوتي','أضف صوتًا قصيرًا عند النجاح بعد تفاعل المستخدم مع خيار تعطيله.'],
 ['مشاركة النتيجة','أضف مشاركة يدوية لملخص النتيجة في واتساب عبر قائمة مشاركة الجهاز مع بديل النسخ. استبعد أي بيانات شخصية.']
]
function prompts(){
 const a=projects[team-1]
 const base=`أنشئ تطبيق ويب عربيًا اسمه «${a.title}» (${a.tag}). سلّم ملف index.html واحدًا كاملًا داخل كتلة HTML، يحتوي CSS وJavaScript دون مكتبات أو خوادم أو طلبات شبكة. صمّم واجهة RTL للجوال تعمل من عرض 320 بكسل، بأهداف لمس واضحة وحقول 16px على الأقل. نفّذ هذه الوظائف فعلًا:\n${a.features.map(f=>'• '+f).join('\n')}\n${tips[team-1]} عالج المدخلات الفارغة والخاطئة. دع التطبيق يعمل في الذاكرة إذا مُنع التخزين المحلي. استخدم بيانات تجريبية خيالية دون أسماء أو أرقام هواتف أو معلومات شخصية. لا ترسل أي شيء تلقائيًا ولا تنشئ روابط تواصل جاهزة. اختبر كل زر ثم اقترح ثلاث خطوات لاختبار الناتج.`
 const modify=`في تطبيقي «${a.title}»، حافظ على الوظائف الحالية. أعِد الملف كاملًا مدمجًا في index.html دون اتصال خارجي أو معلومات شخصية. ${tips[team-1]} `
 return [base,modify+'سأصف لك المشكلة وخطوات تكرارها، ثم ألصق الكود بعد إزالة أي بيانات خاصة. حدّد السبب وعالجه واشرح كيف أتحقق من الإصلاح.',...improve.map(p=>modify+p[1]),modify+a.challenge]
}
function helper(){
 const a=projects[team-1],list=prompts()
 return `<div class="tabs">${['الأساسي','التحسين','التحدّي'].map((v,i)=>`<button data-level="${i}" aria-pressed="${level===i}">${v}</button>`).join('')}</div>
 ${level===0?`<ol class="steps"><li>انسخ الأمر وافتح الأداة التي تستخدمها.</li><li>الصقه بنفسك واطلب الملف كاملًا.</li><li>انسخ كود HTML وشغّله في المختبر.</li></ol>
 <details><summary>اقرأ الأمر المخصص لمشروعك</summary><p class="prompt">${list[0]}</p></details>
 <div class="actions"><button data-prompt="0" class="btn main">${icon('copy')}نسخ الأمر الذهبي الجاهز</button>
 <button data-prompt="1" class="btn outline">أصلح لي خطأ في الكود</button></div>`:
 level===1?`<p>اضغط لنسخ التحسين، ثم ألصقه في محادثة مشروعك.</p><div class="actions">${improve.map(([t],i)=>`<button data-prompt="${i+2}" class="btn outline">${icon('copy')}${t}</button>`).join('')}</div>`:
 `<h3>تحدّي التميّز الاختياري</h3><p>${a.challenge}</p><button class="btn main" data-prompt="6">${icon('copy')}نسخ أمر التحدّي</button><p class="meta">أظهر الميزة للمعلم لترشيح مشروعك لوسام التميّز في المتجر.</p>`}
 <div class="actions"><a class="btn outline" href="https://gemini.google.com/" rel="noreferrer noopener" target="_blank">فتح Gemini</a>
 <a class="btn outline" href="https://chatgpt.com/" rel="noreferrer noopener" target="_blank">فتح ChatGPT</a></div>
 <p class="meta">تفتح الأداة من دون إرسال الأمر. احذف أي بيانات شخصية من الكود قبل مشاركته.</p>`
}
function work(lab=false){
 if(!team)return `<section class="intro"><div><h1>${lab?'المختبر':'مهمتي'}</h1><p>اختر فريقك ودورك أولًا.</p></div>${start()}</section>`
 const a=projects[team-1],r=roles[role],s=stages[stage];section=team<=6?1:2
 return `<section class="intro"><div class="pair">${tile(a)}<div><span class="kicker">الشعبة ${section} · فريق ${team}</span><h1>${a.title}</h1></div></div>
 <button class="btn outline" data-change>تغيير الفريق أو الدور</button></section>
 <section class="station"><div><label for="phase">محطة العمل</label>
 <select id="phase">${stages.map((v,i)=>`<option value="${i}"${i===stage?' selected':''}>${v[3]} · ${v[1]} ديسمبر</option>`).join('')}</select></div>
 <div><b>${s[0]} ${s[1]} ديسمبر · ${s[2]} رجب</b><p>${s[4]} ${s[5]}</p></div>
 <a class="btn golden" href="${lab?'#task':'#lab'}">${icon(lab?'task':'lab')}${lab?'العودة لمهمتي':'المختبر والتسليم'}</a></section>
 ${lab?'<div id="lab"></div>':`<div class="duo task">
 <article class="card"><span class="kicker">دورك في الفريق</span><h2>${r[0]}</h2>
 <p>${r[1]}</p><div class="notice"><b>دليل إنجازك</b><br>${r[2]}.</div>
 <h3>كيف تجمع 15 درجة؟</h3>
 ${['نفّذ دورك وقدّم الدليل','اشرح أمرًا غيّر نتيجة التطبيق','أجب عن سؤال المناقشة'].map(t=>`<div class="line">${t}<b>5</b></div>`).join('')}
 <p class="meta"><b>تدرّب في 20 ثانية</b><br>${r[3]}</p></article>
 <article class="card"><span class="kicker">مساعد بناء التطبيق</span><h2>أوامر الذكاء الاصطناعي</h2><div id="helper">${helper()}</div></article>
 </div><section class="card guide"><h2>متطلبات ${a.title}</h2><ul class="ticks">${a.features.map(x=>`<li>${x}</li>`).join('')}</ul>
 <details><summary>أدوار زملائك في الفريق</summary><ul>${rolesFor(team).filter(i=>i!==role).map(i=>`<li>${roles[i][0]}</li>`).join('')}</ul></details>
 <div class="actions"><a href="#lab" class="btn main">${icon('lab')}جرّب التطبيق وسلّم</a><a href="#guide" class="btn outline">كل الدرجات والمواعيد</a><button class="btn plain" data-forget>نسيان اختياري</button></div></section>`}`
}
$('#nav').innerHTML=Object.entries(screens).map(([i,t])=>`<a href="#${i}">${icon(i)}${t}</a>`).join('')
$('#teach').insertAdjacentHTML('afterbegin',icon('book'))

 // Prepare a same-origin offline copy in advance so the native download stays
 // inside the user's click gesture, including in a mobile browser.
 let teacherBlob
 function prepareTeacher(){
  const link=$('[data-teacher-file]')
  if(!link||location.protocol==='file:')return
  if(teacherBlob){link.href=teacherBlob;return}
  fetch('Teacher.html',{credentials:'omit',redirect:'error'}).then(async response=>{
   if(!response.ok)throw Error()
   const content=await response.text()
   if(!content.includes('alquds-grades-v1')||!content.includes('Content-Security-Policy'))throw Error()
   teacherBlob=URL.createObjectURL(new Blob([content],{type:'application/octet-stream'}))
   link.href=teacherBlob
  }).catch(()=>{ /* The static download link works without a Blob. */ })
 }

function render(){
 const hash=location.hash.slice(1)
 if(hash==='content'){main.focus();return}
 const deep=/^team-([1-9]|1[0-2])$/.exec(hash)
 if(modal.open)modal.close()
 const route=Object.hasOwn(screens,hash)||hash==='teacher'||hash==='guide'?hash:'home'
 pending=route==='lab'?'lab':'task'
 document.querySelectorAll('.top a').forEach(a=>{
   if(a.getAttribute('href')==='#'+route)a.setAttribute('aria-current','page')
   else a.removeAttribute('aria-current')
 })
 main.innerHTML=({home,guide,teacher:()=>guide(true),apps:()=>storefront(),cup,task:()=>work(),lab:()=>work(true)})[route]()
 if(route==='teacher')prepareTeacher()
 document.title=route==='home'?'هاكاثون ثانوية القدس 2026':`${main.querySelector('h1').innerText} · ثانوية القدس`
 if(route==='lab'&&team)window.renderLab($('#lab'),{team,section,app:projects[team-1].title,role:roles[role][0],stage:stages[stage][3],copy,toast})
 main.focus({preventScroll:true});scrollTo(0,0)
 if(deep){history.replaceState(null,'','#home');pickRole(+deep[1])}
 else if(!team&&['lab','task'].includes(route))pickTeam()
}
document.addEventListener('change',e=>{
 if(e.target.id==='phase'){stage=+e.target.value;render()}
})
document.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if('start'in d){if(team)go(pending);else pickTeam()}
 if('change'in d){if(!modal.open)choice=section;pickTeam()}
 if('class'in d){choice=+d.class;pickTeam()}
 if('team'in d)pickRole(+d.team)
 if('role'in d)selectRole(+d.choice,+d.role)
 if('level'in d){level=+d.level;$('#helper').innerHTML=helper();$(`[data-level="${level}"]`).focus({preventScroll:true})}
 if('prompt'in d)await copy(prompts()[+d.prompt])
 if('filter'in d){filter=+d.filter;main.innerHTML=storefront();$(`[data-filter="${filter}"]`).focus({preventScroll:true})}
 if('share'in d)share(+d.share)
 if('native'in d)try{await navigator.share({url:publicLink})}catch(err){if(err.name!=='AbortError')$('#feedback').textContent='انسخ الرابط للمشاركة.'}
 if('link'in d&&await copy(publicLink))$('#feedback').textContent='نُسخ الرابط'
 if('close'in d)modal.close()
 if('forget'in d){try{localStorage.removeItem(key)}catch{}team=role=undefined;go('home');toast('أُزيل اختيار الفريق والدور. مسوداتك مستقلة.')}
})
window.addEventListener('hashchange',render)
render()
})();
