(() => {
  const { esc, request, PLATFORMS } = RB;
  const $ = id => document.getElementById(id);
  const STATUS = { new: 'جديد', reviewing: 'قيد المراجعة', approved: 'معتمد', rejected: 'غير معتمد', needs_info: 'يحتاج إلى استكمال البيانات' };
  const DOCS = {
    doc_id: 'الهوية / الإقامة — الوجه الأمامي', doc_id_back: 'الهوية / الإقامة — الوجه الخلفي',
    doc_license: 'رخصة القيادة — الوجه الأمامي', doc_license_back: 'رخصة القيادة — الوجه الخلفي',
    doc_registration: 'استمارة السيارة — الوجه الأمامي', doc_registration_back: 'استمارة السيارة — الوجه الخلفي',
    doc_photo: 'الصورة الشخصية'
  };
  let session = null, apps = [], current = null, settings = null, page = 0, access = { admin: false, departments: [] };
  const PER = 25;
  try { session = JSON.parse(sessionStorage.getItem('rb_session')); } catch {}

  function save(s) {
    session = s && { access_token: s.access_token, refresh_token: s.refresh_token, expires: Date.now() + s.expires_in * 1000 };
    try { session ? sessionStorage.setItem('rb_session', JSON.stringify(session)) : sessionStorage.removeItem('rb_session'); } catch {}
    document.documentElement.classList.toggle('has-session', !!session);
  }
  async function api(path, opts = {}) {
    if (!session) throw new Error('AUTH');
    try {
      if (Date.now() > session.expires - 60000) save(await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token } }));
      return await request(path, { ...opts, token: session.access_token });
    } catch (e) {
      if (e.status === 401 || /JWT|refresh token/i.test(e.message)) { logout('انتهت الجلسة. سجّل الدخول من جديد.'); throw new Error('AUTH'); }
      throw e;
    }
  }
  function toast(msg, bad) {
    const t = $('toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.hidden = false;
    clearTimeout(t.timer); t.timer = setTimeout(() => t.hidden = true, 4000);
  }
  const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { if (e.message !== 'AUTH') toast('تعذر تنفيذ العملية. حاول مرة أخرى.', true); console.warn(e.message); } };

  // شاشة تقدّم متحركة بعداد نسبة مئوية لحد ما العملية تخلص (حفظ، رفع صورة، إرسال...)
  // تظهر بس لو العملية أخدت أكتر من 150ms، وفوق أي نافذة مفتوحة (dialog)
  const prog = (() => {
    const d = document.createElement('dialog');
    d.id = 'prog'; d.className = 'prog';
    d.innerHTML = '<div class="prog-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg"/></svg><b>0%</b></div><p class="prog-text"></p><div class="prog-bar"><span></span></div>';
    document.body.append(d);
    d.addEventListener('cancel', e => e.preventDefault()); // Esc ما يقفلهاش
    const fg = d.querySelector('.fg'), num = d.querySelector('b'), txt = d.querySelector('p'), bar = d.querySelector('.prog-bar span');
    let pct = 0, cap = 0, raf = 0, showT = 0, shown = false, depth = 0;
    const draw = () => { fg.style.strokeDashoffset = 327 * (1 - pct / 100); num.textContent = Math.round(pct) + '%'; bar.style.width = pct + '%'; };
    // العداد يقرب من الحد الحالي بنعومة، ويزحف ببطء عشان ما يبانش واقف
    const tick = () => { cap = Math.min(cap + .04, 96); pct += Math.max(.12, (cap - pct) * .07); if (pct > cap) pct = cap; draw(); raf = requestAnimationFrame(tick); };
    return {
      start(label) {
        if (depth++) return this.step(label);
        pct = 0; cap = 12; txt.textContent = label || 'جارٍ الحفظ…'; draw();
        clearTimeout(showT);
        showT = setTimeout(() => { shown = true; try { d.showModal(); } catch { d.setAttribute('open', ''); } cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }, 150);
      },
      step(label, to) { if (label) txt.textContent = label; if (to) cap = Math.max(cap, to); },
      async finish(ok = true) {
        if (--depth > 0) return;
        depth = 0; clearTimeout(showT);
        if (!shown) return;
        cancelAnimationFrame(raf);
        if (ok) { txt.textContent = 'تم ✓'; const from = pct, t0 = performance.now(); await new Promise(r => { const f = n => { const k = Math.min(1, (n - t0) / 250); pct = from + (100 - from) * k; draw(); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); await new Promise(r => setTimeout(r, 220)); }
        d.close(); shown = false;
      }
    };
  })();
  // زي guard، ومعاه شاشة التقدّم
  const busyGuard = (label, fn) => guard(async (...a) => {
    prog.start(label); let ok = false;
    try { await fn(...a); ok = true; } finally { await prog.finish(ok); }
  });

  function logout(msg = '') {
    if (session) request('/auth/v1/logout', { method: 'POST', token: session.access_token }).catch(() => {});
    save(null); apps = []; current = null; complaints = []; ratings = []; cur = null; orders = []; products = []; sCur = null; clearInterval(cTimer); $('urgent-banner').hidden = true; $('s-badge').hidden = true;
    $('rows').innerHTML = ''; $('detail').innerHTML = ''; $('c-rows').innerHTML = ''; $('c-detail').innerHTML = ''; $('c-badge').hidden = true; document.querySelectorAll('dialog[open]').forEach(d => d.close());
    $('app').hidden = true; $('login').hidden = false; $('login-error').textContent = msg;
  }

  // يعرض اللوحة فورًا ويحمّل كل البيانات في نفس الوقت
  // المدير العام: كل التبويبات. مسؤول القسم: تبويب الشكاوي فقط
  // شاشة تحميل رايدر باي لحد ما البيانات توصل
  const busy = on => document.documentElement.classList.toggle('is-loading', on);

  async function open() {
    busy(true);
    try { await openData(); } finally { busy(false); }
  }
  async function openData() {
    access = await api('/rest/v1/rpc/my_access', { method: 'POST', body: {} });
    if (!access?.admin && !access?.departments?.length) return logout('هذا الحساب لا يملك صلاحية الدخول للوحة.');
    $('login').hidden = true; $('app').hidden = false;
    document.querySelectorAll('[data-tab]').forEach(b => b.hidden = (!access.admin && b.dataset.tab !== 'complaints') || (['ratings', 'store', 'visits'].includes(b.dataset.tab) && !access.owner));
    if (!access.owner && (!$('tab-ratings').hidden || !$('tab-store').hidden || !$('tab-visits').hidden)) tab('apps');
    cSetup(); cWatch();
    if (!access.admin) { tab('complaints'); return Promise.all([cLoad(), loadTexts()]); }
    if (!apps.length) $('rows').innerHTML = '<tr><td colspan="7" class="loading">جارٍ التحميل…</td></tr>';
    await Promise.all([load(), loadSettings(), loadJobs(), cLoad(), access.owner ? rLoad() : null, access.owner ? sLoad() : null, access.owner ? vLoad().catch(() => vRender(null)) : null]);
  }

  $('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, b = f.querySelector('button');
    b.disabled = true; $('login-error').textContent = '';
    try {
      busy(true); unlockSound();
      save(await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: f.email.value.trim(), password: f.password.value } }));
      f.password.value = '';
      await open();
    } catch (err) {
      $('login-error').textContent = err.message === 'NOT_CONFIGURED' ? 'لم يتم ربط الموقع بقاعدة البيانات (js/config.js).'
        : err.message === 'NETWORK' ? 'تعذر الاتصال بالخادم.' : 'بيانات الدخول غير صحيحة.';
    } finally { b.disabled = false; busy(false); }
  });
  $('logout').onclick = () => logout();

  async function load() {
    const all = [];
    for (let from = 0; ; from += 1000) {
      const part = await api(`/rest/v1/applications?select=*&order=ref_no.desc&limit=1000&offset=${from}`);
      all.push(...part);
      if (part.length < 1000) break;
    }
    apps = all;
    const cities = [...new Set(apps.map(a => a.city))].sort((a, b) => a.localeCompare(b, 'ar'));
    const v = $('f-city').value;
    $('f-city').innerHTML = '<option value="">كل المدن</option>' + cities.map(c => `<option>${esc(c)}</option>`).join('');
    $('f-city').value = v;
    render();
  }

  const norm = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase().trim();
  function filtered() {
    const q = norm($('f-q').value), city = $('f-city').value, st = $('f-status').value;
    let num = q.replace(/[\s\-+]/g, '');
    num = /^\d+$/.test(num) ? num.replace(/^(00966|966|0)/, '') : '';
    return apps.filter(a => (!city || a.city === city) && (!st || a.status === st) &&
      (!q || norm(a.full_name).includes(q) || (num && (a.phone.includes(num) || a.whatsapp.includes(num)))));
  }
  const date = s => new Date(s).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh' });
  const local = p => p.replace(/^\+966/, '0');

  function render() {
    const count = s => apps.filter(a => a.status === s).length;
    $('stats').innerHTML = [['', 'إجمالي المتقدمين', apps.length], ['new', 'الطلبات الجديدة'], ['reviewing', 'قيد المراجعة'], ['approved', 'المقبولة'], ['rejected', 'المرفوضة'], ['needs_info', 'بحاجة لاستكمال']]
      .map(([k, t, n]) => `<button class="stat ${k}" data-s="${k}"><b>${n ?? count(k)}</b><span>${t}</span></button>`).join('');
    const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PER));
    page = Math.min(page, pages - 1);
    $('rows').innerHTML = list.slice(page * PER, (page + 1) * PER).map(a => `<tr>
      <td data-l="رقم الطلب">${a.ref_no}</td><td data-l="الاسم">${esc(a.full_name)}</td><td data-l="الجوال"><bdi dir="ltr">${esc(local(a.phone))}</bdi></td>
      <td data-l="المدينة">${esc(a.city)}</td><td data-l="التاريخ">${date(a.created_at)}</td>
      <td data-l="الحالة"><span class="badge ${a.status}">${STATUS[a.status]}</span></td>
      <td><button class="btn small" data-id="${a.id}">التفاصيل</button></td></tr>`).join('');
    $('empty').hidden = !!list.length;
    $('count').textContent = `${list.length} طلب — صفحة ${page + 1} من ${pages}`;
    $('prev').disabled = page === 0; $('next').disabled = page >= pages - 1;
  }
  ['f-q', 'f-city', 'f-status'].forEach(i => $(i).addEventListener('input', () => { page = 0; render(); }));
  $('stats').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { $('f-status').value = b.dataset.s; page = 0; render(); } };
  $('prev').onclick = () => { page--; render(); };
  $('next').onclick = () => { page++; render(); };
  $('refresh').onclick = guard(async () => { await load(); toast('تم التحديث'); });

  const yn = v => v === null ? 'لا ينطبق' : v ? 'نعم' : 'لا';
  const fields = a => [['رقم الطلب', a.ref_no], ['تاريخ التقديم', date(a.created_at)], ['الحالة', STATUS[a.status]], ['الاسم بالكامل', a.full_name],
    ['رقم الجوال', local(a.phone)], ['واتساب', local(a.whatsapp)], ['الجنسية', a.nationality], ['المدينة', a.city], ['تاريخ الميلاد', a.birth_date],
    ['يمتلك سيارة', yn(a.has_car)], ['نوع السيارة', a.car_type || '—'], ['سنة الصنع', a.car_year || '—'], ['رخصة قيادة', yn(a.has_license)],
    ['إقامة سارية', yn(a.has_iqama)], ['خبرة في التوصيل', yn(a.has_experience)], ['عمل في تطبيقات التوصيل', yn(a.worked_apps)], ['كود المتابعة', a.track_code || '—']];

  // رسالة واتساب جاهزة حسب حالة الطلب (نصوصها قابلة للتعديل من "نصوص الموقع" > رسائل واتساب)
  function waNotify() {
    const a = $('wa-notify'); if (!a || !current) return;
    const tpl = k => texts[k]?.ar || DEF[k][0];
    const link = new URL('track.html', location.href).href;
    const fill = s => s.replace(/\{name\}/g, current.full_name.split(' ')[0]).replace(/\{ref\}/g, current.ref_no)
      .replace(/\{link\}/g, link).replace(/\{code\}/g, current.track_code || '');
    let msg = fill(tpl('wa.' + current.status));
    if (current.track_code) msg += '\n' + fill(tpl('wa.track'));
    a.href = 'https://wa.me/' + current.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(msg);
    a.textContent = 'إبلاغه عبر واتساب: ' + STATUS[current.status];
  }

  $('rows').onclick = guard(async e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    current = apps.find(a => a.id === b.dataset.id);
    $('detail').innerHTML = `
      <h2>${esc(current.full_name)}</h2>
      <dl>${fields(current).map(([k, v]) => `<div><dt>${k}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl>
      <p class="row"><a class="btn small ok" id="wa-notify" target="_blank" rel="noopener"></a><a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(current.whatsapp.slice(1))}">محادثة فارغة</a></p>
      <h3>المستندات</h3>
      <ul class="docs">${Object.entries(DOCS).map(([k, t]) => `<li><span>${t}</span>${current[k]
        ? `<span><button class="btn small ghost" data-view="${k}">عرض</button> <button class="btn small ghost" data-dl="${k}">تحميل</button></span>` : '<em>غير مرفق</em>'}</li>`).join('')}</ul>
      <div id="preview"></div>
      <h3>حالة الطلب</h3>
      <div class="row"><button class="btn small ok" data-set="approved">قبول الطلب</button><button class="btn small no" data-set="rejected">رفض الطلب</button></div>
      <label class="row">تعديل الحالة <select id="d-status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === current.status ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <h3>ملاحظات إدارية</h3>
      <ul id="notes"></ul>
      <form id="note-form"><textarea required maxlength="2000" rows="3" aria-label="ملاحظة جديدة" placeholder="أضف ملاحظة…"></textarea><button class="btn small">إضافة الملاحظة</button></form>
      <p class="danger"><button class="link" id="del">حذف الطلب ومستنداته نهائيًا</button></p>`;
    waNotify(); $('dlg').showModal(); $('dlg').scrollTop = 0;
    $('note-form').onsubmit = busyGuard('جارٍ إضافة الملاحظة…', async ev => {
      ev.preventDefault();
      const t = ev.target.querySelector('textarea'), btn = ev.target.querySelector('button'), body = t.value.trim();
      if (!body || btn.disabled) return;
      btn.disabled = true; // يمنع إضافة نفس الملاحظة مرتين
      try { await api('/rest/v1/application_notes', { method: 'POST', body: { application_id: current.id, body } }); }
      finally { btn.disabled = false; }
      t.value = ''; await notes(); toast('تمت إضافة الملاحظة');
    });
    await notes();
  });
  async function notes() {
    const list = await api(`/rest/v1/application_notes?select=*&application_id=eq.${current.id}&order=id.desc`);
    $('notes').innerHTML = list.map(n => `<li><p>${esc(n.body)}</p><small>${date(n.created_at)}</small></li>`).join('') || '<li><em>لا توجد ملاحظات</em></li>';
  }
  async function setStatus(status) {
    const r = await api(`/rest/v1/applications?id=eq.${current.id}`, { method: 'PATCH', body: { status }, headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('NOT_UPDATED');
    Object.assign(current, r[0]); $('d-status').value = status;
    $('detail').querySelectorAll('dl div')[2].querySelector('bdi').textContent = STATUS[status];
    waNotify();
    const wa = $('wa-notify'); wa.classList.remove('pulse'); void wa.offsetWidth; wa.classList.add('pulse');
    render(); toast('تم تحديث الحالة: ' + STATUS[status] + ' — اضغط الزر الأخضر لإبلاغه عبر واتساب');
  }
  const blobOf = path => api('/storage/v1/object/authenticated/documents/' + path, { raw: true });
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  $('detail').addEventListener('click', busyGuard('جارٍ التنفيذ…', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.set) await setStatus(t.dataset.set);
    const k = t.dataset.view || t.dataset.dl;
    if (k) {
      const path = current[k], ext = path.split('.').pop(), blob = await blobOf(path);
      if (t.dataset.dl) return download(blob, `RB-${current.ref_no}-${k.slice(4)}.${ext}`);
      const typed = new Blob([blob], { type: ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : 'image/jpeg' });
      const url = URL.createObjectURL(typed);
      $('preview').innerHTML = ext === 'pdf' ? `<iframe src="${url}" title="${DOCS[k]}"></iframe>` : `<img src="${url}" alt="${DOCS[k]}">`;
    }
    if (t.id === 'del' && confirm('سيتم حذف الطلب ومستنداته نهائيًا. هل أنت متأكد؟')) {
      for (const d of Object.keys(DOCS)) if (current[d]) await api('/storage/v1/object/documents/' + current[d], { method: 'DELETE' });
      await api(`/rest/v1/applications?id=eq.${current.id}`, { method: 'DELETE' });
      $('dlg').close(); await load(); toast('تم الحذف');
    }
  }));
  $('detail').addEventListener('change', busyGuard('جارٍ تحديث الحالة…', async e => { if (e.target.id === 'd-status') await setStatus(e.target.value); }));
  $('close').onclick = () => $('dlg').close();

  $('export').onclick = guard(async () => {
    const list = filtered();
    if (!list.length) return toast('لا توجد بيانات للتصدير', true);
    const all = [];
    for (let from = 0; ; from += 1000) {
      const part = await api(`/rest/v1/application_notes?select=*&order=id.asc&limit=1000&offset=${from}`);
      all.push(...part); if (part.length < 1000) break;
    }
    const rows = [[...fields(list[0]).map(f => f[0]), 'ملاحظات إدارية'],
      ...list.map(a => [...fields(a).map(f => f[1]), all.filter(n => n.application_id === a.id).map(n => n.body).join(' | ')])];
    download(makeXlsx(rows), `riderbuy-applicants-${new Date().toLocaleDateString('en-CA')}.xlsx`);
  });

  async function loadSettings() {
    settings = (await api('/rest/v1/site_settings?select=data&id=eq.1'))[0].data;
    const f = $('settings');
    ['phone', 'email', 'address'].forEach(k => f.elements[k].value = settings[k] || '');
    f.elements.cities.value = settings.cities.join('\n');
    $('social-fields').innerHTML = Object.entries(PLATFORMS).map(([k, n]) => `<div class="social-row"><label>${n}<input type="url" dir="ltr" name="url_${k}" placeholder="https://" value="${esc(settings.social[k]?.url)}"></label><label class="check"><input type="checkbox" name="vis_${k}"${settings.social[k]?.visible ? ' checked' : ''}> إظهار</label></div>`).join('');
  }
  $('settings').onsubmit = busyGuard('جارٍ حفظ الإعدادات…', async e => {
    e.preventDefault();
    const el = e.target.elements, social = {};
    for (const k of Object.keys(PLATFORMS)) {
      const url = el['url_' + k].value.trim(), visible = el['vis_' + k].checked;
      if ((url || visible) && !RB.safeUrl(url)) return toast(`رابط ${PLATFORMS[k]} يجب أن يبدأ بـ https://`, true);
      social[k] = { url, visible };
    }
    const cities = [...new Set(el.cities.value.split('\n').map(s => s.trim()).filter(Boolean))];
    if (!cities.length) return toast('أضف مدينة واحدة على الأقل', true);
    const badCity = cities.find(c => !/^[\p{L}\p{M} .-]{2,50}$/u.test(c));
    if (badCity) return toast(`اسم المدينة "${badCity}" يجب أن يكون حروفًا فقط بدون أرقام أو رموز`, true);
    const data = { phone: el.phone.value.trim(), email: el.email.value.trim(), address: el.address.value.trim(), social, cities };
    const r = await api('/rest/v1/site_settings?id=eq.1', { method: 'PATCH', body: { data }, headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('NOT_UPDATED');
    toast('تم حفظ الإعدادات');
  });
  // التبويبات (يُحفظ التبويب المفتوح عند التحديث)
  function tab(name) {
    document.querySelectorAll('[data-tab]').forEach(x => { x.setAttribute('aria-selected', x.dataset.tab === name); $('tab-' + x.dataset.tab).hidden = x.dataset.tab !== name; });
    try { sessionStorage.setItem('rb_tab', name); } catch {}
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => tab(b.dataset.tab));
  try { const t = sessionStorage.getItem('rb_tab'); if (t && $('tab-' + t)) tab(t); } catch {}

  // قوائم تُدار من اللوحة (الوظائف، الأسئلة الشائعة): إضافة وتعديل وإخفاء وحذف
  const LANGS = ['ar', 'en', 'hi', 'ur', 'bn'];
  function collection({ table, prefix, keys, main, sub, word, on, off }) {
    const box = $(prefix + 's-list'), dlg = $(prefix + '-dlg'), form = $(prefix + '-form');
    let items = [], editing = null;
    async function load() { items = await api('/rest/v1/' + table + '?select=*&order=sort.asc,id.asc'); render(); }
    function render() {
      box.innerHTML = items.length ? items.map(j => `<div class="job-row${j.active ? '' : ' off'}">
        <div class="job-info"><b>${esc(j[main].ar)}</b><small>${esc(j[sub]?.ar || '')}</small>
        <span class="langs">${LANGS.slice(1).map(l => `<i class="${j[main][l] ? 'on' : ''}">${l.toUpperCase()}</i>`).join('')}</span></div>
        <span class="badge ${j.active ? 'approved' : 'rejected'}">${j.active ? on : off}</span>
        <div class="job-actions"><button class="btn small ghost dark" data-toggle="${j.id}">${j.active ? 'إخفاء' : 'إظهار'}</button><button class="btn small" data-edit="${j.id}">تعديل</button></div></div>`).join('')
        : `<p class="empty-jobs">لا يوجد شيء بعد. اضغط "إضافة ${word}".</p>`;
    }
    function edit(j) {
      editing = j || null; form.reset();
      $(prefix + '-title').textContent = (j ? 'تعديل ' : 'إضافة ') + word;
      $(prefix + '-del').hidden = !j;
      if (j) {
        for (const l of LANGS) for (const k of keys) form.elements[l + '_' + k].value = j[k]?.[l] || '';
        form.elements.active.checked = j.active; form.elements.sort.value = j.sort;
      } else form.elements.sort.value = items.length ? Math.max(...items.map(x => x.sort)) + 1 : 1;
      form.querySelector('.tr-box').open = !!j && LANGS.slice(1).some(l => j[main][l]);
      dlg.showModal();
    }
    $(prefix + '-new').onclick = () => edit();
    $(prefix + '-cancel').onclick = () => dlg.close();
    box.onclick = guard(async e => {
      const ed = e.target.closest('[data-edit]'), tg = e.target.closest('[data-toggle]');
      if (ed) edit(items.find(j => j.id == ed.dataset.edit));
      if (tg) {
        const j = items.find(x => x.id == tg.dataset.toggle);
        tg.disabled = true;
        await api('/rest/v1/' + table + '?id=eq.' + j.id, { method: 'PATCH', body: { active: !j.active } });
        await load(); toast(j.active ? 'تم الإخفاء من الموقع' : 'أصبح ظاهرًا في الموقع');
      }
    });
    form.onsubmit = busyGuard('جارٍ الحفظ…', async e => {
      e.preventDefault();
      const el = form.elements, btn = form.querySelector('[type=submit]');
      const body = { active: el.active.checked, sort: +el.sort.value || 0 };
      for (const k of keys) { body[k] = {}; for (const l of LANGS) { const v = el[l + '_' + k].value.trim(); if (v) body[k][l] = v; } }
      if ((body[main].ar || '').length < 2) return toast('اكتب النص العربي أولًا', true);
      btn.disabled = true;
      try {
        const r = await api(editing ? '/rest/v1/' + table + '?id=eq.' + editing.id : '/rest/v1/' + table,
          { method: editing ? 'PATCH' : 'POST', body, headers: { Prefer: 'return=representation' } });
        if (!r?.length) throw new Error('NOT_SAVED');
      } finally { btn.disabled = false; }
      dlg.close(); await load(); toast(editing ? 'تم حفظ التعديلات' : 'تمت الإضافة');
    });
    $(prefix + '-del').onclick = guard(async () => {
      if (!editing || !confirm('سيتم الحذف نهائيًا من الموقع. هل أنت متأكد؟')) return;
      await api('/rest/v1/' + table + '?id=eq.' + editing.id, { method: 'DELETE' });
      dlg.close(); await load(); toast('تم الحذف');
    });
    return { load };
  }
  const jobsCol = collection({ table: 'jobs', prefix: 'job', keys: ['title', 'description', 'requirements'], main: 'title', sub: 'description', word: 'وظيفة', on: 'ظاهرة في الموقع', off: 'مخفية' });
  const faqsCol = collection({ table: 'faqs', prefix: 'faq', keys: ['question', 'answer'], main: 'question', sub: 'answer', word: 'سؤال', on: 'ظاهر في الموقع', off: 'مخفي' });
  // يُستدعى من open(): يحمّل الوظائف والأسئلة والنصوص معًا
  function loadJobs() { return Promise.all([jobsCol.load(), faqsCol.load(), loadTexts()]); }

  // نصوص الموقع: كل نص يمكن تعديله باللغات الخمس، والمحذوف يرجع لنصه الأصلي
  const GROUPS = [
    ['الهيدر والفوتر', /^(brand|nav\.|cta\.btn|menu$|lang$|footer\.)/],
    ['الصفحة الرئيسية', /^(hero\.|stat\.|feat\.|f\d[td]$|steps\.|s\d[td]$|cities\.|faq\.|follow\.|cta\.)/],
    ['صفحة الوظائف', /^jobs\./],
    ['عن رايدر باي', /^about\./],
    ['تواصل معنا', /^contact\./],
    ['نموذج التسجيل', /^(reg\.|sec\.|f\.|yes$|no$|docs?\.|side\.|file\.|consent$|submit$|sending$|uploading$|saving$)/],
    ['رسائل الأخطاء', /^(e\.|m\.)/],
    ['سياسة الخصوصية', /^priv\./],
    ['صفحة تابع طلبك', /^(track\.|c?st\.)/],
    ['صفحة الشكاوي', /^(cmp\.|dep\.|rate\.)/],
    ['صفحة المتجر', /^store\./],
    ['رسائل واتساب', /^wac?\./],
    ['صفحة غير موجودة', /^nf\./]
  ];
  const DEF = I18N.DEFAULTS;
  const groupOf = k => GROUPS.find(g => g[1].test(k))?.[0];
  const TEXT_KEYS = Object.keys(DEF).filter(groupOf).sort((a, b) => GROUPS.findIndex(g => g[1].test(a)) - GROUPS.findIndex(g => g[1].test(b)));
  let texts = {}, textKey = null;
  $('tx-group').innerHTML = '<option value="">كل الأقسام</option>' + GROUPS.map(g => `<option>${g[0]}</option>`).join('');
  async function loadTexts() {
    texts = Object.fromEntries((await api('/rest/v1/site_texts?select=key,value')).map(r => [r.key, r.value]));
    renderTexts();
  }
  const plain = s => String(s).replace(/<[^>]+>/g, '');
  function renderTexts() {
    const q = norm($('tx-q').value), g = $('tx-group').value;
    const list = TEXT_KEYS.filter(k => (!g || groupOf(k) === g) &&
      (!q || norm(plain(texts[k]?.ar || DEF[k][0])).includes(q) || DEF[k].some(v => norm(plain(v)).includes(q))));
    let last = '';
    $('texts-list').innerHTML = list.map(k => {
      const head = groupOf(k) !== last ? `<h3 class="text-group">${last = groupOf(k)}</h3>` : '';
      return head + `<div class="text-row${texts[k] ? ' changed' : ''}"><p>${esc(plain(texts[k]?.ar || DEF[k][0]))}</p>${texts[k] ? '<span class="badge reviewing">معدّل</span>' : ''}<button class="btn small" data-key="${esc(k)}">تعديل</button></div>`;
    }).join('') || '<p class="empty-jobs">لا توجد نتائج.</p>';
  }
  ['tx-q', 'tx-group'].forEach(i => $(i).addEventListener('input', renderTexts));
  $('texts-list').onclick = e => {
    const b = e.target.closest('[data-key]'); if (!b) return;
    textKey = b.dataset.key;
    const f = $('text-form');
    LANGS.forEach((l, i) => {
      f.elements[l].value = texts[textKey]?.[l] || DEF[textKey][i];
      f.querySelector(`[data-def=${l}]`).textContent = 'النص الأصلي: ' + plain(DEF[textKey][i]);
    });
    $('text-where').textContent = groupOf(textKey);
    $('text-reset').hidden = !texts[textKey];
    $('text-dlg').showModal();
  };
  $('text-cancel').onclick = () => $('text-dlg').close();
  $('text-form').onsubmit = busyGuard('جارٍ حفظ النص…', async e => {
    e.preventDefault();
    const el = e.target.elements, value = {};
    LANGS.forEach((l, i) => { const v = el[l].value.trim(); if (v && v !== DEF[textKey][i]) value[l] = v; });
    if (!Object.keys(value).length) {
      if (texts[textKey]) await api('/rest/v1/site_texts?key=eq.' + encodeURIComponent(textKey), { method: 'DELETE' });
    } else {
      const r = await api('/rest/v1/site_texts', { method: 'POST', body: { key: textKey, value, updated_at: new Date().toISOString() },
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' } });
      if (!r?.length) throw new Error('NOT_SAVED');
    }
    $('text-dlg').close(); await loadTexts(); toast('تم حفظ النص');
  });
  $('text-reset').onclick = guard(async () => {
    if (!confirm('سيرجع هذا النص إلى صيغته الأصلية بكل اللغات. متابعة؟')) return;
    await api('/rest/v1/site_texts?key=eq.' + encodeURIComponent(textKey), { method: 'DELETE' });
    $('text-dlg').close(); await loadTexts(); toast('تم استرجاع النص الأصلي');
  });


  // ===== الشكاوي والاستفسارات =====
  // المدير العام يرى كل الأقسام ويحوّل بينها. مسؤول القسم يرى قسمه فقط (الحماية الفعلية في RLS بقاعدة البيانات)
  const C_STATUS = { new: 'جديدة', in_progress: 'قيد المعالجة', resolved: 'تم الحل' };
  const C_KIND = { complaint: 'شكوى', question: 'استفسار' };
  const DEPTS = ['keeta', 'hungerstation', 'accounts', 'car_maintenance', 'jahez', 'keemart', 'ninja', 'ninja_maqadi', 'the_chefs', 'hr', 'development'];
  const deptName = d => DEF['dep.' + d]?.[0] || d;
  let complaints = [], cur = null, cTimer = null, staff = [];
  // اسم المسؤول الموجّهة له الشكوى (المدير يقرأ كل المسؤولين، والمسؤول يقرأ نفسه فقط)
  const personName = id => staff.find(x => x.id == id)?.display_name || '';
  // اللي حل الشكوى: اسمه في القسم، أو "المدير العام" لو الأدمن هو اللي حلها
  const resolverName = c => !c.resolved_by ? '—' : staff.find(x => x.user_id === c.resolved_by && x.display_name)?.display_name
    || (staff.some(x => x.user_id === c.resolved_by) ? 'مسؤول القسم' : 'المدير العام');
  const peopleOf = d => staff.filter(x => x.department === d && x.display_name);
  function cSetup() {
    const mine = access.admin ? DEPTS : DEPTS.filter(d => access.departments.includes(d));
    $('c-fdept').innerHTML = (mine.length > 1 ? '<option value="">كل الأقسام</option>' : '') + mine.map(d => `<option value="${d}">${esc(deptName(d))}</option>`).join('');
    $('c-fdept').hidden = mine.length < 2;
    $('c-role').hidden = access.admin;
    $('c-role').textContent = 'تظهر لك شكاوى: ' + mine.map(deptName).join('، ');
  }
  async function cLoad() {
    const all = [];
    for (let from = 0; ; from += 1000) {
      const part = await api(`/rest/v1/complaints?select=*&order=ref_no.desc&limit=1000&offset=${from}`);
      all.push(...part); if (part.length < 1000) break;
    }
    staff = await api('/rest/v1/department_staff?select=id,user_id,department,display_name&order=id.asc').catch(() => []);
    complaints = all; cRender();
  }
  function cFiltered() {
    const q = norm($('c-q').value), d = $('c-fdept').value, k = $('c-fkind').value, st = $('c-fstatus').value, u = $('c-furgent').value;
    let num = q.replace(/[\s\-+#]/g, '');
    num = /^\d+$/.test(num) ? num : '';
    const tail = num.replace(/^(00966|966|0)/, '');
    return complaints.filter(c => (!d || c.department === d) && (!k || c.kind === k) && (!st || c.status === st) && (!u || c.urgent) &&
      (!q || norm(c.full_name).includes(q) || (num && (String(c.ref_no) === num || (tail.length >= 4 && c.phone.includes(tail))))));
  }
  function cRender() {
    const n = s => complaints.filter(c => c.status === s).length, fresh = n('new');
    $('c-badge').hidden = !fresh; $('c-badge').textContent = fresh;
    document.title = (fresh ? `(${fresh}) ` : '') + 'لوحة الإدارة | Rider Buy';
    $('c-stats').innerHTML = [['', 'كل الشكاوى', complaints.length], ['new', 'جديدة'], ['in_progress', 'قيد المعالجة'], ['resolved', 'تم الحل']]
      .map(([k, t, v]) => `<button class="stat ${k}" data-cs="${k}"><b>${v ?? n(k)}</b><span>${t}</span></button>`).join('');
    const list = cFiltered();
    $('c-rows').innerHTML = list.map(c => `<tr${c.urgent ? ' class="is-urgent"' : ''}>
      <td data-l="رقم الشكوى">${c.ref_no}</td><td data-l="الاسم">${esc(c.full_name)}</td><td data-l="الجوال"><bdi dir="ltr">${esc(local(c.phone))}</bdi></td>
      <td data-l="القسم">${esc(deptName(c.department))}${personName(c.assigned_to) ? `<br><small>${esc(personName(c.assigned_to))}</small>` : ""}</td><td data-l="النوع"><span class="badge kind">${C_KIND[c.kind]}</span>${c.urgent ? ' <span class="badge urgent">عاجلة</span>' : ''}</td>
      <td data-l="التاريخ">${date(c.created_at)}</td><td data-l="الحالة"><span class="badge ${c.status}">${C_STATUS[c.status]}</span></td>
      <td><button class="btn small" data-cid="${c.id}">التفاصيل</button></td></tr>`).join('');
    $('c-empty').hidden = !!list.length;
    checkUrgent();
  }
  ['c-q', 'c-fdept', 'c-fkind', 'c-furgent', 'c-fstatus'].forEach(i => $(i).addEventListener('input', cRender));
  $('c-stats').onclick = e => { const b = e.target.closest('[data-cs]'); if (b) { $('c-fstatus').value = b.dataset.cs; cRender(); } };
  $('c-refresh').onclick = guard(async () => { await cLoad(); toast('تم التحديث'); });

  const cFields = c => [['رقم الشكوى', c.ref_no], ['التاريخ', date(c.created_at)], ['القسم', deptName(c.department)], ['النوع', C_KIND[c.kind] + (c.urgent ? ' — عاجلة' : '')],
    ['الحالة', C_STATUS[c.status]], ['المسؤول', personName(c.assigned_to) || '—'], ['تم الحل بواسطة', resolverName(c)], ['الاسم', c.full_name], ['الجوال', local(c.phone)], ['كود المتابعة', c.track_code]];
  function cWa() {
    const a = $('c-wa'); if (!a || !cur) return;
    const tpl = k => texts[k]?.ar || DEF[k][0];
    const fill = s => s.replace(/\{name\}/g, cur.full_name.split(' ')[0]).replace(/\{ref\}/g, cur.ref_no)
      .replace(/\{link\}/g, new URL('track.html?type=complaint', location.href).href).replace(/\{code\}/g, cur.track_code);
    a.href = 'https://wa.me/' + cur.phone.replace(/\D/g, '') + '?text=' + encodeURIComponent(fill(tpl('wac.' + cur.status)) + '\n' + fill(tpl('wac.track')));
    a.textContent = 'إبلاغه عبر واتساب: ' + C_STATUS[cur.status];
  }
  function cDetail() {
    const c = cur;
    $('c-detail').innerHTML = `
      <h2>${esc(c.full_name)} <span class="badge kind">${C_KIND[c.kind]}</span>${c.urgent ? ' <span class="badge urgent">رسالة عاجلة</span>' : ''}</h2>
      <dl>${cFields(c).map(([k, v]) => `<div><dt>${k}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl>
      <h3>الرسالة</h3><p class="msg-box">${esc(c.message)}</p>${ratingOf(c)}
      <p class="row"><a class="btn small ok" id="c-wa" target="_blank" rel="noopener"></a><a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(c.phone.slice(1))}">محادثة فارغة</a></p>
      <h3>الحالة</h3>
      <div class="row"><button class="btn small" data-cset="in_progress">قيد المعالجة</button><button class="btn small ok" data-cset="resolved">تم الحل</button></div>
      <label class="row">تعديل الحالة <select id="c-status">${Object.entries(C_STATUS).map(([k, v]) => `<option value="${k}"${k === c.status ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      ${access.admin ? `<label class="row">تحويل لقسم آخر <select id="c-move">${DEPTS.map(d => `<option value="${d}"${d === c.department ? ' selected' : ''}>${esc(deptName(d))}</option>`).join('')}</select></label>` : ''}
      ${access.admin && peopleOf(c.department).length > 1 ? `<label class="row">توجيه لمسؤول آخر <select id="c-person">${peopleOf(c.department).map(p => `<option value="${p.id}"${p.id == c.assigned_to ? ' selected' : ''}>${esc(p.display_name)}</option>`).join('')}</select></label>` : ''}
      <h3>ملاحظات داخلية</h3>
      <ul id="c-notes"></ul>
      <form id="c-note-form"><textarea required maxlength="2000" rows="3" aria-label="ملاحظة جديدة" placeholder="أضف ملاحظة…"></textarea><button class="btn small">إضافة الملاحظة</button></form>
      ${access.admin ? '<p class="danger"><button class="link" id="c-del">حذف الشكوى نهائيًا</button></p>' : ''}`;
    cWa();
    $('c-note-form').onsubmit = busyGuard('جارٍ إضافة الملاحظة…', async ev => {
      ev.preventDefault();
      const t = ev.target.querySelector('textarea'), btn = ev.target.querySelector('button'), body = t.value.trim();
      if (!body || btn.disabled) return;
      btn.disabled = true;
      try { await api('/rest/v1/complaint_notes', { method: 'POST', body: { complaint_id: cur.id, body } }); }
      finally { btn.disabled = false; }
      t.value = ''; await cNotes(); toast('تمت إضافة الملاحظة');
    });
  }
  async function cNotes() {
    const list = await api(`/rest/v1/complaint_notes?select=*&complaint_id=eq.${cur.id}&order=id.desc`);
    $('c-notes').innerHTML = list.map(n => `<li><p>${esc(n.body)}</p><small>${date(n.created_at)}</small></li>`).join('') || '<li><em>لا توجد ملاحظات</em></li>';
  }
  async function cUpdate(body, msg) {
    const r = await api(`/rest/v1/complaints?id=eq.${cur.id}`, { method: 'PATCH', body, headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('NOT_UPDATED');
    Object.assign(cur, r[0]); cDetail(); await cNotes(); cRender(); toast(msg);
    const wa = $('c-wa'); wa.classList.remove('pulse'); void wa.offsetWidth; wa.classList.add('pulse');
  }
  async function cOpen(id) {
    cur = complaints.find(c => c.id === id); if (!cur) return;
    if (cur.urgent) { seenUrgent.add(cur.id); saveSeen(); checkUrgent(); }
    cDetail(); $('c-dlg').showModal(); $('c-dlg').scrollTop = 0;
    await cNotes();
  }
  $('c-rows').onclick = guard(async e => { const b = e.target.closest('[data-cid]'); if (b) await cOpen(b.dataset.cid); });
  $('c-detail').addEventListener('click', busyGuard('جارٍ التنفيذ…', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.cset) await cUpdate({ status: t.dataset.cset }, 'تم تحديث الحالة: ' + C_STATUS[t.dataset.cset] + ' — اضغط الزر الأخضر لإبلاغه عبر واتساب');
    if (t.id === 'c-del' && confirm('سيتم حذف الشكوى نهائيًا. هل أنت متأكد؟')) {
      await api(`/rest/v1/complaints?id=eq.${cur.id}`, { method: 'DELETE' });
      $('c-dlg').close(); await cLoad(); toast('تم الحذف');
    }
  }));
  $('c-detail').addEventListener('change', busyGuard('جارٍ التحديث…', async e => {
    if (e.target.id === 'c-status') await cUpdate({ status: e.target.value }, 'تم تحديث الحالة: ' + C_STATUS[e.target.value]);
    if (e.target.id === 'c-move' && e.target.value !== cur.department) {
      if (!confirm('تحويل الشكوى إلى قسم ' + deptName(e.target.value) + '؟')) { e.target.value = cur.department; return; }
      await cUpdate({ department: e.target.value }, 'تم تحويل الشكوى إلى ' + deptName(e.target.value));
    }
    if (e.target.id === 'c-person' && e.target.value != cur.assigned_to) {
      await cUpdate({ assigned_to: +e.target.value }, 'تم توجيه الشكوى إلى ' + personName(e.target.value));
    }
  }));
  $('c-close').onclick = () => $('c-dlg').close();
  $('c-export').onclick = guard(async () => {
    const list = cFiltered();
    if (!list.length) return toast('لا توجد بيانات للتصدير', true);
    const notesAll = [];
    for (let from = 0; ; from += 1000) {
      const part = await api(`/rest/v1/complaint_notes?select=*&order=id.asc&limit=1000&offset=${from}`);
      notesAll.push(...part); if (part.length < 1000) break;
    }
    const rows = [[...cFields(list[0]).map(f => f[0]), 'الرسالة', 'ملاحظات داخلية'],
      ...list.map(c => [...cFields(c).map(f => f[1]), c.message, notesAll.filter(n => n.complaint_id === c.id).map(n => n.body).join(' | ')])];
    download(makeXlsx(rows), `riderbuy-complaints-${new Date().toLocaleDateString('en-CA')}.xlsx`);
  });
  // الشكاوى الجديدة تظهر وحدها كل 20 ثانية بدون تحديث الصفحة
  function cWatch() {
    clearInterval(cTimer);
    let tick = 0;
    cTimer = setInterval(() => {
      if (!session) return;
      if (!$('c-dlg').open) cLoad().catch(() => {});
      if (access.owner && ++tick % 3 === 0 && !document.hidden) { rLoad().catch(() => {}); if (!$('s-dlg').open && !$('prod-dlg').open) sLoad().catch(() => {}); }
    }, 20000);
  }

  // ===== تقييمات الشكاوى والنقاط: للمدير الأساسي فقط (الحماية في complaint_ratings_report بقاعدة البيانات) =====
  // النقاط من 10 حسب النجوم: 1→1، 2→2، 3→6، 4→8، 5→10
  let ratings = [];
  const starsView = n => `<span class="stars-static" aria-label="${n} من 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
  const whoName = r => r.name || (r.is_admin ? 'المدير العام' : '') || (r.email ? r.email.split('@')[0] : '') || 'غير معروف';
  const whoKey = r => r.resolver || 'none';
  function ratingOf(c) {
    const r = access.owner && ratings.find(x => x.complaint_id === c.id);
    return r ? `<h3>تقييم العميل</h3><p>${starsView(r.stars)} <b class="points">${r.points}/10</b></p>${r.comment ? `<p class="msg-box">${esc(r.comment)}</p>` : ''}` : '';
  }
  async function rLoad() { ratings = await api('/rest/v1/rpc/complaint_ratings_report', { method: 'POST', body: {} }) || []; rRender(); }
  function rFiltered() { const d = $('r-fdept').value, w = $('r-fwho').value; return ratings.filter(r => (!d || r.department === d) && (!w || whoKey(r) === w)); }
  function rRender() {
    const people = {};
    for (const r of ratings) {
      const p = people[whoKey(r)] ||= { key: whoKey(r), name: whoName(r), email: r.email, depts: new Set(), n: 0, pts: 0, stars: 0 };
      p.depts.add(deptName(r.department)); p.n++; p.pts += r.points; p.stars += r.stars;
    }
    const list = Object.values(people).sort((a, b) => b.pts / b.n - a.pts / a.n || b.n - a.n);
    $('r-people').innerHTML = list.map(p => `<div class="score"><h3>${esc(p.name)}</h3><small>${esc([...p.depts].join('، '))}</small>${p.email ? `<small dir="ltr">${esc(p.email)}</small>` : ''}
      <span class="big">${(p.pts / p.n).toFixed(1)} <small style="display:inline">/ 10</small></span>
      <small>مجموع النقاط: <b>${p.pts}</b> من ${p.n * 10} — ${p.n} تقييم — متوسط النجوم ${(p.stars / p.n).toFixed(1)}</small></div>`).join('');
    const w = $('r-fwho').value;
    $('r-fwho').innerHTML = '<option value="">كل الأشخاص</option>' + list.map(p => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join('');
    $('r-fwho').value = list.some(p => p.key === w) ? w : '';
    const rows = rFiltered();
    $('r-rows').innerHTML = rows.map(r => `<tr><td data-l="رقم الشكوى">${r.ref}</td><td data-l="القسم">${esc(deptName(r.department))}</td><td data-l="حلها">${esc(whoName(r))}</td>
      <td data-l="التقييم">${starsView(r.stars)}</td><td data-l="النقاط"><b class="points">${r.points}/10</b></td><td data-l="الوصف">${esc(r.comment || '—')}</td><td data-l="التاريخ">${date(r.created_at)}</td></tr>`).join('');
    $('r-empty').hidden = !!rows.length;
  }
  $('r-fdept').innerHTML = '<option value="">كل الأقسام</option>' + DEPTS.map(d => `<option value="${d}">${esc(deptName(d))}</option>`).join('');
  ['r-fdept', 'r-fwho'].forEach(i => $(i).addEventListener('input', rRender));
  $('r-refresh').onclick = guard(async () => { await rLoad(); toast('تم التحديث'); });
  $('r-export').onclick = guard(async () => {
    const rows = rFiltered();
    if (!rows.length) return toast('لا توجد بيانات للتصدير', true);
    download(makeXlsx([['رقم الشكوى', 'القسم', 'حلها', 'البريد', 'النجوم', 'النقاط من 10', 'الوصف', 'التاريخ'],
      ...rows.map(r => [r.ref, deptName(r.department), whoName(r), r.email || '', r.stars, r.points, r.comment || '', date(r.created_at)])]), `riderbuy-ratings-${new Date().toLocaleDateString('en-CA')}.xlsx`);
  });

  // ===== زيارات الموقع: للمدير الأساسي فقط (الحماية في visits_report بقاعدة البيانات) =====
  const V_PAGES = { index: 'الرئيسية', jobs: 'الوظائف', register: 'التسجيل', track: 'تابع طلبك', complaints: 'الشكاوي', store: 'المتجر', about: 'من نحن', privacy: 'الخصوصية', '404': 'صفحة غير موجودة' };
  const num = n => (+n || 0).toLocaleString('en-US');
  async function vLoad() { vRender(await api('/rest/v1/rpc/visits_report', { method: 'POST', body: {} })); }
  function vRender(v) {
    const empty = !v || !v.total;
    $('v-empty').hidden = !empty;
    const card = (title, x, note) => `<div class="score"><h3>${title}</h3><span class="big">${num(x?.visits)}</span><small>زيارة — <b>${num(x?.visitors)}</b> زائر${note ? ' — ' + note : ''}</small></div>`;
    $('v-cards').innerHTML = card('النهارده', v?.today) + card('آخر 7 أيام', v?.week) + card('آخر 30 يوم', v?.month)
      + `<div class="score"><h3>من أول ما بدأ العداد</h3><span class="big">${num(v?.total)}</span><small>زيارة</small></div>`;
    // رسم الأيام: عمود لكل يوم، والرقم يظهر لما تقف عليه أو تلمسه
    const days = v?.daily || [], max = Math.max(1, ...days.map(d => d.visits));
    const dname = d => new Date(d + 'T12:00:00').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
    $('v-chart').setAttribute('aria-label', 'الزيارات يوم بيوم: ' + days.map(d => `${dname(d.day)} ${d.visits}`).join('، '));
    $('v-chart').innerHTML = days.map(d => `<button type="button" class="v-col" data-tip="${esc(dname(d.day))}: ${num(d.visits)} زيارة" aria-label="${esc(dname(d.day))}: ${num(d.visits)} زيارة"><i style="height:${d.visits ? Math.max(3, d.visits / max * 100) : 0}%"></i></button>`).join('');
    $('v-axis').innerHTML = days.map((d, i) => `<span>${i % 5 === 4 || i === days.length - 1 ? new Date(d.day + 'T12:00:00').getDate() + '/' + (new Date(d.day + 'T12:00:00').getMonth() + 1) : ''}</span>`).join('');
    const bars = (rows) => { const m = Math.max(1, ...rows.map(r => r[1])), all = rows.reduce((s, r) => s + r[1], 0) || 1;
      return rows.length ? rows.map(([name, n]) => `<div class="v-bar"><span class="v-name">${esc(name)}</span><span class="v-track"><i style="width:${n / m * 100}%"></i></span><b>${num(n)}</b><small>${Math.round(n / all * 100)}%</small></div>`).join('') : '<p class="muted">لا توجد بيانات.</p>'; };
    $('v-pages').innerHTML = bars((v?.pages || []).map(p => [V_PAGES[p.page] || p.page, p.visits]));
    const dv = v?.devices || {};
    $('v-devices').innerHTML = bars([['موبايل', dv.mobile || 0], ['كمبيوتر', dv.desktop || 0]].filter(r => r[1]).sort((a, b) => b[1] - a[1]));
  }
  $('v-refresh').onclick = guard(async () => { await vLoad(); toast('تم التحديث'); });
  document.querySelector('[data-tab=visits]').addEventListener('click', () => { if (access?.owner) vLoad().catch(() => {}); });

  // ===== الرسائل العاجلة: تنبيه بصوت + إشعار للمسؤول =====
  // العاجلة الجديدة اللي لسه ما اتفتحتش: يظهر شريط أحمر ويرن الصوت مع كل تحديث (كل 20 ثانية) لحد ما المسؤول يفتحها
  let actx = null;
  const seenUrgent = new Set((() => { try { return JSON.parse(localStorage.getItem('rb_urgent_seen')) || []; } catch { return []; } })());
  const notified = new Set();
  const saveSeen = () => { try { localStorage.setItem('rb_urgent_seen', JSON.stringify([...seenUrgent].slice(-300))); } catch {} };
  // المتصفح ما يسمحش بالصوت إلا بعد ضغطة من المستخدم
  function unlockSound() {
    try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); if (actx.state !== 'running') actx.resume().catch(() => {}); } catch {}
  }
  document.addEventListener('pointerdown', () => { unlockSound(); setTimeout(checkUrgent, 300); });
  function ding() {
    unlockSound(); if (!actx || actx.state !== 'running') return false;
    const now = actx.currentTime;
    [[988, 0], [1319, .16], [988, .42], [1319, .58], [988, .84], [1319, 1]].forEach(([f, t]) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, now + t); g.gain.exponentialRampToValueAtTime(.45, now + t + .02); g.gain.exponentialRampToValueAtTime(.0001, now + t + .15);
      o.connect(g).connect(actx.destination); o.start(now + t); o.stop(now + t + .17);
    });
    return true;
  }
  let lastDing = 0;
  function checkUrgent() {
    if (!session) return;
    const list = complaints.filter(c => c.urgent && c.status === 'new' && !seenUrgent.has(c.id));
    $('urgent-banner').hidden = !list.length;
    if (!list.length) return;
    const c = list[0];
    $('urgent-text').textContent = `🚨 رسالة عاجلة من ${c.full_name} — ${deptName(c.department)}${list.length > 1 ? ` (و${list.length - 1} غيرها)` : ''}`;
    $('urgent-open').dataset.id = c.id;
    if (Date.now() - lastDing > 15000) { lastDing = Date.now(); if (!ding()) lastDing = 0; }
    $('sound-on').hidden = !!actx && actx.state === 'running' && (!('Notification' in window) || Notification.permission !== 'default');
    for (const x of list) {
      if (notified.has(x.id)) continue;
      notified.add(x.id);
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          const n = new Notification('رسالة عاجلة — Rider Buy', { body: `${deptName(x.department)}: ${x.full_name}\n${x.message.slice(0, 120)}`, icon: 'assets/icon.png', tag: 'rb-' + x.id, requireInteraction: true });
          n.onclick = () => { window.focus(); tab('complaints'); cOpen(x.id); n.close(); };
        }
      } catch {}
    }
  }
  $('urgent-open').onclick = guard(async () => { tab('complaints'); await cOpen($('urgent-open').dataset.id); });
  $('sound-on').onclick = () => {
    unlockSound(); lastDing = 0;
    try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().then(checkUrgent); } catch {}
    setTimeout(() => { ding(); checkUrgent(); }, 150);
  };

  // ===== المتجر: المنتجات وطلبات الشراء (للمدير الأساسي فقط، والحماية في RLS) =====
  const S_STATUS = { new: 'جديد', sold: 'تم البيع', cancelled: 'ملغي' };
  const PAY = { cash: 'كاش في الإيد', transfer: 'تحويل بنكي' };
  const SB = (window.RB_CONFIG?.SUPABASE_URL || '').replace(/\/$/, '');
  const pImg = path => SB + '/storage/v1/object/public/store/' + path;
  const money = n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ريال';
  const toNum = v => +String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[^\d.]/g, '');
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2)).replace(/[^A-Za-z0-9-]/g, '');
  let orders = [], products = [], sCur = null, pEditing = null;

  async function sLoad() {
    const ordersP = (async () => {
      const all = [];
      for (let from = 0; ; from += 1000) {
        const part = await api(`/rest/v1/store_orders?select=*&order=ref_no.desc&limit=1000&offset=${from}`);
        all.push(...part); if (part.length < 1000) break;
      }
      return all;
    })();
    [orders, products] = await Promise.all([ordersP, api('/rest/v1/store_products?select=*&order=sort.asc,id.asc')]);
    sRender(); pRender();
  }
  function sFiltered() {
    const q = norm($('s-q').value), st = $('s-fstatus').value, num = q.replace(/[\s\-+#]/g, '');
    return orders.filter(o => (!st || o.status === st) &&
      (!q || norm(o.full_name).includes(q) || norm(o.product_name).includes(q) || (/^\d+$/.test(num) && (String(o.ref_no) === num || (num.length >= 4 && o.whatsapp.includes(num.replace(/^0/, '')))))));
  }
  function sRender() {
    const fresh = orders.filter(o => o.status === 'new').length;
    $('s-badge').hidden = !fresh; $('s-badge').textContent = fresh;
    // عدد كل منتج اتباع واسمه، وإجمالي الفلوس
    const sold = orders.filter(o => o.status === 'sold'), by = {};
    for (const o of sold) { const p = by[o.product_name] ||= { name: o.product_name, units: 0, money: 0, n: 0 }; p.units += o.quantity; p.money += +o.paid_amount || 0; p.n++; }
    const total = sold.reduce((a, o) => a + (+o.paid_amount || 0), 0);
    $('s-sales').innerHTML = `<div class="score"><h3>إجمالي المبيعات</h3><span class="big">${esc(money(total))}</span><small>${sold.reduce((a, o) => a + o.quantity, 0)} قطعة في ${sold.length} طلب — ${fresh} طلب جديد مستني</small></div>` +
      Object.values(by).sort((a, b) => b.units - a.units).map(p => `<div class="score"><h3>${esc(p.name)}</h3><span class="big">${p.units} <small style="display:inline">قطعة اتباعت</small></span><small>الإجمالي: <b>${esc(money(p.money))}</b> — ${p.n} طلب</small></div>`).join('');
    const list = sFiltered();
    $('s-rows').innerHTML = list.map(o => `<tr><td data-l="رقم الطلب">${o.ref_no}</td><td data-l="المنتج">${esc(o.product_name)}</td><td data-l="الكمية">${o.quantity}</td>
      <td data-l="الاسم">${esc(o.full_name)}</td><td data-l="الواتساب"><bdi dir="ltr">${esc(o.whatsapp)}</bdi></td><td data-l="التاريخ">${date(o.created_at)}</td>
      <td data-l="الحالة"><span class="badge ${o.status}">${S_STATUS[o.status]}</span></td><td><button class="btn small" data-oid="${o.id}">التفاصيل</button></td></tr>`).join('');
    $('s-empty').hidden = !!list.length;
  }
  ['s-q', 's-fstatus'].forEach(i => $(i).addEventListener('input', sRender));
  $('s-refresh').onclick = guard(async () => { await sLoad(); toast('تم التحديث'); });

  const sTotal = o => (+o.unit_price || 0) * o.quantity;
  const sFields = o => [['رقم الطلب', o.ref_no], ['التاريخ', date(o.created_at)], ['المنتج', o.product_name], ['سعر القطعة', money(o.unit_price)], ['الكمية', o.quantity],
    ['الإجمالي', money(sTotal(o))], ['الاسم', o.full_name], ['الواتساب', o.whatsapp], ['ملاحظة', o.note || '—'], ['الحالة', S_STATUS[o.status]],
    ['المبلغ المدفوع', o.paid_amount != null ? money(o.paid_amount) : '—'], ['طريقة الدفع', PAY[o.payment_method] || '—'], ['تاريخ القفل', o.closed_at ? date(o.closed_at) : '—']];
  function sWaLink(o) {
    const tpl = texts['wa.store']?.ar || DEF['wa.store'][0];
    const msg = tpl.replace(/\{name\}/g, o.full_name.split(' ')[0]).replace(/\{ref\}/g, o.ref_no).replace(/\{product\}/g, o.product_name)
      .replace(/\{qty\}/g, o.quantity).replace(/\{total\}/g, sTotal(o).toLocaleString('en-US', { maximumFractionDigits: 2 }));
    return 'https://wa.me/' + o.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(msg);
  }
  function sDetail() {
    const o = sCur;
    $('s-detail').innerHTML = `
      <h2>طلب شراء #${o.ref_no} <span class="badge ${o.status}">${S_STATUS[o.status]}</span></h2>
      <dl>${sFields(o).map(([k, v]) => `<div><dt>${k}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl>
      <p class="row"><a class="btn small ok" target="_blank" rel="noopener" href="${esc(sWaLink(o))}">كلّمه على واتساب برسالة رايدر باي الجاهزة</a><a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(o.whatsapp)}">محادثة فارغة</a></p>
      ${o.proof_path ? '<h3>صورة التحويل</h3><p><button class="btn small ghost" data-proof="1">عرض صورة التحويل</button></p><div id="s-proof"></div>' : ''}
      ${o.status === 'new' ? `<h3>قفل الطلب</h3>
      <form id="s-close-form" class="close-box" novalidate>
        <div class="choices" role="radiogroup" aria-label="نتيجة الطلب"><label><input type="radio" name="result" value="sold" checked> تم البيع</label><label><input type="radio" name="result" value="cancelled"> لم يتم البيع (إلغاء)</label></div>
        <div id="s-sold-box" class="close-box" style="background:#fff">
          <label>المبلغ اللي اتدفع (ريال)<input name="amount" inputmode="decimal" dir="ltr" value="${sTotal(o)}"></label>
          <div class="choices" role="radiogroup" aria-label="طريقة الدفع"><label><input type="radio" name="method" value="cash"> ${PAY.cash}</label><label><input type="radio" name="method" value="transfer"> ${PAY.transfer}</label></div>
          <label id="s-proof-field" hidden>صورة التحويل (سكرين) *<input name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label>
        </div>
        <button class="btn small" type="submit">قفل الطلب</button>
      </form>` : '<p class="row"><button class="btn small ghost dark" data-reopen="1">إعادة فتح الطلب</button></p>'}
      <p class="danger"><button class="link" id="s-del">حذف الطلب نهائيًا</button></p>`;
    const f = $('s-close-form'); if (!f) return;
    const sync = () => { const sold = f.elements.result.value === 'sold'; $('s-sold-box').hidden = !sold; $('s-proof-field').hidden = !sold || f.elements.method.value !== 'transfer'; };
    f.addEventListener('change', sync); sync();
    // تصغير صورة التحويل أول ما تتختار، فالإرسال يبقى أسرع
    let proofReady = null;
    f.elements.proof.addEventListener('change', e => { const x = e.target.files[0]; proofReady = x && x.type !== 'application/pdf' ? shrink(x, 1400) : null; proofReady?.catch(() => {}); });
    f.onsubmit = busyGuard('جارٍ قفل الطلب…', async ev => {
      ev.preventDefault();
      const el = f.elements, btn = f.querySelector('[type=submit]');
      if (btn.disabled) return;
      if (el.result.value === 'cancelled') {
        if (!confirm('إلغاء الطلب؟ (لم يتم البيع)')) return;
        btn.disabled = true;
        try { await sUpdate({ status: 'cancelled' }); } finally { btn.disabled = false; }
        return toast('تم قفل الطلب: ملغي');
      }
      const amount = toNum(el.amount.value);
      if (!(amount >= 0) || el.amount.value.trim() === '' || amount > 100000) return toast('اكتب المبلغ اللي اتدفع', true);
      if (!el.method.value) return toast('اختر طريقة الدفع: كاش ولا تحويل', true);
      const file = el.proof.files[0];
      if (el.method.value === 'transfer' && !file) return toast('ارفع صورة التحويل', true);
      if (file && file.size > 5 * 1024 * 1024 && file.type === 'application/pdf') return toast('الملف أكبر من 5 ميجا', true);
      btn.disabled = true;
      let path = null;
      try {
        if (el.method.value === 'transfer') {
          prog.step('جارٍ تجهيز صورة التحويل…', 35);
          const pdf = file.type === 'application/pdf', blob = pdf ? file : await (proofReady || shrink(file, 1400));
          path = `proofs/${o.ref_no}-${uid()}.${pdf ? 'pdf' : 'jpg'}`;
          prog.step('جارٍ رفع صورة التحويل…', 80);
          await api('/storage/v1/object/store-proofs/' + path, { method: 'POST', body: blob, headers: { 'Content-Type': pdf ? 'application/pdf' : 'image/jpeg' } });
        }
        prog.step('جارٍ قفل الطلب…', 94);
        try { await sUpdate({ status: 'sold', paid_amount: amount, payment_method: el.method.value, proof_path: path }); }
        catch (e) { if (path) api('/storage/v1/object/store-proofs/' + path, { method: 'DELETE' }).catch(() => {}); throw e; }
        toast('تم البيع وقفل الطلب');
      } finally { btn.disabled = false; }
    });
  }
  async function sUpdate(body) {
    const r = await api(`/rest/v1/store_orders?id=eq.${sCur.id}`, { method: 'PATCH', body, headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('NOT_UPDATED');
    Object.assign(sCur, r[0]); sDetail(); sRender();
  }
  $('s-rows').onclick = e => {
    const b = e.target.closest('[data-oid]'); if (!b) return;
    sCur = orders.find(o => o.id === b.dataset.oid); sDetail(); $('s-dlg').showModal(); $('s-dlg').scrollTop = 0;
  };
  $('s-detail').addEventListener('click', busyGuard('جارٍ التنفيذ…', async e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.proof) {
      const blob = await api('/storage/v1/object/authenticated/store-proofs/' + sCur.proof_path, { raw: true });
      const pdf = sCur.proof_path.endsWith('.pdf'), url = URL.createObjectURL(new Blob([blob], { type: pdf ? 'application/pdf' : 'image/jpeg' }));
      $('s-proof').innerHTML = pdf ? `<iframe src="${url}" title="صورة التحويل"></iframe>` : `<img class="proof-img" src="${url}" alt="صورة التحويل">`;
    }
    if (t.dataset.reopen && confirm('إعادة فتح الطلب؟ بيانات الدفع وصورة التحويل هتتمسح.')) {
      const old = sCur.proof_path;
      await sUpdate({ status: 'new' });
      if (old) api('/storage/v1/object/store-proofs/' + old, { method: 'DELETE' }).catch(() => {});
      toast('تم إعادة فتح الطلب');
    }
    if (t.id === 's-del' && confirm('سيتم حذف الطلب نهائيًا. هل أنت متأكد؟')) {
      if (sCur.proof_path) await api('/storage/v1/object/store-proofs/' + sCur.proof_path, { method: 'DELETE' }).catch(() => {});
      await api(`/rest/v1/store_orders?id=eq.${sCur.id}`, { method: 'DELETE' });
      orders = orders.filter(x => x.id !== sCur.id); $('s-dlg').close(); sRender(); toast('تم الحذف');
    }
  }));
  $('s-close').onclick = () => $('s-dlg').close();
  $('s-export').onclick = guard(async () => {
    const list = sFiltered();
    if (!list.length) return toast('لا توجد بيانات للتصدير', true);
    download(makeXlsx([sFields(list[0]).map(f => f[0]), ...list.map(o => sFields(o).map(f => f[1]))]), `riderbuy-store-${new Date().toLocaleDateString('en-CA')}.xlsx`);
  });

  // تصغير الصورة قبل الرفع (JPEG)
  async function shrink(file, max) {
    let img;
    try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = URL.createObjectURL(file); }); }
    const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close?.();
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
    if (!blob) throw new Error('IMAGE');
    return blob;
  }

  // المنتجات: إضافة وتعديل (الصورة والاسم والوصف والسعر) وإخفاء وحذف
  function pRender() {
    $('prods-list').innerHTML = products.length ? products.map(p => `<div class="job-row prod-row${p.active ? '' : ' off'}">
      <div class="job-info">${p.image ? `<img src="${esc(pImg(p.image))}" alt="">` : ''}<b>${esc(p.name)}</b><small>${esc(money(p.price))}${p.description ? ' — ' + esc(p.description.slice(0, 90)) : ''}</small></div>
      <span class="badge ${p.active ? 'approved' : 'rejected'}">${p.active ? 'ظاهر في المتجر' : 'مخفي'}</span>
      <div class="job-actions"><button class="btn small ghost dark" data-ptoggle="${p.id}">${p.active ? 'إخفاء' : 'إظهار'}</button><button class="btn small" data-pedit="${p.id}">تعديل</button></div></div>`).join('')
      : '<p class="empty-jobs">لا توجد منتجات بعد. اضغط "إضافة منتج".</p>';
  }
  function pEdit(p) {
    pEditing = p || null; imgReady = null; const f = $('prod-form'); f.reset();
    $('prod-title').textContent = p ? 'تعديل منتج' : 'إضافة منتج';
    $('prod-del').hidden = !p;
    $('prod-preview').hidden = !p?.image; if (p?.image) $('prod-preview').src = pImg(p.image);
    if (p) { f.elements.name.value = p.name; f.elements.description.value = p.description || ''; f.elements.price.value = +p.price; f.elements.active.checked = p.active; f.elements.sort.value = p.sort; }
    else f.elements.sort.value = products.length ? Math.max(...products.map(x => x.sort)) + 1 : 1;
    $('prod-dlg').showModal();
  }
  let imgReady = null;
  $('prod-new').onclick = () => pEdit();
  $('prod-cancel').onclick = () => $('prod-dlg').close();
  $('prod-form').elements.image.addEventListener('change', e => {
    const f = e.target.files[0]; $('prod-preview').hidden = !f; if (f) $('prod-preview').src = URL.createObjectURL(f);
    imgReady = f ? shrink(f, 1000) : null; imgReady?.catch(() => {});
  });
  $('prods-list').onclick = busyGuard('جارٍ التحديث…', async e => {
    const ed = e.target.closest('[data-pedit]'), tg = e.target.closest('[data-ptoggle]');
    if (ed) pEdit(products.find(p => p.id == ed.dataset.pedit));
    if (tg) {
      const p = products.find(x => x.id == tg.dataset.ptoggle); tg.disabled = true;
      await api('/rest/v1/store_products?id=eq.' + p.id, { method: 'PATCH', body: { active: !p.active } });
      p.active = !p.active; pRender(); toast(p.active ? 'أصبح ظاهرًا في المتجر' : 'تم الإخفاء من المتجر');
    }
  });
  $('prod-form').onsubmit = busyGuard('جارٍ حفظ المنتج…', async e => {
    e.preventDefault();
    const f = e.target, el = f.elements, btn = f.querySelector('[type=submit]');
    const name = el.name.value.trim(), description = el.description.value.trim(), price = toNum(el.price.value);
    if (name.length < 2) return toast('اكتب اسم المنتج', true);
    if (el.price.value.trim() === '' || !(price >= 0) || price > 100000) return toast('اكتب سعرًا صحيحًا', true);
    const body = { name, description: description || null, price, active: el.active.checked, sort: +el.sort.value || 0 };
    const file = el.image.files[0], old = pEditing?.image;
    btn.disabled = true;
    try {
      if (file) {
        prog.step('جارٍ تجهيز الصورة…', 30);
        const blob = await (imgReady || shrink(file, 1000));
        body.image = `products/${uid()}.jpg`;
        prog.step('جارٍ رفع الصورة…', 78);
        await api('/storage/v1/object/store/' + body.image, { method: 'POST', body: blob, headers: { 'Content-Type': 'image/jpeg' } });
      }
      prog.step('جارٍ حفظ المنتج…', 94);
      const r = await api(pEditing ? '/rest/v1/store_products?id=eq.' + pEditing.id : '/rest/v1/store_products',
        { method: pEditing ? 'PATCH' : 'POST', body, headers: { Prefer: 'return=representation' } });
      if (!r?.length) throw new Error('NOT_SAVED');
      if (file && old) api('/storage/v1/object/store/' + old, { method: 'DELETE' }).catch(() => {});
      // يظهر فورًا من رد الخادم، من غير ما نستنى تحميل كل البيانات من جديد
      if (pEditing) Object.assign(pEditing, r[0]); else products.push(r[0]);
      products.sort((a, b) => a.sort - b.sort || a.id - b.id);
    } finally { btn.disabled = false; }
    $('prod-dlg').close(); pRender(); toast(pEditing ? 'تم حفظ التعديلات' : 'تمت إضافة المنتج');
  });
  $('prod-del').onclick = busyGuard('جارٍ حذف المنتج…', async () => {
    if (!pEditing || !confirm('سيتم حذف المنتج من المتجر نهائيًا (الطلبات القديمة تفضل محفوظة). متابعة؟')) return;
    await api('/rest/v1/store_products?id=eq.' + pEditing.id, { method: 'DELETE' });
    if (pEditing.image) api('/storage/v1/object/store/' + pEditing.image, { method: 'DELETE' }).catch(() => {});
    products = products.filter(x => x.id !== pEditing.id); $('prod-dlg').close(); pRender(); toast('تم الحذف');
  });

  if (session) open().catch(e => { if (e.message !== 'AUTH') logout('تعذر تحميل البيانات. سجّل الدخول من جديد.'); });
  else document.documentElement.classList.remove('has-session', 'is-loading');
})();
