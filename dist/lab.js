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
  window.previewSubmission = (root,html) => {
    if(typeof html!=='string' || new Blob([html]).size>maxSize) return;
    const frame=document.createElement('iframe');
    if(!('sandbox' in frame && 'srcdoc' in frame)) return;
    frame.title='معاينة تسليم معزولة';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.referrerPolicy='no-referrer';
    frame.srcdoc=wrapper(header(policy)+html);
    root.append(frame);
  };
  const sample = `<!doctype html>
<html lang="ar" dir="rtl">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>عداد الإنجاز</title>
<style>
  body {background:#eef7f2; color:#0b4f3a; font:18px system-ui; text-align:center; padding:2rem 1rem}
  output {display:block; font-size:5rem; font-weight:800}
  button {font:inherit; color:white; background:#0b4f3a; border:0; border-radius:1rem; padding:.75rem 1.25rem}
</style>
<h1>عداد الإنجاز</h1>
<p>كم مهمة أنجزت اليوم؟</p>
<output id="count" aria-live="polite">0</output>
<button type="button">أنجزت مهمة</button>
<script>
  const count = document.getElementById('count');
  document.querySelector('button').onclick = () => count.value = Number(count.value) + 1;
</script>
</html>`;
  const inventory = ['صورة مخطط التطبيق', 'توزيع الأدوار', 'النسخة التجريبية', 'اختبار على الجوال', 'ملف index.html', 'فيديو مدته 60 ثانية'];
  const help = ['لا أحتاج مساعدة الآن', 'أحتاج مراجعة الفكرة', 'أحتاج مساعدة في الكود', 'أحتاج مراجعة الواجهة', 'أحتاج مساعدة في التسليم'];
  // Preserve a student's unsaved editor on internal tab switches only.
  const editors = new Map();
  window.renderLab = function renderLab(root, ctx) {
    const {team, section, app, role, stage, toast, copy} = ctx;
    if(!window.QudsAccess.canUse(ctx.student))return;
    const ownerKey = JSON.stringify([section, team, role]);
    const draftKey = 'quds.lab.v1.' + JSON.stringify([section, team, role, stage]);
    root.innerHTML = `
      <div class="lab" dir="rtl">
        <div class="lab-grid">
          <section class="lab-card">
            <h2>مختبر التطبيق</h2>
            <p class="lab-sub" data-identity></p>
            <div class="lab-actions">
              <button type="button" data-upload>رفع ملف HTML</button>
              <input type="file" accept=".html,.htm,text/html" hidden data-file>
              <button type="button" data-example>جرّب مثالًا</button>
            </div>
            <label class="lab-editor">الصق كود التطبيق هنا
              <textarea dir="ltr" rows="10" spellcheck="false" autocorrect="off" autocapitalize="off" autocomplete="off" placeholder="&lt;!doctype html&gt;…" data-code></textarea>
            </label>
            <p class="lab-status" role="status" data-info></p>
            <div class="lab-actions">
              <button class="lab-main" type="button" data-run>تشغيل المعاينة</button>
            </div>
            <p class="lab-hint">احفظ الملف قبل إغلاق الصفحة أو تحديثها. جرّب فقط كودًا تثق به، ولا تُدخل بيانات شخصية فيه.</p>
          </section>
          <section class="lab-card lab-device">
            <div class="lab-row">
              <h2>شاشة الجوال</h2>
              <button type="button" data-stop disabled>إيقاف</button>
            </div>
            <div class="lab-screen" data-preview>
              <div class="lab-empty"><bdi aria-hidden="true" dir="ltr">&lt;/&gt;</bdi><strong>تطبيقك يظهر هنا</strong><span>الصق الكود، ثم شغّل المعاينة.</span></div>
            </div>
            <div class="lab-actions preview-buttons">
              <button type="button" data-expand disabled>فتح بصفحة مستقلة</button>
              <button type="button" data-save>حفظ HTML · <bdi>index.html</bdi></button>
            </div>
            <p class="lab-hint">المعاينة معزولة. قد تتعطل ميزات التخزين واتصال الشبكة والكاميرا داخلها.</p>
          </section>
        </div>
        <section class="lab-card">
          <div class="lab-row"><h2>مسودة التسليم</h2><span class="lab-tag" data-saved role="status"></span></div>
          <p class="lab-sub">ضع علامة أمام ما جهّزته لهذه المحطة. تبقى اختياراتك على هذا الجهاز.</p>
          <div class="lab-grid">
            <div>
              <fieldset data-list><legend>المنجز من المشروع</legend></fieldset>
              <label class="lab-need">كيف يمكن للمعلم مساعدتك؟
                <select data-help></select>
              </label>
            </div>
            <div>
              <p class="lab-report" data-report></p>
              <div class="lab-actions">
                <a class="lab-wa" data-whatsapp target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">فتح مسودة واتساب للمعلم</a>
                <button type="button" data-copy>نسخ تقرير التسليم</button>
                <button type="button" data-reset>مسح المسودة</button>
              </div>
              <p class="lab-hint">عند الضغط يُفتح واتساب بنص التقرير المعروض فقط. راجعه وأرفق الملف والفيديو بنفسك. لا إرسال تلقائيًا.</p>
            </div>
          </div>
        </section>
        <section class="lab-card" data-submission></section>
      </div>`;
    const el = name => root.querySelector('[data-' + name + ']');
    const code = el('code'), info = el('info'), preview = el('preview');
    const empty = preview.firstElementChild;
    el('identity').textContent = 'فريق ' + team + ' · ' + app + ' · ' + stage;
    code.value = editors.get(ownerKey) || '';
    let current = '';
    function stop() {
      if (current) preview.replaceChildren(empty);
      current = '';
      el('expand').disabled = el('stop').disabled = true;
    }
    function edited() {
      stop();
      const bytes = new Blob([code.value]).size;
      if (bytes && bytes <= maxSize) editors.set(ownerKey, code.value);
      else editors.delete(ownerKey);
      info.textContent = bytes > maxSize ? 'اختر كودًا أصغر من 1 ميغابايت.' : bytes ? 'حجم الكود ' + Math.ceil(bytes/1024) + ' كيلوبايت' : 'ملف واحد بحجم يصل إلى 1 ميغابايت.';
    }
    function source() {
      const raw = code.value;
      if (new Blob([raw]).size > maxSize) return '';
      // Accept one Markdown fence around a complete assistant response.
      const cleaned = raw.trim().match(/^\x60{3}(?:html)?\s*([\s\S]*?)\s*\x60{3}$/i)?.[1] ?? raw;
      if (!/<[a-z][a-z0-9:-]*[\s/>]/i.test(cleaned) || cleaned.includes('\0')) {
        info.textContent = 'أضف كود HTML صالحًا أو اضغط «جرّب مثالًا».';
        code.focus();
        return '';
      }
      return cleaned;
    }
    function replace(value) {
      if (code.value.trim() && !confirm('هل تستبدل الكود الموجود في المحرر؟')) return;
      code.value = value;
      edited();
      info.textContent = 'الكود جاهز. اضغط «تشغيل المعاينة».';
    }
    code.oninput = edited;
    edited();
    el('upload').onclick = () => el('file').click();
    el('file').onchange = event => {
      const file = event.target.files[0];
      event.target.value = '';
      if (!file) return;
      if (!/\.html?$/i.test(file.name) || !file.size || file.size > maxSize) {
        info.textContent = 'اختر ملف HTML غير فارغ بحجم يصل إلى 1 ميغابايت.';
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => { info.textContent = 'تعذّرت قراءة الملف. الصق الكود يدويًا.'; };
      reader.onload = () => { if (code.isConnected) replace(reader.result); };
      reader.readAsText(file, 'utf-8');
    };
    el('example').onclick = () => replace(sample);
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
      el('expand').disabled = el('stop').disabled = false;
      info.textContent = 'المعاينة مفعّلة. أعد تشغيلها بعد أي تعديل.';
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
    // Only predefined checklist indices and a help selection are stored.
    const helpField = el('help'), report = el('report'), saved = el('saved');
    let state = {};
    try { state = JSON.parse(localStorage.getItem(draftKey)) || {}; } catch {}
    const checks = inventory.map((label, i) => {
      const row = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.checked = Array.isArray(state.items) && state.items.includes(i);
      row.append(check, document.createTextNode(label));
      el('list').append(row);
      check.onchange = () => update(true);
      return check;
    });
    help.forEach((value, index) => helpField.add(new Option(value, String(index))));
    helpField.selectedIndex = Number.isInteger(state.help) && help[state.help] ? state.help : 0;
    helpField.onchange = () => update(true);
    function update(persist) {
      const items = inventory.map((_,i) => i).filter(i => checks[i].checked);
      const choice = helpField.selectedIndex;
      report.textContent = ['تقرير هاكاثون ثانوية القدس 2026', 'الشعبة ' + section + ' · الفريق ' + team, app, 'الدور — ' + role, 'المحطة — ' + stage, 'المنجز — ' + (items.map(i => inventory[i]).join('، ') || 'لم يُحدّد بعد'), help[choice]].join('\n');
      el('whatsapp').href = 'https://wa.me/966550039643?text=' + encodeURIComponent(report.textContent);
      saved.textContent = 'محفوظة محليًا';
      try {
        if (persist) localStorage.setItem(draftKey, JSON.stringify({items, help:choice}));
        else if (!localStorage.getItem(draftKey)) saved.textContent = 'مسودة جديدة';
      } catch { saved.textContent = 'تعذّر الحفظ المحلي. انسخ التقرير.'; }
    }
    update(false);
    if(ctx.student)window.QudsAccess.submission(el("submission"),ctx.student,source);
    el('copy').onclick = async () => {
      try {
        if (await copy(report.textContent)) return;
      } catch {}
      const range = document.createRange();
      range.selectNodeContents(report);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      toast('حدّد نص التقرير وانسخه يدويًا.');
    };
    el('reset').onclick = () => {
      if (!confirm('هل تمسح اختيارات هذه المحطة فقط؟')) return;
      checks.forEach(check => { check.checked = false; });
      helpField.selectedIndex = 0;
      try { localStorage.removeItem(draftKey); } catch {}
      update(false);
    };
  };
})();
