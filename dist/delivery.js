/* Project access is always decided by the server. The session and outstanding
 * request live only in this document. No storage, deep links, or auto-send. */
window.createQudsDelivery = function(onTeam){
  'use strict';
  const endpoint='https://ctffoxgbncavejqjqisj.supabase.co/functions/v1/quds-submit';
  const $=s=>document.querySelector(s);
  let gate='checking', room=null, expiry, loginPending=false, alert='';
  const expired='انتهت الجلسة. ادخل برمز المشروع لاستعادة إيصالات الفريق.';
  const isTeam=n=>Number.isInteger(n)&&n>=1&&n<=12;
  const ticketOK=(v,n)=>v?.team===n&&Number.isSafeInteger(v.version)&&v.version>0&&
    typeof v.receipt==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v.receipt)&&
    (v.confirmed===null||typeof v.confirmed==='string'&&Number.isFinite(Date.parse(v.confirmed)));
  const history=(x,n)=>{
    if(x?.team!==n||!isTeam(n)||!Number.isSafeInteger(x.until)||x.until<=Date.now()||
       !Array.isArray(x.items)||!x.items.every(v=>ticketOK(v,n)))throw Error();
    return x.items.slice().sort((a,b)=>b.version-a.version);
  };
  async function post(action,data,auth){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
    try{
      const headers={'Content-Type':'application/json'};
      if(auth)headers['x-quds-session']=auth;
      const result=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
        cache:'no-store',headers,signal:controller.signal,body:JSON.stringify({action,data})});
      if(!result.ok)throw Object.assign(Error(),{status:result.status});
      return await result.json();
    }finally{clearTimeout(timer)}
  }
  async function start(){
    if(room||loginPending)return;
    gate='checking';paint();
    try{
      const result=await post('status',{});
      gate=result?.ready===true&&result.version===1?'ready':'closed';
    }catch{gate='offline'}
    paint();
  }
  function close(message,notify){
    const previous=room;
    if(!previous)return;
    room=null;clearTimeout(expiry);
    previous.editor?.discard();
    const auth=previous.auth;
    previous.auth='';previous.attempt=null;previous.sent=null;previous.items=[];
    alert=message;
    onTeam(0);
    if(notify)post('logout',{},auth).catch(()=>{
      if(!room){alert='أُغلقت الجلسة على هذا الجهاز. تعذّر تأكيد الخروج من الخادم.';paint()}
    });
  }
  function checkTime(){
    if(!room)return;
    clearTimeout(expiry);
    const time=room.until-Date.now();
    if(time<=0)close(expired,false);
    else expiry=setTimeout(checkTime,Math.min(time,24*60*60*1000));
  }
  async function login(){
    const input=$('#project-code');
    if(!input||gate!=='ready'||room||loginPending)return;
    const raw=input.value.trim().replace(/[-\s]/g,'').toUpperCase();
    input.value='';
    if(!/^[A-HJ-NP-Z2-9]{20}$/.test(raw)){
      alert='راجع رمز مشروعك المكوّن من 20 حرفًا ورقمًا.';paint();$('#project-code')?.focus();return;
    }
    loginPending=true;alert='';paint();
    try{
      const x=await post('login',{code:raw.match(/.{4}/g).join('-')});
      if(typeof x?.session!=='string'||!x.session||/\s/.test(x.session))throw Error();
      const items=history(x,x.team);
      room={auth:x.session,team:x.team,until:x.until,items,attempt:null,sent:null,busy:false,notice:''};
      checkTime();
      if(room)onTeam(room.team);
    }catch(err){
      alert=err.status===429?'محاولات كثيرة. انتظر قليلًا قبل المحاولة التالية.':
        [400,401,403].includes(err.status)?'تعذّر قبول الرمز. راجعه مع المعلّم.':'تعذّر الاتصال. لم يبدأ الدخول.';
    }finally{loginPending=false;paint()}
  }
  function same(a,b){return a&&a.idea===b.idea&&a.url===b.url&&a.html===b.html}
  async function act(send){
    checkTime();
    const r=room;
    if(!r||r.busy||!r.editor)return;
    if(send){
      const proposal=r.editor.proposal();
      if(!proposal)return;
      if(same(r.sent,proposal)){showReceipt();return}
      if(r.attempt&&!same(r.attempt,proposal)){
        r.notice='تغيّرت المسودة بعد انقطاع الاتصال. حدّث الإيصالات قبل إرسال نسخة أخرى.';
        paint();return;
      }
      const base=r.items[0]?.version||0;
      if(!window.confirm(r.attempt?'إعادة المحاولة نفسها للتحقق من الإيصال؟':
         'تسليم نسخة جديدة للفريق '+r.team+' وإتاحتها للمعلّم؟ ستبقى النسخ السابقة محفوظة.'))return;
      if(!r.attempt)r.attempt={...proposal,base,request:crypto.randomUUID()};
    }
    r.busy=true;r.notice=send?'جارٍ التحقق من الحفظ…':'جارٍ تحديث الإيصالات…';paint();
    try{
      const res=await post(send?'submit':'overview',send?r.attempt:{},r.auth);
      if(room!==r)return;
      if(send){
        const t=res?.ticket;
        if(!ticketOK(t,r.team)||t.version!==r.attempt.base+1)throw Error();
        r.items=[t,...r.items.filter(v=>v.receipt!==t.receipt)].sort((a,b)=>b.version-a.version);
        r.sent=r.attempt;r.attempt=null;
        r.notice=res.replay?'استُعيد الإيصال دون تكرار التسليم.':'حُفظت النسخة في البوابة.';
      }else{
        r.items=history(res,r.team);r.until=res.until;checkTime();
        // Keep the retry ID for the same draft until its response is known.
        // A newer reconciled base protects a deliberately changed draft.
        if(r.attempt&&!same(r.attempt,r.editor.read()))r.attempt=null;
        r.notice='حُدّث سجل الفريق.';
      }
      paint();if(send)showReceipt();
    }catch(err){
      if(room!==r)return;
      if([401,403].includes(err.status)){close(expired,false);return}
      if(send&&[400,409,413,422].includes(err.status)){
        r.attempt=null;
        r.notice=err.status===409?'وصلت نسخة أخرى. حدّث الإيصالات قبل تسليم نسخة جديدة.':'تعذر قبول النسخة. راجع الرابط والملف والفكرة.';
      }else r.notice=err.status===429?'انتظر قليلًا قبل إعادة المحاولة.':send?
        'لم يتأكد الحفظ. أعد التحقق بنفس المحتوى أو حدّث الإيصالات.':'تعذّر التحديث. يظهر آخر سجل معروف فقط.';
    }finally{if(room===r){r.busy=false;paint()}}
  }
  function showReceipt(){
    const target=$('[data-receipt]');
    if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'center'})}
  }
  function paint(){
    const box=$('#project-door');
    if(!box)return;
    box.dataset.gate=room?'active':gate;
    if(!room){
      if(gate==='checking'){box.textContent='جارٍ التحقق من التسليم…';return}
      if(gate==='closed'){box.innerHTML='<span><b>التسليم لم يُفتح بعد</b><small>عند فتحه ستدخل برمز مشروعك فقط.</small></span>';return}
      if(gate==='offline'){
        box.innerHTML='<span>تعذّر التحقق من التسليم.</span><button class="btn outline" type="button">تحديث</button>';
        box.querySelector('button').onclick=start;return;
      }
      box.innerHTML='<div class="gate-content"><label for="project-code">رمز المشروع</label>'+
        '<div class="gate-fields"><input id="project-code" type="password" dir="ltr" maxlength="32" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="••••-••••-••••-••••-••••">'+
        '<button class="btn main" type="button" data-login>دخول فريقي</button></div><small role="status"></small></div>';
      const input=$('#project-code'),button=$('[data-login]');
      input.disabled=button.disabled=loginPending;
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();login()}};
      button.onclick=login;
      box.querySelector('small').textContent=loginPending?'جارٍ التحقق…':alert;
      return;
    }
    const r=room;
    box.innerHTML='<div class="gate-content"><div class="row"><b>الفريق '+r.team+'</b>'+
      '<button type="button" data-logout>خروج</button></div><div data-history></div>'+
      '<button type="button" data-overview>تحديث الإيصالات</button><small role="status"></small></div>';
    const list=$('[data-history]');
    if(!r.items.length)list.textContent='لا توجد إيصالات لفريقك بعد.';
    for(const t of r.items){
      const row=document.createElement('article');
      row.innerHTML='<div class="row"><strong data-version></strong><small data-confirmed></small></div><bdi dir="ltr" tabindex="-1" data-receipt></bdi>';
      row.querySelector('strong').textContent='إيصال النسخة '+t.version;
      row.querySelector('small').textContent=t.confirmed?'أكّد المعلّم الاطلاع':'بانتظار تأكيد المعلّم';
      row.querySelector('bdi').textContent=t.receipt;list.append(row);
    }
    box.querySelector('small[role]').textContent=r.notice;
    $('[data-logout]').onclick=()=>close('تم الخروج. للدخول مجددًا استخدم رمز مشروعك.',true);
    const refresh=$('[data-overview]');refresh.disabled=r.busy;refresh.onclick=()=>act(false);
    const send=$('[data-submit]');
    if(send){
      send.disabled=r.busy;send.onclick=()=>act(true);
      send.textContent=r.attempt?'إعادة التحقق من التسليم':same(r.sent,r.editor.read())?'عرض الإيصال':'سلّم مشروعك';
      $('[data-send-state]').textContent=r.notice;
    }
  }
  function mount(editor){
    if(room&&editor){room.editor=editor;editor.onEdit(()=>{
      const send=$('[data-submit]');if(room&&send&&!room.busy){
        send.textContent=room.attempt?'إعادة التحقق من التسليم':same(room.sent,editor.read())?'عرض الإيصال':'سلّم مشروعك';
        $('[data-send-state]').textContent='';
      }
    })}
    paint();
  }
  window.addEventListener('pagehide',()=>{
    if(room)close('',false);
    const field=$('#project-code');if(field)field.value='';
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkTime()});
  return {start,mount,team:()=>room?.team||0};
};
