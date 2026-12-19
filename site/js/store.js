// متجر رايدر باي: المنتجات يضيفها المدير من اللوحة، وطلب الشراء يُرسل للخادم (place_store_order)
// ويظهر للمدير في تبويب "المتجر"، وهو يتواصل مع المندوب على واتساب ويقفل الطلب.
(() => {
  const { t } = I18N, { esc } = RB;
  const $ = id => document.getElementById(id);
  const box = document.querySelector('[data-store]');
  const dlg = $('s-dlg'), form = $('s-form'), el = form.elements, alertBox = $('s-alert'), submit = form.querySelector('[type=submit]');
  const base = (window.RB_CONFIG?.SUPABASE_URL || '').replace(/\/$/, '');
  const img = path => path ? `${base}/storage/v1/object/public/store/${path.split('/').map(encodeURIComponent).join('/')}` : '';
  const money = n => (+n).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + t('store.currency');
  const onlyDigits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
  // نفس قواعد الخادم: 05XXXXXXXX أو رقم دولي من 10 لـ 15 رقم (بدون +)
  const waOk = s => { let v = s.replace(/^00/, ''); if (/^(966|0)?5\d{8}$/.test(v)) return true; return /^[1-9]\d{9,14}$/.test(v); };
  const NAME_OK = /^[\p{L}\p{M} .-]+$/u;
  const bagIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
  let products = null, cur = null;

  function render() {
    if (!products) return;
    $('s-empty').hidden = !!products.length;
    box.innerHTML = products.map((p, i) => `<li class="card product pop" style="--d:${i * 60}ms">
      <div class="p-img">${p.image ? `<img src="${esc(img(p.image))}" alt="${esc(p.name)}" width="400" height="300" decoding="async" ${i < 4 ? 'fetchpriority="high"' : 'loading="lazy"'}>` : bagIcon}</div>
      <h3>${esc(p.name)}</h3>${p.description ? `<p>${esc(p.description)}</p>` : ''}
      <div class="p-foot"><b class="price">${esc(money(p.price))}</b><button type="button" class="btn small" data-buy="${+p.id}">${esc(t('store.buy'))}</button></div></li>`).join('');
  }
  // أول مرة: من الخادم. بعد كده: النسخة المحفوظة تظهر فورًا وتتحدث في الخلفية لو اتغيّرت
  const set = r => { products = r; render(); };
  const load = () => RB.onStore(set).catch(() => { products ||= []; render(); });
  const reload = () => RB.reloadStore().then(set).catch(() => {});

  function total() {
    const q = Math.min(20, Math.max(1, +el.quantity.value || 1));
    $('s-total').textContent = cur ? money(cur.price * q) : '';
  }
  function setError(name, key) {
    const field = form.querySelector(`[name=${name}]`).closest('.field');
    field.classList.toggle('invalid', !!key);
    let e = field.querySelector('.err');
    if (!e) { e = document.createElement('small'); e.className = 'err'; field.append(e); }
    e.dataset.key = key; e.textContent = key ? t(key) : '';
  }
  function show(key, vars) { alertBox.dataset.key = key; alertBox.textContent = key ? t(key, vars) : ''; alertBox.hidden = !key; }

  function openOrder(p) {
    cur = p; form.reset(); el.quantity.value = 1; show('');
    form.querySelectorAll('.field').forEach(f => { f.classList.remove('invalid'); f.querySelector('.err')?.remove(); });
    $('s-title').textContent = p.name; $('s-price').textContent = money(p.price);
    $('s-img').hidden = !p.image; if (p.image) $('s-img').src = img(p.image);
    $('s-done').hidden = true; $('s-fields').hidden = false; $('s-actions').hidden = false; $('s-total-row').hidden = false;
    $('s-cancel').querySelector('[data-i18n]').dataset.i18n = 'store.cancel'; $('s-cancel').querySelector('[data-i18n]').textContent = t('store.cancel');
    submit.hidden = false; total();
    dlg.showModal(); el.full_name.focus();
  }
  box.addEventListener('click', e => { const b = e.target.closest('[data-buy]'); if (b) openOrder(products.find(p => p.id == b.dataset.buy)); });
  $('s-cancel').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  // الواتساب والكمية: أرقام فقط أثناء الكتابة واللصق
  el.whatsapp.addEventListener('input', e => { const v = onlyDigits(e.target.value).slice(0, 15); if (v !== e.target.value) e.target.value = v; });
  el.quantity.addEventListener('input', e => { const v = onlyDigits(e.target.value).slice(0, 2); if (v !== e.target.value) e.target.value = v; total(); });
  RB.textOnly(el.note);
  el.full_name.addEventListener('input', e => { const v = e.target.value.replace(/[^\p{L}\p{M} .-]/gu, ''); if (v !== e.target.value) e.target.value = v; });
  form.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { el.quantity.value = Math.min(20, Math.max(1, (+el.quantity.value || 1) + +b.dataset.q)); total(); });
  form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f?.classList.contains('invalid') && e.target.name) setError(e.target.name, ''); });

  function validate() {
    const name = el.full_name.value.trim().replace(/\s+/g, ' '), note = el.note.value.trim(), q = +el.quantity.value;
    const errs = {
      full_name: name.length < 3 ? 'e.required' : !NAME_OK.test(name) ? 'e.cname' : '',
      whatsapp: !el.whatsapp.value ? 'e.required' : !waOk(el.whatsapp.value) ? 'e.whatsapp' : '',
      quantity: Number.isInteger(q) && q >= 1 && q <= 20 ? '' : 'e.qty',
      note: note.length > 500 || RB.cleanText(note) !== note ? 'e.note' : ''
    };
    Object.entries(errs).forEach(([k, v]) => setError(k, v));
    const first = Object.keys(errs).find(k => errs[k]);
    if (first) { form.querySelector(`[name=${first}]`).focus(); return null; }
    return { product_id: cur.id, full_name: name, whatsapp: el.whatsapp.value, quantity: q, note };
  }

  let busy = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy || !cur) return;
    show('');
    if (el.website.value) return; // فخ للبوتات
    const p = validate();
    if (!p) return show('e.fields');
    busy = true; submit.disabled = true; submit.classList.add('loading');
    try {
      const r = await RB.request('/rest/v1/rpc/place_store_order', { method: 'POST', body: { p } });
      $('s-done-text').textContent = t('store.done', { ref: '#' + r.ref });
      $('s-done').hidden = false; $('s-fields').hidden = true; $('s-total-row').hidden = true; submit.hidden = true;
      const c = $('s-cancel').querySelector('[data-i18n]'); c.dataset.i18n = 'reg.back'; c.textContent = t('reg.back');
      $('s-done').focus();
    } catch (err) {
      const inv = /INVALID:(\w+)/.exec(err.message);
      if (inv?.[1] === 'product') { show('m.store_product'); reload(); }
      else if (inv && el[inv[1]]) { setError(inv[1], { whatsapp: 'e.whatsapp', quantity: 'e.qty', note: 'e.note', full_name: 'e.cname' }[inv[1]] || 'e.required'); show('e.fields'); }
      else { const k = ['RATE_LIMIT', 'NETWORK', 'NOT_CONFIGURED'].find(x => err.message.includes(x)); show(k ? 'm.' + k : 'm.store_generic'); }
    } finally { busy = false; submit.disabled = false; submit.classList.remove('loading'); }
  });

  document.addEventListener('rb:lang', () => {
    render(); total();
    if (cur) $('s-price').textContent = money(cur.price);
    form.querySelectorAll('.err').forEach(e => { e.textContent = e.dataset.key ? t(e.dataset.key) : ''; });
    if (alertBox.dataset.key) show(alertBox.dataset.key);
  });
  if (RB.configured) load(); else { products = []; render(); }
})();
