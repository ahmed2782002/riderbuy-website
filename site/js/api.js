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
  let settingsPromise;
  const settings = () => settingsPromise ||= request('/rest/v1/site_settings?select=data&id=eq.1').then(r => r[0].data);
  const DEFAULT_CITIES = ['الرياض','جدة','مكة المكرمة','المدينة المنورة','الدمام','الخبر','الطائف','بريدة','تبوك','أبها','خميس مشيط','حائل','جازان','نجران','الجبيل'];
  const PLATFORMS = { instagram: 'Instagram', tiktok: 'TikTok', snapchat: 'Snapchat', facebook: 'Facebook', whatsapp: 'WhatsApp', x: 'X' };

  return { request, configured, esc, safeUrl, settings, DEFAULT_CITIES, PLATFORMS };
})();
