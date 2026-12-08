(() => {
  const { t } = I18N;
  const form = document.getElementById('reg');
  const $ = n => form.elements[n];
  const MAX = 5 * 1024 * 1024;          // الحد بعد الضغط (وهو حد التخزين في Supabase)
  const MAX_RAW_IMAGE = 30 * 1024 * 1024; // الصور الكبيرة تُضغط قبل الرفع
  const MAX_DIM = 1400;                 // أقصى عرض/ارتفاع للصورة بعد الضغط
  const alertBox = document.getElementById('alert');
  const submit = form.querySelector('[type=submit]');
  const label = submit.querySelector('.label');
  const bar = document.getElementById('progress');
  // اسم الخانة ← اسم الملف في التخزين (الوجه الأمامي + الخلفي لكل مستند)
  const DOCS = {
    doc_id: 'id', doc_id_back: 'id_back', doc_license: 'license', doc_license_back: 'license_back',
    doc_registration: 'registration', doc_registration_back: 'registration_back', doc_photo: 'photo'
  };
  const NATS = ['سعودي','مصري','يمني','سوداني','سوري','أردني','فلسطيني','لبناني','مغربي','تونسي','جزائري','عراقي','باكستاني','هندي','بنغلاديشي','نيبالي','سريلانكي','فلبيني','إندونيسي','إثيوبي','كيني','أوغندي','أخرى'];

  // القيم تبقى بالعربية (كما في قاعدة البيانات)، والنص المعروض مترجم
  let cities = RB.DEFAULT_CITIES;
  const options = (sel, list, ph) => {
    const v = sel.value;
    sel.innerHTML = `<option value="">${RB.esc(t(ph))}</option>` + list.map(c => `<option value="${RB.esc(c)}">${RB.esc(I18N.name(c))}</option>`).join('');
    sel.value = v;
  };
  const fillLists = () => { options($('city'), cities, 'f.city_ph'); options($('nationality'), NATS, 'f.nat_ph'); };
  fillLists();
  RB.onSettings(s => { if (s.cities?.length) { cities = s.cities; fillLists(); } }).catch(() => {});

  const iso = years => { const d = new Date(); d.setFullYear(d.getFullYear() - years); return d.toLocaleDateString('en-CA'); };
  $('birth_date').max = iso(18); $('birth_date').min = iso(75);

  const radio = n => form.querySelector(`[name=${n}]:checked`)?.value;
  function conditions() {
    const set = (sel, on) => form.querySelectorAll(sel).forEach(e => { e.hidden = !on; });
    set('[data-if=car]', radio('has_car') === 'yes');
    set('[data-if=license]', radio('has_license') === 'yes');
    set('[data-if=foreign]', $('nationality').value !== 'سعودي');
    // الرخصة والاستمارة ظاهرة دائمًا، وتصبح إجبارية عند اختيار "نعم"
    const need = { car: radio('has_car') === 'yes', license: radio('has_license') === 'yes' };
    form.querySelectorAll('[data-need]').forEach(g => g.classList.toggle('needed', need[g.dataset.need]));
  }

  const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s\-()]/g, '');
  const saPhone = s => { const m = digits(s).match(/^(?:\+966|00966|966|0)?(5\d{8})$/); return m ? '+966' + m[1] : null; };
  const anyPhone = s => saPhone(s) || (/^(\+|00)[1-9]\d{8,14}$/.test(digits(s)) ? digits(s).replace(/^00/, '+') : null);

  // الخانات للكتابة فقط: لا رموز برمجية (< > { } ; = ...). نفس القيود مطبقة في قاعدة البيانات
  const NAME_OK = /^[\p{L}\p{M} .-]+$/u;             // حروف أي لغة + مسافة . -
  const CAR_OK = /^[\p{L}\p{M}\p{N} .\/-]+$/u;       // حروف وأرقام + مسافة . / -
  const FILTERS = {
    full_name: /[^\p{L}\p{M} .-]/gu,
    car_type: /[^\p{L}\p{M}\p{N} .\/-]/gu,
    phone: /[^\d٠-٩۰-۹+\s()-]/g, whatsapp: /[^\d٠-٩۰-۹+\s()-]/g, car_year: /[^\d٠-٩۰-۹]/g
  };
  form.addEventListener('input', e => {
    const re = FILTERS[e.target.name]; if (!re) return;
    const v = e.target.value.replace(re, '');
    if (v !== e.target.value) e.target.value = v;
  });
  ['phone', 'whatsapp'].forEach(n => { $(n).maxLength = 20; });

  // يتحقق من محتوى الملف الفعلي وليس من امتداده فقط
  async function sniff(file) {
    const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const is = (...s) => s.every((v, i) => b[i] === v);
    if (is(0x25, 0x50, 0x44, 0x46)) return 'pdf';
    if (is(0xFF, 0xD8, 0xFF)) return 'jpg';
    if (is(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return 'png';
    return null;
  }

  // ضغط الصورة في المتصفح: تصغير الأبعاد وتحويلها إلى JPEG (عادة من 3-5MB إلى 200-400KB)
  async function compress(file) {
    let img;
    try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch {
      img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = URL.createObjectURL(file); });
    }
    const w = img.width, h = img.height, s = Math.min(1, MAX_DIM / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    img.close?.();
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.78));
    if (!blob) throw new Error('IMAGE');
    return blob;
  }

  // يجهّز كل ملف فور اختياره، فيكون جاهزًا عند الضغط على إرسال
  const prepared = {};
  function prepare(input) {
    const f = input.files[0];
    if (!f) { delete prepared[input.name]; return; }
    prepared[input.name] = (async () => {
      if (!f.size) return { err: 'e.file_empty' };
      const kind = await sniff(f);
      if (!kind) return { err: 'e.file_type' };
      if (kind === 'pdf') return f.size > MAX ? { err: 'e.file_big' } : { blob: f, ext: 'pdf', mime: 'application/pdf' };
      if (f.size > MAX_RAW_IMAGE) return { err: 'e.file_big' };
      try {
        let blob = await compress(f);
        if (kind === 'jpg' && f.size <= blob.size) blob = f; // الصورة صغيرة أصلًا
        return blob.size > MAX ? { err: 'e.file_big' } : { blob, ext: 'jpg', mime: 'image/jpeg' };
      } catch { return { err: 'e.image' }; }
    })();
  }

  // رفع في الخلفية: كل ملف يبدأ رفعه فور اختياره، فلا ينتظر المتقدم عند الضغط على إرسال
  let ticket = null;          // { p: Promise<uuid>, at: وقت الإنشاء }
  const uploads = {};         // اسم الخانة ← { p: Promise<path> }
  const TICKET_AGE = 50 * 60 * 1000; // التذكرة صالحة لساعة؛ نجددها قبل انتهائها
  function getTicket() {
    if (ticket && Date.now() - ticket.at < TICKET_AGE) return ticket.p;
    const t = { at: Date.now() };
    t.p = RB.request('/rest/v1/rpc/create_upload_ticket', { method: 'POST', body: { p_phone: null } });
    t.p.catch(() => { if (ticket === t) ticket = null; });
    return (ticket = t).p;
  }
  function badge(name, key) {
    const box = form.elements[name]?.closest('.drop'); if (!box) return;
    let b = box.querySelector('.up');
    if (!b) { b = document.createElement('small'); b.className = 'up'; box.querySelector('.drop-text').append(b); }
    b.dataset.state = key || ''; b.dataset.i18n = key ? 'file.' + key : '';
    b.textContent = key ? t('file.' + key) : '';
  }
  function upload(name) {
    const job = prepared[name];
    if (!job) { delete uploads[name]; badge(name, ''); return; }
    const u = uploads[name] = {};
    badge(name, 'uploading');
    u.p = (async () => {
      const r = await job;
      if (r.err) throw new Error('SKIP');
      const path = `${await getTicket()}/${DOCS[name]}.${r.ext}`;
      await RB.request('/storage/v1/object/documents/' + path, { method: 'POST', body: r.blob, headers: { 'Content-Type': r.mime } });
      return path;
    })();
    u.p.then(() => uploads[name] === u && badge(name, 'uploaded'), () => uploads[name] === u && badge(name, ''));
  }
  // تغيير ملف مرفوع سابقًا: تذكرة جديدة وإعادة رفع الملفات (المسار لا يُستبدل)
  function restartUploads() { ticket = null; Object.keys(prepared).forEach(upload); }
  async function waitUploads(names, onDone) {
    let done = 0;
    const paths = await Promise.all(names.map(n => {
      if (!uploads[n]) upload(n);
      return uploads[n].p.then(p => { onDone(++done); return p; });
    }));
    const ids = new Set(paths.map(p => p.split('/')[0]));
    if (ids.size > 1 || !ticket || Date.now() - ticket.at > TICKET_AGE) throw new Error('STALE');
    return Object.fromEntries(names.map((n, i) => [n, paths[i]]));
  }

  function showFile(input) {
    const box = input.closest('.drop'), f = input.files[0];
    const name = box.querySelector('.file-name'), thumb = box.querySelector('.thumb');
    box.classList.toggle('has-file', !!f);
    name.textContent = f ? `${f.name} · ${(f.size / 1048576).toFixed(1)} MB` : '';
    if (thumb.src) URL.revokeObjectURL(thumb.src);
    if (f && /^image\//.test(f.type)) { thumb.src = URL.createObjectURL(f); thumb.hidden = false; }
    else { thumb.removeAttribute('src'); thumb.hidden = true; }
    box.querySelector('[data-pick]').dataset.i18n = f ? 'file.change' : 'file.pick';
    I18N.apply(box);
  }

  form.addEventListener('change', e => {
    conditions();
    const field = e.target.closest('.field');
    if (field) setError(field, '');
    if (e.target.type === 'file') {
      const replaced = !!uploads[e.target.name];
      prepare(e.target); showFile(e.target);
      if (replaced && prepared[e.target.name]) restartUploads(); else upload(e.target.name);
    }
  });
  conditions();

  // الأخطاء تُحفظ كمفاتيح لتُعاد ترجمتها عند تغيير اللغة
  function setError(field, key) {
    field.classList.toggle('invalid', !!key);
    let e = field.querySelector('.err');
    if (!e) { e = document.createElement('small'); e.className = 'err'; field.append(e); }
    e.dataset.key = key; e.textContent = key ? t(key) : '';
  }
  function show(key) { alertBox.dataset.key = key; alertBox.textContent = key ? t(key) : ''; alertBox.hidden = !key; }
  document.addEventListener('rb:lang', () => {
    fillLists();
    form.querySelectorAll('.err').forEach(e => { e.textContent = e.dataset.key ? t(e.dataset.key) : ''; });
    if (alertBox.dataset.key) alertBox.textContent = t(alertBox.dataset.key);
  });
  if (!RB.configured) show('m.NOT_CONFIGURED');

  async function validate() {
    let first = null;
    const files = {};
    for (const field of form.querySelectorAll('.field')) {
      setError(field, '');
      if (field.closest('[hidden]')) continue;
      const input = field.querySelector('input,select');
      const name = input.name;
      let msg = '';
      if (input.type === 'radio') msg = radio(name) ? '' : 'e.yesno';
      else if (input.type === 'checkbox') msg = input.checked ? '' : 'e.consent';
      else if (input.type === 'file') {
        if (!input.files[0]) msg = field.closest('[data-need]:not(.needed)') ? '' : 'e.file_req';
        else { const r = await prepared[name]; if (r.err) msg = r.err; else files[name] = r; }
      } else {
        const v = input.value.trim();
        if (!v) msg = 'e.required';
        else if ((name === 'full_name' && !NAME_OK.test(v)) || (name === 'car_type' && !CAR_OK.test(v))) msg = 'e.chars';
        else if (name === 'full_name' &&(v.length < 5 || v.split(/\s+/).length < 2)) msg = 'e.name';
        else if (name === 'phone' && !saPhone(v)) msg = 'e.phone';
        else if (name === 'whatsapp' && !anyPhone(v)) msg = 'e.whatsapp';
        else if (name === 'birth_date' && (v > input.max || v < input.min)) msg = 'e.age';
        else if (name === 'car_year' && (!/^\d{4}$/.test(digits(v)) || +digits(v) < 1990 || +digits(v) > new Date().getFullYear() + 1)) msg = 'e.car_year';
      }
      setError(field, msg);
      if (msg) first ||= input;
    }
    if (first) { first.closest('.field').scrollIntoView({ block: 'center', behavior: 'smooth' }); first.focus({ preventScroll: true }); }
    return first ? null : files;
  }

  // نافذة "جارٍ الإرسال" المتحركة
  const overlay = document.createElement('div');
  overlay.className = 'sending'; overlay.hidden = true;
  overlay.setAttribute('role', 'status'); overlay.setAttribute('aria-live', 'polite');
  overlay.innerHTML = `<div class="sending-card">
    <div class="road"><img src="assets/icon.png" alt="" class="rider"><span class="dash"></span></div>
    <b class="sending-pct" dir="ltr">0%</b><p class="sending-text"></p>
    <div class="sending-bar"><span></span></div></div>`;
  document.body.append(overlay);
  const state = (key, vars, pct) => {
    label.textContent = t(key, vars);
    overlay.querySelector('.sending-text').textContent = t(key, vars);
    if (pct == null) { bar.hidden = true; return; }
    bar.hidden = false; bar.style.setProperty('--p', pct + '%');
    overlay.style.setProperty('--p', pct + '%');
    overlay.querySelector('.sending-pct').textContent = pct + '%';
  };

  let busy = false;
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (busy) return;
    busy = true; submit.disabled = true; submit.classList.add('loading'); show('');
    try {
      state('sending', null, 5);
      const files = await validate();
      if (!files) { show('e.fields'); return; }
      if ($('website').value) return; // مصيدة للبرامج الآلية
      const phone = saPhone($('phone').value);
      overlay.hidden = false; document.body.classList.add('is-sending');
      const yes = n => radio(n) === 'yes';
      const p = {
        full_name: $('full_name').value.trim().replace(/\s+/g, ' '), phone, whatsapp: anyPhone($('whatsapp').value),
        nationality: $('nationality').value, city: $('city').value, birth_date: $('birth_date').value,
        has_car: yes('has_car'), car_type: yes('has_car') ? $('car_type').value.trim() : null,
        car_year: yes('has_car') ? +digits($('car_year').value) : null, has_license: yes('has_license'),
        has_iqama: $('nationality').value === 'سعودي' ? null : yes('has_iqama'),
        has_experience: yes('has_experience'), worked_apps: yes('worked_apps'), consent: true
      };
      // غالبًا تكون الملفات مرفوعة بالفعل في الخلفية؛ ننتظر ما تبقى منها فقط
      const names = Object.keys(files), total = names.length;
      const tick = n => state('uploading', { n, t: total }, 15 + Math.round(n / total * 70));
      tick(0);
      let paths;
      try { paths = await waitUploads(names, tick); }
      catch { restartUploads(); tick(0); paths = await waitUploads(names, tick); } // محاولة ثانية بتذكرة جديدة
      Object.assign(p, paths);
      state('saving', null, 92);
      const tid = paths[names[0]].split('/')[0];
      const ref = await RB.request('/rest/v1/rpc/submit_application', { method: 'POST', body: { p_ticket: tid, p } });
      ticket = null;
      // كود المتابعة لصفحة "تابع طلبك" (يُحفظ على الجهاز ليظهر تلقائيًا هناك)
      const code = await RB.request('/rest/v1/rpc/application_code', { method: 'POST', body: { p_ticket: tid } }).catch(() => null);
      if (code) {
        document.getElementById('track-code').textContent = code;
        document.getElementById('track-box').hidden = false;
        try { localStorage.setItem('rb_track', JSON.stringify({ phone: $('phone').value, code })); } catch {}
      }
      state('saving', null, 100);
      await new Promise(r => setTimeout(r, 350)); // لحظة لرؤية اكتمال الشريط
      form.hidden = true;
      const ok = document.getElementById('success');
      document.getElementById('ref-no').textContent = ref ?? '';
      ok.hidden = false; ok.scrollIntoView({ block: 'center', behavior: 'smooth' }); ok.focus({ preventScroll: true });
    } catch (e) {
      const code = ['DUPLICATE', 'RATE_LIMIT', 'BAD_TICKET', 'NETWORK', 'NOT_CONFIGURED'].find(k => e.message.includes(k));
      show(code ? 'm.' + code : /check constraint|INVALID:/.test(e.message) ? 'e.fields' : 'm.generic');
      alertBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } finally {
      overlay.hidden = true; document.body.classList.remove('is-sending');
      busy = false; submit.disabled = false; submit.classList.remove('loading');
      label.textContent = t('submit'); bar.hidden = true;
    }
  });
})();
