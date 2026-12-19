// صفحة الشكاوي والاستفسارات: تُرسل للخادم (submit_complaint) وتصل لمسؤول القسم في لوحة التحكم
(() => {
  const { t } = I18N;
  const form = document.getElementById('cmp');
  const el = form.elements;
  const alertBox = document.getElementById('c-alert');
  const success = document.getElementById('c-success');
  const submit = form.querySelector('[type=submit]');
  const count = document.getElementById('c-count');

  const onlyDigits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
  const saPhone = s => { const m = /^\d+$/.test(s) && s.match(/^(?:966|0)?(5\d{8})$/); return m ? '+966' + m[1] : null; };
  const NAME_OK = /^[\p{L}\p{M} .-]+$/u;

  // رقم الجوال: أرقام فقط أثناء الكتابة واللصق
  el.phone.addEventListener('input', e => { const v = onlyDigits(e.target.value).slice(0, 12); if (v !== e.target.value) e.target.value = v; });
  // الاسم: حروف فقط
  el.full_name.addEventListener('input', e => { const v = e.target.value.replace(/[^\p{L}\p{M} .-]/gu, ''); if (v !== e.target.value) e.target.value = v; });
  RB.textOnly(el.message);
  el.message.addEventListener('input', () => { count.textContent = el.message.value.length + ' / 1000'; });

  // الأقسام اللي فيها أكثر من مسؤول (زي هنقرستيشن): العميل يختار الشخص. الأسماء من قاعدة البيانات
  const personField = document.getElementById('c-person-field');
  let people = [];
  function fillPeople() {
    const list = people.filter(p => p.department === el.department.value), keep = el.assigned_to.value;
    personField.hidden = !list.length;
    el.assigned_to.innerHTML = `<option value="">${RB.esc(t('cmp.person_ph'))}</option>` + list.map(p => `<option value="${+p.id}">${RB.esc(p.name)}</option>`).join('');
    if (list.some(p => String(p.id) === keep)) el.assigned_to.value = keep;
    if (!list.length) setError('assigned_to', '');
  }
  // القسم بيتختار من أيقونات: "تطبيقات التوصيل" تفتح اختيار التطبيق، و"مسؤول التطوير" تفتح نوع الطلب.
  // القسم الفعلي اللي بيتبعت للخادم في الخانة المخفية department
  const appField = document.getElementById('c-app-field'), topicField = document.getElementById('c-topic-field'), kindField = document.getElementById('c-kind-field');
  function syncDept() {
    const g = el.dgroup.value;
    appField.hidden = g !== 'apps'; topicField.hidden = g !== 'development';
    // في التطوير نوع الطلب (تعاقدات/استفسارات/شكاوي/تنسيق) بيحدد نوع الرسالة
    kindField.hidden = g === 'development';
    el.department.value = g === 'apps' ? el.app.value : g;
    if (appField.hidden) setError('app', '');
    if (topicField.hidden) setError('dev_topic', '');
    if (kindField.hidden) setError('kind', '');
    fillPeople(); fillUrgent();
  }
  form.addEventListener('change', e => { if (['dgroup', 'app'].includes(e.target.name)) syncDept(); });
  // رسالة عاجلة (تنبيه بصوت للمسؤول): الموارد البشرية (وفاة قريب مثلًا) والصيانة (حادث). لازم تطابق departments.allows_urgent
  const URGENT = { hr: 'cmp.urgent_hr', car_maintenance: 'cmp.urgent_car' };
  const urgentField = document.getElementById('c-urgent-field'), urgentHint = document.getElementById('c-urgent-hint');
  function fillUrgent() {
    const k = URGENT[el.department.value];
    urgentField.hidden = !k;
    if (!k) el.urgent.checked = false;
    else { urgentHint.dataset.i18n = k; urgentHint.textContent = t(k); }
    urgentField.classList.toggle('on', !!k && el.urgent.checked);
  }
  el.urgent.addEventListener('change', fillUrgent);
  if (RB.configured) RB.request('/rest/v1/rpc/department_people', { method: 'POST', body: {} }).then(r => { people = r || []; fillPeople(); }).catch(() => {});

  function setError(name, key) {
    const field = (form.querySelector(`[name=${name}]`)).closest('.field');
    field.classList.toggle('invalid', !!key);
    let e = field.querySelector('.err');
    if (!e) { e = document.createElement('small'); e.className = 'err'; field.append(e); }
    e.dataset.key = key; e.textContent = key ? t(key) : '';
  }
  function show(key) { alertBox.dataset.key = key; alertBox.textContent = key ? t(key) : ''; alertBox.hidden = !key; }
  document.addEventListener('rb:lang', () => {
    form.querySelectorAll('.err').forEach(e => { e.textContent = e.dataset.key ? t(e.dataset.key) : ''; });
    if (alertBox.dataset.key) show(alertBox.dataset.key);
    fillPeople(); fillUrgent();
  });
  form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f?.classList.contains('invalid') && e.target.name) setError(e.target.name, ''); });
  form.addEventListener('change', e => { const f = e.target.closest('.field'); if (f?.classList.contains('invalid') && e.target.name) setError(e.target.name, ''); });

  function validate() {
    const name = el.full_name.value.trim().replace(/\s+/g, ' '), msg = el.message.value.trim();
    const g = el.dgroup.value, topic = g === 'development' ? el.dev_topic.value : '';
    // نوع طلب التطوير يتكتب في أول الرسالة بالعربي عشان المسؤول يشوفه في اللوحة
    const prefix = topic ? `[${I18N.DEFAULTS['dev.' + topic][0]}] ` : '';
    const errs = {
      full_name: name.length < 3 ? 'e.required' : !NAME_OK.test(name) ? 'e.cname' : '',
      phone: !el.phone.value ? 'e.required' : !saPhone(el.phone.value) ? 'e.phone' : '',
      department: g ? '' : 'e.dept',
      app: g === 'apps' && !el.app.value ? 'e.app' : '',
      dev_topic: g === 'development' && !topic ? 'e.topic' : '',
      kind: kindField.hidden || el.kind.value ? '' : 'e.kind',
      assigned_to: personField.hidden || el.assigned_to.value ? '' : 'e.person',
      message: msg.length < 10 || prefix.length + msg.length > 1000 || RB.cleanText(msg) !== msg ? 'e.msg' : ''
    };
    Object.entries(errs).forEach(([k, v]) => setError(k, v));
    const first = Object.keys(errs).find(k => errs[k]);
    if (first) { form.querySelector(first === 'department' ? '[name=dgroup]' : `[name=${first}]`).focus(); return null; }
    const kind = topic ? (topic === 'complaints' ? 'complaint' : 'question') : el.kind.value;
    return { full_name: name, phone: saPhone(el.phone.value), department: el.department.value, kind, message: prefix + msg, urgent: !urgentField.hidden && el.urgent.checked, ...(personField.hidden ? {} : { assigned_to: el.assigned_to.value }) };
  }

  let busy = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    show('');
    if (el.website.value) return; // فخ للبوتات
    const p = validate();
    if (!p) return show('e.fields');
    busy = true; submit.disabled = true; submit.classList.add('loading');
    try {
      const r = await RB.request('/rest/v1/rpc/submit_complaint', { method: 'POST', body: { p } });
      document.getElementById('c-ref').textContent = '#' + r.ref;
      document.getElementById('c-code').textContent = r.code;
      try { localStorage.setItem('rb_track_c', JSON.stringify({ phone: el.phone.value, code: r.code })); } catch {}
      form.hidden = true; success.hidden = false;
      success.scrollIntoView({ block: 'center', behavior: 'smooth' }); success.focus({ preventScroll: true });
    } catch (err) {
      const inv = /INVALID:(\w+)/.exec(err.message);
      if (inv && el[inv[1]]) { setError(inv[1], inv[1] === 'phone' ? 'e.phone' : inv[1] === 'message' ? 'e.msg' : inv[1] === 'full_name' ? 'e.cname' : inv[1] === 'assigned_to' ? 'e.person' : 'e.required'); show('e.fields'); }
      else { const k = ['RATE_LIMIT', 'NETWORK', 'NOT_CONFIGURED'].find(x => err.message.includes(x)); show(k ? 'm.' + k : 'm.cmp_generic'); }
    } finally { busy = false; submit.disabled = false; submit.classList.remove('loading'); }
  });

  document.getElementById('c-again').onclick = () => {
    form.reset(); syncDept(); count.textContent = '0 / 1000'; success.hidden = true; form.hidden = false; el.full_name.focus();
  };
  if (!RB.configured) show('m.NOT_CONFIGURED');
})();
