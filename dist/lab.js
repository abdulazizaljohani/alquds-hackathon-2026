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

  const editors=new Map();
  window.renderLab=(root,team,icon)=>{
    root.innerHTML=`<p>افتح ملفًا أو الصق الكود. لن يُرفع أي شيء.</p>
      <input type="file" hidden data-file accept=".html,.htm,text/html">
      <button class="btn outline" type="button" data-open>${icon('send')}اختيار ملف HTML</button>
      <textarea dir="ltr" data-editor aria-label="كود HTML" placeholder="<!doctype html>" autocapitalize="off" autocomplete="off" spellcheck="false" rows="5" maxlength="1048576"></textarea>
      <div class="actions"><button type="button" class="btn main" data-run>${icon('play')}معاينة</button>
      <button type="button" class="btn outline" data-save hidden>${icon('send')}حفظ الملف</button></div>
      <p class="status" role="status"></p><div data-screen></div>
      <div class="actions" data-controls hidden><button type="button" class="btn outline" data-expand>صفحة مستقلة</button>
       <button type="button" class="mini" data-stop aria-label="إيقاف المعاينة">${icon('close')}</button></div>`;
    const el=name=>root.querySelector('[data-'+name+']');
    const code=el('editor'),file=el('file'),info=root.querySelector('.status'),preview=el('screen');
    code.value=editors.get(team)||'';
    let current='';
    function stop(){preview.replaceChildren();current='';el('controls').hidden=true;info.textContent=''}
    window.stopQudsLab=stop;
    function changed(){
      stop();
      if(new Blob([code.value]).size>maxSize){info.textContent='الحد الأقصى 1 ميغابايت.';el('save').hidden=true;editors.delete(team);return}
      editors.set(team,code.value);el('save').hidden=!code.value.trim();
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
    function saveBlob(content, expand) {
      const blob = new Blob([content], { type: expand ? 'text/html;charset=utf-8' : 'application/octet-stream' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.href = url;
      link.rel = 'noopener noreferrer';
      if (expand) link.target = '_blank';
      else link.download = 'index.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
    el('expand').onclick = () => { if (current) saveBlob(current, true); };
    el('save').onclick = () => {
      const html = source();
      if (html) saveBlob(html, false);
    };
  };
})();
