(function access(){
 'use strict'
 // Opted in by the separately authorized same-origin service only. The static
 // site does not load Google's widget or make calls to unavailable API routes.
 const enabled=!!document.querySelector('meta[name="quds-service"][content="v3"]')&&location.protocol==='https:'
 const guest=Object.freeze({role:'guest'})
 let current=guest
 async function call(path,payload,method=payload===undefined?'GET':'POST'){
   if(!enabled||!/^[-a-z0-9/]+$/.test(path))throw Error('خدمة الحسابات غير مفعّلة.')
   const r=await fetch('/api/'+path,{
    method,cache:'no-store',credentials:'same-origin',redirect:'error',referrerPolicy:'no-referrer',
    headers:{'X-Quds-Request':'portal',...(payload===undefined?{}:{'Content-Type':'application/json'})},
    body:payload===undefined?undefined:JSON.stringify(payload)
   })
   if(!r.ok){
    if(r.status===401&&current.role!=='guest'){current=guest;location.replace('./#account');location.reload()}
    throw Error(r.status===409?'تغيّر الإصدار أو تعذّر الربط. أعد فتح الصفحة للتحقق.':'تعذّر التحقق من الحساب أو الصلاحية.')
   }
   return r.json()
 }
 async function ensure(){
   if(!enabled)return
   try{current=await call('session')}catch{current=guest}
 }
 async function logout(){
   try{await call('logout',{})}catch{document.querySelector('#toast').textContent='تعذّر إنهاء الجلسة.'}
   current=guest
   try{sessionStorage.removeItem('alquds.selection.v3')}catch{}
   location.replace('./#home');location.reload()
 }
 function canUse(p){
  return !!p&&current.role==='student'&&current.team===p.team&&current.slot===window.qudsDirectory[p.team-1].members.findIndex(m=>m.role===p.role)
 }
 async function account(host){
  host.innerHTML=`<section class="card account"><h1>حساب المدرسة</h1><div id="account-area"></div><p id="account-note" role="alert"></p><a href="#home" class="mini-link">العودة للفرق</a></section>`
  const area=document.querySelector('#account-area'),note=document.querySelector('#account-note')
  if(!enabled){area.textContent='القراءة العامة متاحة. لم يُربط الموقع بخادم هوية Google معتمد بعد.';return}
  if(current.role==='guest'){
    try{
     const {clientId,nonce}=await call('nonce',{})
     if(!area.isConnected)return
     if(!window.google?.accounts?.id)await new Promise((resolve,reject)=>{
       const tag=document.createElement('script')
       tag.src='https://accounts.google.com/gsi/client';tag.async=true
       tag.onload=resolve;tag.onerror=reject
       document.head.append(tag)
     })
     if(!area.isConnected)return
     google.accounts.id.initialize({client_id:clientId,nonce,auto_select:false,callback:async response=>{
       if(!area.isConnected)return
       try{await call('login',{credential:response.credential});location.reload()}
       catch{note.textContent='تعذّر التحقق من حساب Google. حاول مجددًا.'}
     }})
     area.innerHTML='<p>سجّل بحساب Google الخاص بك. يلزم ربط مدرسي معتمد لاستخدام التسليم والرصد.</p><div id="google-signin"></div>'
     google.accounts.id.renderButton(document.getElementById('google-signin'),{theme:'outline',size:'large',width:Math.min(320,area.clientWidth),locale:'ar'})
    }catch{note.textContent='تعذّر تحميل تسجيل Google.'}
    return
  }
  if(current.role==='pending'){
   area.innerHTML=`<p>اكتب اسمك كما يظهر في السجل. الاسم للطلب فقط. يعتمد الربط على عضوية حسابك الموثّقة.</p>
    <form id="bind"><label for="requested">الاسم</label><input id="requested" required maxlength="120" autocomplete="name"><button class="btn main" type="submit">طلب ربط الحساب</button></form>`
   document.querySelector('#bind').onsubmit=async e=>{
    e.preventDefault()
    const field=document.querySelector('#requested')
    try{
     await call('register',{name:field.value.trim()})
     location.replace('./#task');location.reload()
    }catch{note.textContent='لم يُعتمد الربط. يمكنك تصفح تقدّم الفرق العام.'}
   }
  }else area.innerHTML=`<p>تم التحقق من الحساب.</p><a href="${current.role==='teacher'?'#teacher':'#task'}" class="btn main">${current.role==='teacher'?'لوحة المعلم':'بطاقتي الشخصية'}</a>`
  if(current.role==='student'){
   const card=area.querySelector('a[href="#task"]')
   card.onclick=e=>{e.preventDefault();location.replace('./#task');location.reload()}
  }
  const out=document.createElement('button');out.className='btn outline';out.textContent='تسجيل الخروج';out.onclick=logout;area.append(out)
 }
 async function studentView(target,p){
   if(!target||!canUse(p))return
   try{
    const result=await call('me')
    if(!target.isConnected||!canUse(p))return
    const display=v=>Number.isFinite(v)?v:'بانتظار الرصد'
    target.innerHTML='<h3>رصدي الخاص</h3><p></p><h3>نشاطي المسجّل</h3><ul></ul>'
    target.querySelector('p').textContent=`التطبيقات العملية ${display(result.group)} من 25 · المهام ${display(result.individual)} من 15 · المجموع ${display(result.total)} من 40`
    const ul=target.querySelector('ul')
    for(const item of result.activity){
      const li=document.createElement('li')
      li.textContent=item.at+' · '+(item.action==='delete'?'حذف تسليم':'حفظ تسليم')+' · الإصدار '+item.revision
      ul.append(li)
    }
    if(!result.activity.length)ul.textContent='لا توجد تسليمات مسجلة باسمك حتى الآن.'
   }catch{if(target.isConnected)target.textContent='تعذّرت قراءة الرصد الخاص.'}
 }
 async function submission(el,p,source){
  if(!el||!canUse(p))return
  try{
   if(!current.canSubmit){el.textContent="يقتصر تعديل تسليم الفريق على من فوّضه المعلم.";return}
   const path='teams/'+p.team+'/submission'
   const result=await call(path)
   if(!el.isConnected||!canUse(p))return
   el.innerHTML=`<h2>تسليم الفريق</h2><p></p><div class="actions">
    <button class="btn main" data-submit-project>حفظ نسخة الفريق</button>
    <button class="btn outline" data-remove-project>حذف النسخة الحالية</button></div>`
   el.querySelector('p').textContent=result.exists?'النسخة الحالية · '+result.revision:'لا يوجد تسليم حالي.'
   const save=el.querySelector('[data-submit-project]'),remove=el.querySelector('[data-remove-project]')
   remove.disabled=!result.exists
   const write=async deleting=>{
    if(!canUse(p))return
    const html=deleting?'':source()
    if(!deleting&&!html)return
    if(!confirm(deleting?'تأكيد حذف التسليم الحالي للفريق؟':'حفظ الملف الحالي كتسليم مشترك للفريق؟'))return
    save.disabled=remove.disabled=true
    try{
     await call(path,{base:result.revision,...(deleting?{}:{html})},deleting?'DELETE':'PUT')
     if(el.isConnected)await submission(el,p,source)
    }catch{el.querySelector('p').textContent='تعذّر الحفظ. أعد فتح المختبر للتحقق من آخر نسخة.'}
   }
   save.onclick=()=>write(false);remove.onclick=()=>write(true)
  }catch{if(el.isConnected)el.textContent='تعذّر التحقق من صلاحية تسليم الفريق.'}
 }
 window.QudsAccess=Object.freeze({enabled,call,ensure,logout,canUse,account,studentView,submission,get active(){return current}})
})();
