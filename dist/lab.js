/* Student HTML lab. Only trusted static UI uses innerHTML. The preview is
 * discarded on edit. No student source is inserted into the parent document. */
(() => {
  'use strict';
  const maxSize = 1024 * 1024;
  const policy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'; worker-src 'none'; frame-src 'none'; manifest-src 'none'";
  const header = rules => '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' + rules + '"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1">';
  const escaped = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // srcdoc receives a unique opaque origin. The surrounding policy also
  // limits where a preview frame may navigate, including in the Blob tab.
  function wrapper(documentHTML) {
    return header(policy.replace("frame-src 'none'", "frame-src about:")) +
      '<title>معاينة معزولة · مختبر القدس</title><style>body{margin:0}iframe{display:block;border:0;width:100%;height:100vh;height:100dvh}</style>' +
      '<iframe title="معاينة التطبيق" sandbox="allow-scripts" referrerpolicy="no-referrer" srcdoc="' + escaped(documentHTML) + '"></iframe></html>';
  }

  // Keep this transport compatible with the delivery form. No credentials,
  // identities, version or receipt fields belong in a portable local draft.
  const format='quds-project-v1', maxKit=6500000;
  function directLink(raw){
    if(!raw)return true;
    try{
      const u=new URL(raw);
      return raw.length<=1500&&raw.startsWith('https://')&&u.protocol==='https:'&&u.hostname.includes('.')
        &&!u.username&&!u.password&&!u.search&&!u.hash&&!u.port&&!/[\\\s@?#\u0000-\u001f\u007f]/.test(raw)
        &&!/\/apps\/team-\d+\/?(index\.html)?$/i.test(u.pathname);
    }catch{return false}
  }
  function problem(d,team){
    if(!d||typeof d!=='object'||Array.isArray(d)||d.format!==format||
       Object.keys(d).sort().join('|')!=='format|html|idea|team|url'||
       !Number.isInteger(d.team)||d.team<1||d.team>12||
       [d.idea,d.url,d.html].some(v=>typeof v!=='string'))return 'اختر حزمة مشروع صالحة من بوابة القدس.';
    if(d.team!==team)return 'الحزمة تخص فريقًا آخر. اختر فريقها أولًا.';
    if(d.idea.length>800)return 'اختصر الفكرة إلى 800 حرف.';
    if(/@|#join[=/]|[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e]/.test(d.idea))return 'أزل بيانات الاتصال والدعوات من الفكرة.';
    if(!directLink(d.url))return 'أضف رابط HTTPS مباشرًا دون رموز أو معاملات أو رابط بطاقة الفريق.';
    if(new Blob([d.html]).size>maxSize)return 'الحد الأقصى لملف HTML هو 1 ميغابايت.';
    if(d.html&&(!/<[a-z][a-z0-9:-]*[\s/>]/i.test(d.html)||d.html.includes('\0')))return 'راجع كود HTML قبل الحفظ.';
    if(!d.idea.trim()&&!d.url&&!d.html)return 'اكتب الفكرة أو أضف رابطًا أو ملفًا.';
    return '';
  }
  const editors=new Map();
  window.renderLab=(root,team,icon,active=false)=>{
    root.innerHTML=`<p>${active?'أدخل رابط HTTPS مباشرًا أو أرفق ملف HTML حتى 1 ميغابايت. لا يقبل النموذج إرفاق صور أو فيديو.':'افتح ملفًا أو الصق الكود. لن يُرفع أي شيء.'}</p>
      <input type="file" hidden data-file accept=".html,.htm,text/html">
      <button class="btn outline" type="button" data-open>${icon('send')}اختيار ملف HTML</button>
      <textarea dir="ltr" data-editor aria-label="كود HTML" placeholder="<!doctype html>" autocapitalize="off" autocomplete="off" spellcheck="false" rows="5" maxlength="1048576"></textarea>
      <div class="actions"><button type="button" class="btn main" data-run>${icon('play')}معاينة</button>
      <button type="button" class="btn outline" data-save hidden>${icon('send')}حفظ الملف</button></div>
      <p class="status" role="status"></p><div data-screen></div>
      <div class="actions" data-controls hidden><button type="button" class="btn outline" data-expand>صفحة مستقلة</button>
       <button type="button" class="mini" data-stop aria-label="إيقاف المعاينة">${icon('close')}</button></div>
      <details id="kit" ${active?'open':''}><summary>${icon('task')}${active?'تسليم الفريق':'حزمة الفريق'} ${team}</summary>
       <div class="kit-body">
        <small>${active?'التصدير يحفظ نسخة محلية. راجع عملك ثم اضغط «سلّم مشروعك» لإرساله.':'احفظ الفكرة والرابط والكود في ملف JSON قبل تحديث الصفحة. لا يُرسل الملف إلى المعلّم.'}</small>
        <label>فكرة المشروع<textarea data-idea maxlength="800" rows="3" autocomplete="off" placeholder="ما المشكلة التي يحلّها تطبيقكم؟"></textarea></label>
        <label>رابط المشروع<input type="url" data-url dir="ltr" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1500" placeholder="https://"></label>
        <div class="actions"><button type="button" class="btn main" data-export-kit>${icon('send')}تصدير</button>
        <button type="button" class="btn outline" data-import-kit>استيراد</button></div>
        <input type="file" hidden data-kit-file accept=".json,application/json">
        <p data-kit-state class="status" role="status"></p>
        ${active?'<button type="button" class="btn main" data-submit>سلّم مشروعك</button><p role="status" class="status" data-send-state></p>':''}
       </div>
      </details>`;
    const el=name=>root.querySelector('[data-'+name+']');
    const code=el('editor'),file=el('file'),info=root.querySelector('.status'),preview=el('screen');
    const idea=el('idea'),url=el('url'),kitFile=el('kit-file'),state=el('kit-state');
    const draft=()=>({format,team,idea:idea.value,url:url.value,html:code.value});
    const existing=editors.get(team);
    if(existing){code.value=existing.html;idea.value=existing.idea;url.value=existing.url}
    const note=(text,error=false)=>{state.textContent=text;state.toggleAttribute('data-error',error)};
    let edited;
    const remember=()=>{note('');editors.set(team,draft());edited?.()};
    idea.oninput=url.oninput=remember;
    let current='';
    function stop(){preview.replaceChildren();current='';el('controls').hidden=true;info.textContent=''}
    window.stopQudsLab=stop;
    function changed(){
      stop();
      remember();el('save').hidden=!code.value.trim();
      if(new Blob([code.value]).size>maxSize){info.textContent='الحد الأقصى 1 ميغابايت.';el('save').hidden=true;return}
      if(code.value.trim())info.textContent='احفظ الملف قبل تحديث الصفحة.';
    }
    changed();
    code.oninput=changed;
    el('open').onclick=()=>file.click();
    file.onchange=async()=>{
      const f=file.files?.[0];file.value='';if(!f)return;
      if(!f.size||f.size>maxSize||!/\.html?$/i.test(f.name)){info.textContent='اختر ملف HTML صالحًا حتى 1 ميغابايت.';return}
      try{
        const contents=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
        if(!code.isConnected)return;
        if(code.value.trim()&&!window.confirm('استبدال الكود الحالي بهذا الملف؟'))return;
        code.value=contents;changed();
      }catch{info.textContent='تعذّرت قراءة الملف. الصق النص مباشرة.'}
    };
    function source(){
      const html=code.value;
      if(!html.trim()){info.textContent='اختر ملفًا أو الصق الكود أولًا.';code.focus();return ''}
      if(new Blob([html]).size>maxSize){info.textContent='الحد الأقصى 1 ميغابايت.';return ''}
      return html;
    }
    el('run').onclick = () => {
      const html = source();
      if (!html) return;
      const frame = document.createElement('iframe');
      if (!('sandbox' in frame && 'srcdoc' in frame)) {
        info.textContent = 'يلزم متصفح حديث لدعم المعاينة المعزولة.';
        return;
      }
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.setAttribute('referrerpolicy', 'no-referrer');
      frame.title = 'معاينة التطبيق المعزولة';
      current = wrapper(header(policy) + html);
      frame.srcdoc = current;
      preview.replaceChildren(frame);
      el('controls').hidden=false;
      info.textContent = 'معاينة محلية معزولة.';
      if (window.innerWidth < 760) preview.scrollIntoView({block:'center'});
    };
    el('stop').onclick = () => { stop(); info.textContent = 'توقفت المعاينة.'; };
    function saveBlob(content, expand, name) {
      const blob = new Blob([content], { type: expand ? 'text/html;charset=utf-8' : name ? 'application/json;charset=utf-8' : 'application/octet-stream' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.rel = 'noopener noreferrer';
      if (expand) link.target = '_blank';
      else link.download = name || 'index.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    el('export-kit').onclick=()=>{
      const data=draft(),error=problem(data,team);
      if(error)return note(error,true);
      saveBlob(JSON.stringify(data,null,2),false,'quds-team-'+team+'.json');
      note('جُهّز ملف الحزمة للحفظ على جهازك.');
    };
    el('import-kit').onclick=()=>kitFile.click();
    kitFile.onchange=async()=>{
      const f=kitFile.files?.[0];kitFile.value='';if(!f)return;
      if(!f.size||f.size>maxKit||!/\.json$/i.test(f.name))return note('اختر ملف JSON حتى 6.5 ميغابايت.',true);
      let data;
      try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()))}
      catch{return note('تعذّرت قراءة الحزمة. اختر ملف JSON صالحًا.',true)}
      if(!code.isConnected)return;
      const error=problem(data,team);
      if(error)return note(error,true);
      if((idea.value||url.value||code.value)&&!window.confirm('استبدال مسودة هذا الفريق بمحتوى الحزمة؟'))return;
      idea.value=data.idea;url.value=data.url;code.value=data.html;
      changed();
      note('استُعيدت الحزمة على جهازك دون تشغيل أو إرسال.');
    };
    el('expand').onclick = () => { if (current) saveBlob(current, true); };
    el('save').onclick = () => {
      const html = source();
      if (html) saveBlob(html, false);
    };
    if(active)return {
      onEdit:callback=>{edited=callback},
      read:()=>({idea:idea.value,url:url.value,html:code.value}),
      proposal(){
        const error=problem(draft(),team);
        if(error){note(error,true);return null}
        return this.read();
      },
      discard(){
        stop();idea.value=url.value=code.value='';edited=null;editors.delete(team);
      }
    };
  };
})();
