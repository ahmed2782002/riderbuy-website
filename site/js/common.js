(() => {
  const page = document.body.dataset.page;
  const links = [['index','index.html','الرئيسية'],['jobs','jobs.html','الوظائف'],['register','register.html','التسجيل'],['about','about.html','عن رايدر باي'],['contact','contact.html','تواصل معنا']];
  const nav = links.map(([k, h, t]) => `<a href="${h}"${k === page ? ' aria-current="page"' : ''}>${t}</a>`).join('');

  document.getElementById('header').innerHTML = `
    <div class="wrap bar">
      <a class="brand" href="index.html"><img src="assets/logo.png" alt="رايدر باي Rider Buy" width="165" height="44"></a>
      <nav id="nav" aria-label="القائمة الرئيسية">${nav}</nav>
      <a class="btn small" href="register.html">سجل الآن</a>
      <button class="menu" aria-label="فتح القائمة" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
    </div>`;
  const btn = document.querySelector('.menu');
  btn.addEventListener('click', () => btn.setAttribute('aria-expanded', document.getElementById('nav').classList.toggle('open')));

  document.getElementById('footer').innerHTML = `
    <div class="wrap foot">
      <div><img src="assets/logo-light.png" alt="Rider Buy" width="180"><p>منصة استقبال وتسجيل مناديب توصيل الطلبات في المملكة العربية السعودية.</p></div>
      <div><h3>روابط</h3>${nav}<a href="privacy.html">سياسة الخصوصية وشروط التسجيل</a></div>
      <div><h3>تواصل معنا</h3><div class="contact-list"></div><div class="social"></div><p data-when-empty>ستتوفر بيانات التواصل قريبًا.</p></div>
    </div>
    <p class="copy">© ${new Date().getFullYear()} Rider Buy — رايدر باي</p>`;

  function render(s) {
    const { esc, safeUrl, PLATFORMS } = RB;
    const social = Object.entries(PLATFORMS).map(([k, name]) => {
      const v = s.social?.[k];
      return v?.visible && safeUrl(v.url) ? `<a class="chip ${k}" href="${esc(v.url)}" target="_blank" rel="noopener">${name}</a>` : '';
    }).join('');
    const items = [];
    if (s.phone) items.push(`<p><b>خدمة العملاء</b><a dir="ltr" href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a></p>`);
    if (s.email) items.push(`<p><b>البريد الإلكتروني</b><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>`);
    if (s.address) items.push(`<p><b>موقع الشركة</b><span>${esc(s.address)}</span></p>`);
    document.querySelectorAll('.social').forEach(e => e.innerHTML = social);
    document.querySelectorAll('.contact-list').forEach(e => e.innerHTML = items.join(''));
    document.querySelectorAll('[data-when-empty]').forEach(e => e.hidden = !!(social || items.length));
  }
  const cities = list => document.querySelectorAll('[data-cities]').forEach(e => e.innerHTML = list.map(c => `<li>${RB.esc(c)}</li>`).join(''));
  cities(RB.DEFAULT_CITIES);
  RB.settings().then(s => { render(s); if (s.cities?.length) cities(s.cities); }).catch(() => {});
})();
