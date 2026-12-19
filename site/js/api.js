window.RB = (() => {
  const C = window.RB_CONFIG || {};
  const base = (C.SUPABASE_URL || '').replace(/\/$/, '');
  const configured = !!(base && C.SUPABASE_ANON_KEY);

  async function request(path, { method = 'GET', body, headers = {}, token, raw } = {}) {
    if (!configured) throw new Error('NOT_CONFIGURED');
    const h = { apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + (token || C.SUPABASE_ANON_KEY), ...headers };
    if (body !== undefined && !(body instanceof Blob)) { h['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
    let res;
    try { res = await fetch(base + path, { method, headers: h, body }); }
    catch { throw new Error('NETWORK'); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      const err = new Error(e.message || e.error_description || e.msg || e.error || 'HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    if (raw) return res.blob();
    const t = await res.text();
    return t ? JSON.parse(t) : null;
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = u => /^https:\/\/[^\s]+$/i.test(u || '') ? u : '';
  // نسخة محفوظة في المتصفح تُعرض فورًا، ثم تُحدَّث من الخادم في الخلفية
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem('rb_c_' + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('rb_c_' + k, JSON.stringify(v)); } catch {} }
  };
  const fresh = {};
  function live(key, path, pick) {
    return fresh[key] ||= request(path).then(r => { const v = pick(r); store.set(key, v); return v; });
  }
  // cb(value) تُستدعى فورًا بالنسخة المحفوظة (إن وجدت) ثم مرة أخرى إذا تغيّرت البيانات
  function watch(key, path, pick, cb) {
    const old = store.get(key);
    if (old != null) cb(old);
    return live(key, path, pick).then(v => { if (JSON.stringify(v) !== JSON.stringify(old)) cb(v); return v; });
  }
  const SETTINGS = ['settings', '/rest/v1/site_settings?select=data&id=eq.1', r => r[0].data];
  const JOBS = ['jobs', '/rest/v1/jobs?select=id,title,description,requirements&active=eq.true&order=sort.asc,id.asc', r => r];
  const settings = () => live(...SETTINGS);
  const onSettings = cb => watch(...SETTINGS, cb);
  const onJobs = cb => watch(...JOBS, cb);
  const FAQS = ['faqs', '/rest/v1/faqs?select=id,question,answer&active=eq.true&order=sort.asc,id.asc', r => r];
  const TEXTS = ['texts', '/rest/v1/site_texts?select=key,value', r => Object.fromEntries(r.map(x => [x.key, x.value]))];
  const onFaqs = cb => watch(...FAQS, cb);
  const onTexts = cb => watch(...TEXTS, cb);
  const DEFAULT_CITIES = ['الرياض','جدة','مكة المكرمة','المدينة المنورة','الدمام','الخبر','الطائف','بريدة','تبوك','أبها','خميس مشيط','حائل','جازان','نجران','الجبيل'];
  const PLATFORMS = { instagram: 'Instagram', tiktok: 'TikTok', snapchat: 'Snapchat', facebook: 'Facebook', whatsapp: 'WhatsApp', x: 'X' };

  // خانات الكتابة الحرة (تفاصيل الشكوى، ملاحظة المتجر، تعليق التقييم): حروف وأرقام وعلامات الترقيم العادية بس.
  // أي رموز تانية (< > { } = $ ; " ' ` وغيرها) بتتشال وهو بيكتب أو بيلصق، فمفيش أكواد تتكتب أصلًا
  const NOT_TEXT = /[^\p{L}\p{M}\p{N}\s.,،؛؟?!:()\/%-]/gu;
  const cleanText = s => s.replace(NOT_TEXT, '');
  function textOnly(el) {
    if (!el) return;
    el.addEventListener('input', () => {
      const v = el.value, c = cleanText(v);
      if (c === v) return;
      // نحافظ على مكان المؤشر بعد شيل الرموز
      const pos = cleanText(v.slice(0, el.selectionStart ?? v.length)).length;
      el.value = c; try { el.setSelectionRange(pos, pos); } catch {}
    });
  }

  // منتجات المتجر: تظهر فورًا من النسخة المحفوظة بدل ما الزائر يستنى رد الخادم في كل زيارة
  const STORE = ['store', '/rest/v1/store_products?select=id,name,description,price,image&active=eq.true&order=sort.asc,id.asc', r => r || []];
  const onStore = cb => watch(...STORE, cb);
  const reloadStore = () => { delete fresh.store; return live(...STORE); };

  return { request, configured, esc, safeUrl, settings, onSettings, onJobs, onFaqs, onTexts, onStore, reloadStore, cleanText, textOnly, DEFAULT_CITIES, PLATFORMS };
})();
