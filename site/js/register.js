(() => {
  const form = document.getElementById('reg');
  const $ = n => form.elements[n];
  const MAX = 5 * 1024 * 1024;
  const alertBox = document.getElementById('alert');
  const submit = form.querySelector('[type=submit]');
  const DOCS = { doc_id: 'id', doc_license: 'license', doc_registration: 'registration', doc_photo: 'photo' };

  const fillCities = list => {
    const v = $('city').value;
    $('city').innerHTML = '<option value="">اختر المدينة</option>' + list.map(c => `<option>${RB.esc(c)}</option>`).join('');
    $('city').value = v;
  };
  fillCities(RB.DEFAULT_CITIES);
  RB.settings().then(s => s.cities?.length && fillCities(s.cities)).catch(() => {});
  const iso = years => { const d = new Date(); d.setFullYear(d.getFullYear() - years); return d.toLocaleDateString('en-CA'); };
  $('birth_date').max = iso(18); $('birth_date').min = iso(75);
  if (!RB.configured) show('التسجيل غير مفعّل بعد: لم يتم ربط الموقع بقاعدة البيانات (js/config.js).');

  const radio = n => form.querySelector(`[name=${n}]:checked`)?.value;
  function conditions() {
    const set = (sel, on) => form.querySelectorAll(sel).forEach(e => { e.hidden = !on; });
    set('[data-if=car]', radio('has_car') === 'yes');
    set('[data-if=license]', radio('has_license') === 'yes');
    set('[data-if=foreign]', $('nationality').value !== 'سعودي');
  }
  form.addEventListener('change', e => {
    conditions();
    if (e.target.closest('.field')) setError(e.target.closest('.field'), '');
    if (e.target.type === 'file') e.target.closest('.field').querySelector('.file-name').textContent = e.target.files[0]?.name || '';
  });
  conditions();

  const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s\-()]/g, '');
  const saPhone = s => { const m = digits(s).match(/^(?:\+966|00966|966|0)?(5\d{8})$/); return m ? '+966' + m[1] : null; };
  const anyPhone = s => saPhone(s) || (/^(\+|00)[1-9]\d{8,14}$/.test(digits(s)) ? digits(s).replace(/^00/, '+') : null);

  // يتحقق من محتوى الملف الفعلي وليس من امتداده فقط
  async function sniff(file) {
    const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const is = (...s) => s.every((v, i) => b[i] === v);
    if (is(0x25, 0x50, 0x44, 0x46)) return ['pdf', 'application/pdf'];
    if (is(0xFF, 0xD8, 0xFF)) return ['jpg', 'image/jpeg'];
    if (is(0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) return ['png', 'image/png'];
    return null;
  }

  function setError(field, msg) {
    field.classList.toggle('invalid', !!msg);
    let e = field.querySelector('.err');
    if (!e) { e = document.createElement('small'); e.className = 'err'; field.append(e); }
    e.textContent = msg;
  }
  function show(msg) { alertBox.textContent = msg; alertBox.hidden = !msg; }

  async function validate() {
    let first = null;
    const files = {};
    for (const field of form.querySelectorAll('.field')) {
      setError(field, '');
      if (field.closest('[hidden]')) continue;
      const input = field.querySelector('input,select');
      const name = input.name;
      let msg = '';
      if (input.type === 'radio') msg = radio(name) ? '' : 'اختر نعم أو لا';
      else if (input.type === 'checkbox') msg = input.checked ? '' : 'يجب الموافقة للمتابعة';
      else if (input.type === 'file') {
        const f = input.files[0];
        if (!f) msg = 'هذا الملف مطلوب';
        else if (f.size > MAX) msg = 'حجم الملف أكبر من 5 ميجابايت';
        else if (!f.size) msg = 'الملف فارغ';
        else { const t = await sniff(f); if (t) files[name] = { f, ext: t[0], mime: t[1] }; else msg = 'الصيغة غير مقبولة. المسموح: PDF أو JPG أو PNG'; }
      } else {
        const v = input.value.trim();
        if (!v) msg = 'هذا الحقل مطلوب';
        else if (name === 'full_name' && (v.length < 5 || v.split(/\s+/).length < 2)) msg = 'اكتب الاسم بالكامل';
        else if (name === 'phone' && !saPhone(v)) msg = 'أدخل رقم جوال سعودي صحيح مثل 05XXXXXXXX';
        else if (name === 'whatsapp' && !anyPhone(v)) msg = 'أدخل رقم واتساب صحيح (05XXXXXXXX أو مع مفتاح الدولة)';
        else if (name === 'birth_date' && (v > input.max || v < input.min)) msg = 'يجب أن يكون العمر بين 18 و75 سنة';
        else if (name === 'car_year' && (!/^\d{4}$/.test(digits(v)) || +digits(v) < 1990 || +digits(v) > new Date().getFullYear() + 1)) msg = 'أدخل سنة صنع صحيحة';
      }
      setError(field, msg);
      if (msg) first ||= input;
    }
    if (first) { first.focus(); first.closest('.field').scrollIntoView({ block: 'center' }); }
    return first ? null : files;
  }

  const MESSAGES = {
    DUPLICATE: 'يوجد طلب سابق بهذا الرقم قيد المعالجة أو معتمد. سيتم التواصل معك.',
    RATE_LIMIT: 'تم تجاوز عدد المحاولات المسموح. حاول مرة أخرى بعد ساعة.',
    BAD_TICKET: 'انتهت صلاحية الجلسة. أعد الإرسال.',
    NETWORK: 'تعذر الاتصال. تحقق من الإنترنت ثم أعد المحاولة.',
    NOT_CONFIGURED: 'التسجيل غير مفعّل بعد: لم يتم ربط الموقع بقاعدة البيانات.'
  };

  let busy = false;
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (busy) return;
    busy = true; submit.disabled = true; show('');
    try {
      const files = await validate();
      if (!files) { show('لم يتم الإرسال. راجع الحقول المظللة.'); return; }
      if ($('website').value) return; // مصيدة للبرامج الآلية
      submit.textContent = 'جارٍ الإرسال…';
      const phone = saPhone($('phone').value);
      const ticket = await RB.request('/rest/v1/rpc/create_upload_ticket', { method: 'POST', body: { p_phone: phone } });
      const yes = n => radio(n) === 'yes';
      const p = {
        full_name: $('full_name').value.trim().replace(/\s+/g, ' '), phone, whatsapp: anyPhone($('whatsapp').value),
        nationality: $('nationality').value, city: $('city').value, birth_date: $('birth_date').value,
        has_car: yes('has_car'), car_type: yes('has_car') ? $('car_type').value.trim() : null,
        car_year: yes('has_car') ? +digits($('car_year').value) : null, has_license: yes('has_license'),
        has_iqama: $('nationality').value === 'سعودي' ? null : yes('has_iqama'),
        has_experience: yes('has_experience'), worked_apps: yes('worked_apps'), consent: true
      };
      for (const [name, { f, ext, mime }] of Object.entries(files)) {
        const path = `${ticket}/${DOCS[name]}.${ext}`;
        await RB.request('/storage/v1/object/documents/' + path, { method: 'POST', body: new Blob([f], { type: mime }), headers: { 'Content-Type': mime } });
        p[name] = path;
      }
      await RB.request('/rest/v1/rpc/submit_application', { method: 'POST', body: { p_ticket: ticket, p } });
      form.hidden = true;
      const ok = document.getElementById('success');
      ok.hidden = false; ok.scrollIntoView({ block: 'center' }); ok.focus();
    } catch (e) {
      const code = Object.keys(MESSAGES).find(k => e.message.includes(k));
      show(MESSAGES[code] || 'لم يتم إرسال الطلب. تحقق من البيانات وحاول مرة أخرى.');
      alertBox.scrollIntoView({ block: 'center' });
    } finally {
      busy = false; submit.disabled = false; submit.textContent = 'إرسال الطلب';
    }
  });
})();
