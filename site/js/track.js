// صفحة "تابع طلبك": طلب التسجيل أو الشكوى، برقم الجوال (أرقام فقط) + كود المتابعة
(() => {
  const { t } = I18N;
  const form = document.getElementById('track');
  const $ = n => form.elements[n];
  const alertBox = document.getElementById('t-alert');
  const result = document.getElementById('t-result');
  const submit = form.querySelector('[type=submit]');
  const sub = document.querySelector('.page-head p');
  const tabs = form.querySelectorAll('.track-tabs [data-type]');
  let data = null, alertKey = '', asked = null, rateKey = '', rateStars = 0, rateText = '', type = new URLSearchParams(location.search).get('type') === 'complaint' ? 'complaint' : 'app';

  // الأرقام العربية/الفارسية تتحول لإنجليزية، وأي شيء غير رقم يُحذف
  const onlyDigits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
  // أرقام فقط: 05XXXXXXXX أو 5XXXXXXXX أو 9665XXXXXXXX
  const saPhone = s => { const m = /^\d+$/.test(s) && s.match(/^(?:966|0)?(5\d{8})$/); return m ? '+966' + m[1] : null; };
  const cleanCode = s => String(s).toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 8);
  const CODE = /^[0-9A-F]{8}$/;
  // لكل نوع: الدالة في الخادم، والبيانات المحفوظة، والنصوص
  const TYPES = {
    app: { rpc: 'track_application', store: 'rb_track', sub: 'track.sub', btn: 'track.btn', notFound: 'track.not_found', ref: 'track.ref',
      steps: ['track.step1', 'track.step2', 'track.step3'], st: 'st.', step: { new: 2, reviewing: 2, needs_info: 2, approved: 3, rejected: 3 } },
    complaint: { rpc: 'track_complaint', store: 'rb_track_c', sub: 'track.cmp_sub', btn: 'track.cmp_btn', notFound: 'track.cmp_not_found', ref: 'cmp.ref',
      steps: ['track.cstep1', 'track.cstep2', 'track.cstep3'], st: 'cst.', step: { new: 1, in_progress: 2, resolved: 3 } }
  };

  $('phone').addEventListener('input', e => { const v = onlyDigits(e.target.value).slice(0, 12); if (v !== e.target.value) e.target.value = v; });
  $('code').addEventListener('input', e => { const v = cleanCode(e.target.value); if (v !== e.target.value) e.target.value = v; });

  const show = key => { alertKey = key; alertBox.textContent = key ? t(key) : ''; alertBox.hidden = !key; };
  const date = s => new Date(s).toLocaleDateString(I18N.lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : I18N.lang + '-u-nu-latn', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'long', day: 'numeric' });

  // تبديل النوع: يملأ الخانات من البيانات المحفوظة على نفس الجهاز
  function setType(next, fill = true) {
    type = next; data = null; render(); show('');
    tabs.forEach(b => b.setAttribute('aria-selected', b.dataset.type === type));
    const T = TYPES[type];
    sub.dataset.i18n = T.sub; sub.textContent = t(T.sub);
    const label = submit.querySelector('.label'); label.dataset.i18n = T.btn; label.textContent = t(T.btn);
    if (!fill) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(T.store)); } catch {}
    if (saved?.phone || !$('phone').value) $('phone').value = saved?.phone ? onlyDigits(String(saved.phone)).slice(0, 12) : '';
    $('code').value = saved?.code ? cleanCode(saved.code) : '';
  }
  tabs.forEach(b => b.onclick = () => { if (b.dataset.type !== type) { setType(b.dataset.type); $('code').focus(); } });

  function render() {
    if (!data) { result.hidden = true; return; }
    const T = TYPES[type], n = T.step[data.status] || 1, esc = RB.esc;
    const extra = type === 'complaint' ? `<div><dt>${esc(t('cmp.dept'))}</dt><dd>${esc(t('dep.' + data.department))}</dd></div><div><dt>${esc(t('cmp.kind'))}</dt><dd>${esc(t('cmp.' + data.kind))}</dd></div>` : '';
    result.className = 'track-result pop st-' + data.status;
    result.innerHTML = `
      <p class="hello">${esc(t('track.hello', { name: data.name || '' }))}</p>
      <div class="st-icon" aria-hidden="true"></div>
      <h2>${esc(t(T.st + data.status))}</h2>
      <ol class="stepper">${T.steps.map((k, i) => `<li class="${i + 1 < n ? 'done' : i + 1 === n ? 'now' : ''}"><span>${i + 1}</span>${esc(t(k))}</li>`).join('')}</ol>
      <dl><div><dt>${esc(t(T.ref))}</dt><dd dir="ltr">#${esc(data.ref)}</dd></div><div><dt>${esc(t('track.date'))}</dt><dd>${esc(date(data.created_at))}</dd></div>${extra}</dl>${rateHtml()}`;
    result.hidden = false;
    bindRate();
  }
  // تقييم الشكوى بعد حلها: نجوم + وصف، ويروح للمدير الأساسي
  const starsView = n => '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i>';
  function rateHtml() {
    if (type !== 'complaint' || data.status !== 'resolved') return '';
    const esc = RB.esc;
    if (data.rated) return `<p class="rate-done">${esc(t('rate.thanks'))} <span class="stars-static" aria-label="${esc(t('rate.star', { n: data.rated }))}">${starsView(data.rated)}</span></p>`;
    return `<form class="rate-box" id="rate" novalidate>
      <h3>${esc(t('rate.title'))}</h3><p>${esc(t('rate.sub'))}</p>
      <fieldset class="stars" role="radiogroup" aria-label="${esc(t('rate.stars'))}">${[1, 2, 3, 4, 5].map(n => `<label class="${n <= rateStars ? 'on' : ''}"><input type="radio" name="stars" value="${n}"${n === rateStars ? ' checked' : ''}><span aria-hidden="true">★</span><span class="sr">${esc(t('rate.star', { n }))}</span></label>`).join('')}</fieldset>
      <div class="field"><label for="r-comment">${esc(t('rate.comment'))}</label><textarea id="r-comment" name="comment" rows="3" maxlength="500" placeholder="${esc(t('rate.comment_ph'))}">${esc(rateText)}</textarea></div>
      <div class="alert" role="alert"${rateKey ? '' : ' hidden'}>${esc(rateKey ? t(rateKey) : '')}</div>
      <button class="btn submit" type="submit"><span class="spinner" aria-hidden="true"></span><span class="label">${esc(t('rate.submit'))}</span></button></form>`;
  }
  function bindRate() {
    const f = document.getElementById('rate'); if (!f) return;
    const paint = n => f.querySelectorAll('.stars label').forEach((l, i) => l.classList.toggle('on', i < n));
    f.addEventListener('change', e => { if (e.target.name === 'stars') { rateStars = +e.target.value; paint(rateStars); } });
    f.querySelectorAll('.stars label').forEach((l, i) => { l.onmouseenter = () => paint(i + 1); l.onmouseleave = () => paint(rateStars); });
    RB.textOnly(f.elements.comment);
    f.elements.comment.addEventListener('input', e => { rateText = e.target.value; });
    const say = k => { rateKey = k; const a = f.querySelector('.alert'); a.textContent = k ? t(k) : ''; a.hidden = !k; };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = f.querySelector('[type=submit]'); if (btn.disabled) return;
      const comment = f.elements.comment.value.trim();
      if (!rateStars) return say('e.stars');
      if (comment.length > 500 || RB.cleanText(comment) !== comment) return say('e.rate_comment');
      say(''); btn.disabled = true; btn.classList.add('loading');
      try {
        await RB.request('/rest/v1/rpc/rate_complaint', { method: 'POST', body: { p_phone: asked.phone, p_code: asked.code, p_stars: rateStars, p_comment: comment } });
        data.rated = rateStars; rateText = ''; render();
      } catch (err) {
        if (err.message.includes('ALREADY_RATED')) { data.rated = data.rated || rateStars; return render(); }
        const k = err.message.includes('INVALID:comment') ? 'e.rate_comment' : err.message.includes('INVALID:stars') ? 'e.stars'
          : ['RATE_LIMIT', 'NETWORK', 'NOT_CONFIGURED'].find(x => err.message.includes(x));
        say(k ? (k.startsWith('e.') ? k : 'm.' + k) : 'm.generic');
      } finally { btn.disabled = false; btn.classList.remove('loading'); }
    });
  }
  document.addEventListener('rb:lang', () => { setType(type, false); if (alertKey) show(alertKey); render(); });

  let busy = false; // يمنع إرسال البحث أكثر من مرة في نفس الوقت
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    show(''); data = null; render();
    const T = TYPES[type], raw = $('phone').value.trim(), phone = saPhone(raw);
    const code = $('code').value.trim().toUpperCase();
    if (!phone) { show('e.phone'); $('phone').focus(); return; }
    if (!CODE.test(code)) { show('e.track'); $('code').focus(); return; }
    busy = true; submit.disabled = true; submit.classList.add('loading');
    try {
      data = await RB.request('/rest/v1/rpc/' + T.rpc, { method: 'POST', body: { p_phone: phone, p_code: code } });
      if (!data) return show(T.notFound);
      asked = { phone, code }; rateKey = ''; rateStars = 0; rateText = '';
      try { localStorage.setItem(T.store, JSON.stringify({ phone: raw, code })); } catch {}
      render();
      result.scrollIntoView({ block: 'center', behavior: 'smooth' }); result.focus({ preventScroll: true });
    } catch (err) {
      const k = ['RATE_LIMIT', 'NETWORK', 'NOT_CONFIGURED'].find(x => err.message.includes(x));
      show(k ? 'm.' + k : 'm.generic');
    } finally { busy = false; submit.disabled = false; submit.classList.remove('loading'); }
  });

  setType(type);
  // نفس الجهاز الذي قدّم منه: تظهر الحالة مباشرة
  if (saPhone($('phone').value) && CODE.test($('code').value)) form.requestSubmit();
})();
