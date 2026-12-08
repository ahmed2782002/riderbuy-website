// صفحة "تابع طلبك": رقم الجوال + كود المتابعة (أو تاريخ الميلاد للطلبات القديمة)
(() => {
  const { t } = I18N;
  const form = document.getElementById('track');
  const $ = n => form.elements[n];
  const alertBox = document.getElementById('t-alert');
  const result = document.getElementById('t-result');
  const submit = form.querySelector('[type=submit]');
  const sw = document.getElementById('t-switch');
  let mode = 'code', data = null, alertKey = '';

  const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s\-()]/g, '');
  const saPhone = s => { const m = digits(s).match(/^(?:\+966|00966|966|0)?(5\d{8})$/); return m ? '+966' + m[1] : null; };

  function setMode(m) {
    mode = m;
    form.querySelector('[data-mode=code]').hidden = m !== 'code';
    form.querySelector('[data-mode=birth]').hidden = m !== 'birth';
    sw.dataset.i18n = m === 'code' ? 'track.no_code' : 'track.use_code';
    sw.textContent = t(sw.dataset.i18n);
  }
  sw.onclick = () => setMode(mode === 'code' ? 'birth' : 'code');

  // البيانات المحفوظة من صفحة التسجيل على نفس الجهاز
  try {
    const saved = JSON.parse(localStorage.getItem('rb_track'));
    if (saved?.phone) $('phone').value = saved.phone;
    if (saved?.code) $('code').value = saved.code;
  } catch {}

  const show = key => { alertKey = key; alertBox.textContent = key ? t(key) : ''; alertBox.hidden = !key; };
  const STEP = { new: 2, reviewing: 2, needs_info: 2, approved: 3, rejected: 3 };
  const date = s => new Date(s).toLocaleDateString(I18N.lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : I18N.lang, { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric' });

  function render() {
    if (!data) { result.hidden = true; return; }
    const n = STEP[data.status] || 1, esc = RB.esc;
    result.className = 'track-result pop st-' + data.status;
    result.innerHTML = `
      <p class="hello">${esc(t('track.hello', { name: data.name || '' }))}</p>
      <div class="st-icon" aria-hidden="true"></div>
      <h2>${esc(t('st.' + data.status))}</h2>
      <ol class="stepper">${[1, 2, 3].map(i => `<li class="${i < n ? 'done' : i === n ? 'now' : ''}"><span>${i}</span>${esc(t('track.step' + i))}</li>`).join('')}</ol>
      <dl><div><dt>${esc(t('track.ref'))}</dt><dd dir="ltr">#${esc(data.ref)}</dd></div><div><dt>${esc(t('track.date'))}</dt><dd>${esc(date(data.created_at))}</dd></div></dl>`;
    result.hidden = false;
  }
  document.addEventListener('rb:lang', () => { setMode(mode); if (alertKey) show(alertKey); render(); });

  let busy = false; // يمنع إرسال البحث أكثر من مرة في نفس الوقت
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    show(''); data = null; render();
    const phone = saPhone($('phone').value);
    const code = $('code').value.trim().toUpperCase(), birth = $('birth').value;
    if (!phone) { show('e.phone'); $('phone').focus(); return; }
    if (mode === 'code' ? !/^[0-9A-F]{8}$/.test(code) : !birth) { show('e.track'); (mode === 'code' ? $('code') : $('birth')).focus(); return; }
    busy = true; submit.disabled = true; submit.classList.add('loading');
    try {
      data = await RB.request('/rest/v1/rpc/track_application', { method: 'POST',
        body: { p_phone: phone, p_code: mode === 'code' ? code : null, p_birth: mode === 'birth' ? birth : null } });
      if (!data) return show('track.not_found');
      try { localStorage.setItem('rb_track', JSON.stringify({ phone: $('phone').value, code: mode === 'code' ? code : '' })); } catch {}
      render();
      result.scrollIntoView({ block: 'center', behavior: 'smooth' }); result.focus({ preventScroll: true });
    } catch (err) {
      const k = ['RATE_LIMIT', 'NETWORK', 'NOT_CONFIGURED'].find(x => err.message.includes(x));
      show(k ? 'm.' + k : 'm.generic');
    } finally { busy = false; submit.disabled = false; submit.classList.remove('loading'); }
  });
  // نفس الجهاز الذي قدّم منه: تظهر الحالة مباشرة
  if (saPhone($('phone').value) && /^[0-9A-F]{8}$/.test($('code').value)) form.requestSubmit();
  $('code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^0-9A-F]/g, ''); });
})();
