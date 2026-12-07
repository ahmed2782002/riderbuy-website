(() => {
  const { esc, request, PLATFORMS } = RB;
  const $ = id => document.getElementById(id);
  const STATUS = { new: 'جديد', reviewing: 'قيد المراجعة', approved: 'معتمد', rejected: 'غير معتمد', needs_info: 'يحتاج إلى استكمال البيانات' };
  const DOCS = { doc_id: 'الهوية / الإقامة', doc_license: 'رخصة القيادة', doc_registration: 'استمارة السيارة', doc_photo: 'الصورة الشخصية' };
  let session = null, apps = [], current = null, settings = null, page = 0;
  const PER = 25;
  try { session = JSON.parse(sessionStorage.getItem('rb_session')); } catch {}

  function save(s) {
    session = s && { access_token: s.access_token, refresh_token: s.refresh_token, expires: Date.now() + s.expires_in * 1000 };
    try { session ? sessionStorage.setItem('rb_session', JSON.stringify(session)) : sessionStorage.removeItem('rb_session'); } catch {}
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

  function logout(msg = '') {
    if (session) request('/auth/v1/logout', { method: 'POST', token: session.access_token }).catch(() => {});
    save(null); apps = []; current = null;
    $('rows').innerHTML = ''; $('detail').innerHTML = ''; if ($('dlg').open) $('dlg').close();
    $('app').hidden = true; $('login').hidden = false; $('login-error').textContent = msg;
  }

  async function open() {
    if (!await api('/rest/v1/rpc/is_admin', { method: 'POST', body: {} })) return logout('هذا الحساب لا يملك صلاحية الإدارة.');
    $('login').hidden = true; $('app').hidden = false;
    await Promise.all([load(), loadSettings()]);
  }

  $('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, b = f.querySelector('button');
    b.disabled = true; $('login-error').textContent = '';
    try {
      save(await request('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: f.email.value.trim(), password: f.password.value } }));
      f.password.value = '';
      await open();
    } catch (err) {
      $('login-error').textContent = err.message === 'NOT_CONFIGURED' ? 'لم يتم ربط الموقع بقاعدة البيانات (js/config.js).'
        : err.message === 'NETWORK' ? 'تعذر الاتصال بالخادم.' : 'بيانات الدخول غير صحيحة.';
    } finally { b.disabled = false; }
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
    ['إقامة سارية', yn(a.has_iqama)], ['خبرة في التوصيل', yn(a.has_experience)], ['عمل في تطبيقات التوصيل', yn(a.worked_apps)]];

  $('rows').onclick = guard(async e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    current = apps.find(a => a.id === b.dataset.id);
    $('detail').innerHTML = `
      <h2>${esc(current.full_name)}</h2>
      <dl>${fields(current).map(([k, v]) => `<div><dt>${k}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl>
      <p><a class="btn small ghost" target="_blank" rel="noopener" href="https://wa.me/${esc(current.whatsapp.slice(1))}">مراسلة عبر واتساب</a></p>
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
    $('dlg').showModal(); $('dlg').scrollTop = 0;
    $('note-form').onsubmit = guard(async ev => {
      ev.preventDefault();
      const t = ev.target.querySelector('textarea'), body = t.value.trim(); if (!body) return;
      await api('/rest/v1/application_notes', { method: 'POST', body: { application_id: current.id, body } });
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
    render(); toast('تم تحديث الحالة: ' + STATUS[status]);
  }
  const blobOf = path => api('/storage/v1/object/authenticated/documents/' + path, { raw: true });
  function download(blob, name) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  $('detail').addEventListener('click', guard(async e => {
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
  $('detail').addEventListener('change', guard(async e => { if (e.target.id === 'd-status') await setStatus(e.target.value); }));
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
  $('settings').onsubmit = guard(async e => {
    e.preventDefault();
    const el = e.target.elements, social = {};
    for (const k of Object.keys(PLATFORMS)) {
      const url = el['url_' + k].value.trim(), visible = el['vis_' + k].checked;
      if ((url || visible) && !RB.safeUrl(url)) return toast(`رابط ${PLATFORMS[k]} يجب أن يبدأ بـ https://`, true);
      social[k] = { url, visible };
    }
    const cities = [...new Set(el.cities.value.split('\n').map(s => s.trim()).filter(Boolean))];
    if (!cities.length) return toast('أضف مدينة واحدة على الأقل', true);
    const data = { phone: el.phone.value.trim(), email: el.email.value.trim(), address: el.address.value.trim(), social, cities };
    const r = await api('/rest/v1/site_settings?id=eq.1', { method: 'PATCH', body: { data }, headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('NOT_UPDATED');
    toast('تم حفظ الإعدادات');
  });
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-selected', x === b));
    $('tab-apps').hidden = b.dataset.tab !== 'apps'; $('tab-settings').hidden = b.dataset.tab !== 'settings';
  });

  if (session) open().catch(() => logout());
})();
