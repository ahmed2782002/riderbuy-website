(() => {
  const { t } = I18N;
  // النصوص قابلة للتعديل من لوحة الإدارة، فتُعامل كنص عادي وليس كود HTML
  const T = (k, v) => RB.esc(t(k, v));
  const page = document.body.dataset.page;
  const root = ''; // صفحة 404 فيها <base>، فالروابط النسبية تعمل في كل الصفحات
  const links = [['index', 'index.html', 'nav.home'], ['jobs', 'jobs.html', 'nav.jobs'], ['register', 'register.html', 'nav.register'], ['track', 'track.html', 'nav.track'], ['complaints', 'complaints.html', 'nav.complaints'], ['store', 'store.html', 'nav.store'], ['about', 'about.html', 'nav.about']];
  // أيقونات شريط الجوال السفلي
  const ICO = {
    index: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    jobs: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    register: '<circle cx="10" cy="8" r="4"/><path d="M3 21c1.3-3.8 4-5.8 7-5.8s5.7 2 7 5.8"/><path d="M19 8v6M16 11h6"/>',
    track: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
    complaints: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    store: '<path d="M4 9h16l-1.5 11h-13z"/><path d="M8 9l2.5-5M16 9l-2.5-5M9 13v3M15 13v3"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'
  };
  const nav = () => links.map(([k, h, key]) => `<a href="${root}${h}"${k === page ? ' aria-current="page"' : ''}>${T(key)}</a>`).join('');
  const globe = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>';
  let settings = null;
  // نصوص معدّلة من لوحة الإدارة: المحفوظة في المتصفح تُطبق فورًا، ثم تتحدث من الخادم
  RB.onTexts(I18N.override).catch(() => {});

  function header() {
    const langs = Object.entries(I18N.LANGS).map(([k, v]) => `<li><button type="button" role="option" lang="${k}" data-lang="${k}" aria-selected="${k === I18N.lang}">${v.name}</button></li>`).join('');
    document.getElementById('header').innerHTML = `
      <div class="wrap bar">
        <a class="brand anim" href="${root}index.html"><img src="${root}assets/logo.png" alt="${T('brand.full')}" width="165" height="44"><span class="logo-ico" aria-hidden="true"></span><span class="logo-txt" aria-hidden="true"></span></a>
        <nav id="nav" aria-label="${T('brand')}">${nav()}</nav>
        <div class="lang">
          <button type="button" class="lang-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="${T('lang')}">${globe}<span>${I18N.LANGS[I18N.lang].name}</span></button>
          <ul class="lang-menu" role="listbox" aria-label="${T('lang')}">${langs}</ul>
        </div>
        <a class="btn small" href="${root}register.html">${T('cta.btn')}</a>
        <button class="menu" aria-label="${T('menu')}" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
      </div>`;
    const btn = document.querySelector('.menu');
    btn.addEventListener('click', () => btn.setAttribute('aria-expanded', document.getElementById('nav').classList.toggle('open')));
    const lb = document.querySelector('.lang-btn'), box = document.querySelector('.lang');
    lb.addEventListener('click', e => { e.stopPropagation(); lb.setAttribute('aria-expanded', box.classList.toggle('open')); });
    box.querySelector('.lang-menu').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) I18N.set(b.dataset.lang); });
  }
  // الجوال: القائمة مخفية في زر ☰، فنعرض الصفحات كأيقونات في شريط ثابت تحت،
  // وكل 10 ثواني أيقونة منها تعرض اسمها عشان الزائر يعرف إن الصفحات دي موجودة
  let qTimer = null, qIdx = 0;
  function quickbar() {
    let q = document.getElementById('quickbar');
    if (!q) { q = document.createElement('nav'); q.id = 'quickbar'; q.className = 'quickbar'; document.body.append(q); }
    q.setAttribute('aria-label', t('brand'));
    // الشكاوي: أيقونة مميزة واسمها ظاهر دايمًا تحتها عشان المندوب يلاقيها بسهولة
    q.innerHTML = links.map(([k, h, key]) => k === 'complaints'
      ? `<a href="${root}${h}" class="q-cmp"${k === page ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg><span class="q-lbl">${T(key)}</span></a>`
      : `<a href="${root}${h}"${k === page ? ' aria-current="page"' : ''} aria-label="${T(key)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg><span class="tip">${T(key)}</span></a>`).join('');
    clearInterval(qTimer);
    const items = [...q.querySelectorAll('a:not([aria-current]):not(.q-cmp)')];
    const hint = () => {
      if (document.hidden || !matchMedia('(max-width:1100px)').matches) return;
      items.forEach(a => a.classList.remove('hint'));
      const a = items[qIdx++ % items.length]; if (!a) return;
      void a.offsetWidth; a.classList.add('hint');
      setTimeout(() => a.classList.remove('hint'), 3800);
    };
    setTimeout(hint, 1500);
    qTimer = setInterval(hint, 10000);
  }

  document.addEventListener('click', () => { const b = document.querySelector('.lang.open'); if (b) { b.classList.remove('open'); b.querySelector('.lang-btn').setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.dispatchEvent(new Event('click')); });

  function footer() {
    document.getElementById('footer').innerHTML = `
      <div class="wrap foot">
        <div><img src="${root}assets/logo-light.png" alt="${T('brand.full')}" width="180"><p>${T('footer.tag')}</p></div>
        <div><h3>${T('footer.links')}</h3>${nav()}<a href="${root}privacy.html">${T('footer.privacy')}</a></div>
        <div><h3>${T('footer.contact')}</h3><div class="contact-list"></div><div class="social"></div><p data-when-empty data-i18n="contact.empty">${T('contact.empty')}</p></div>
      </div>
      <p class="copy">© ${new Date().getFullYear()} Rider Buy — ${T('footer.rights')}</p>`;
  }

  function render() {
    const { esc, safeUrl, PLATFORMS } = RB, s = settings || {};
    const social = Object.entries(PLATFORMS).map(([k, name]) => {
      const v = s.social?.[k];
      return v?.visible && safeUrl(v.url) ? `<a class="chip ${k}" href="${esc(v.url)}" target="_blank" rel="noopener">${name}</a>` : '';
    }).join('');
    const items = [];
    if (s.phone) items.push(`<p><b>${T('contact.phone')}</b><a dir="ltr" href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a></p>`);
    if (s.email) items.push(`<p><b>${T('contact.email')}</b><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>`);
    if (s.address) items.push(`<p><b>${T('contact.address')}</b><span>${esc(s.address)}</span></p>`);
    document.querySelectorAll('.social').forEach(e => e.innerHTML = social);
    document.querySelectorAll('.contact-list').forEach(e => e.innerHTML = items.join(''));
    document.querySelectorAll('[data-when-empty]').forEach(e => e.hidden = !!(social || items.length));
    const list = s.cities?.length ? s.cities : RB.DEFAULT_CITIES;
    document.querySelectorAll('[data-cities]').forEach(e => e.innerHTML = list.map(c => `<li class="reveal in">${RB.esc(I18N.name(c))}</li>`).join(''));
    document.querySelectorAll('[data-count-cities]').forEach(e => { e.dataset.count = list.length; if (e.dataset.done) e.textContent = list.length; });
  }

  // الوظائف من قاعدة البيانات (يضيفها المدير من اللوحة)
  let jobs = null;
  const bag = '<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg></span>';
  const tr = o => RB.esc(o?.[I18N.lang] || o?.ar || '');
  function renderJobs() {
    document.querySelectorAll('[data-jobs]').forEach(box => {
      if (!jobs) { box.innerHTML = '<li class="card skeleton"></li>'.repeat(+box.dataset.limit || 2); return; }
      const list = jobs.slice(0, +box.dataset.limit || jobs.length);
      box.innerHTML = list.length ? list.map((j, i) => `<li class="card job pop" style="--d:${i * 70}ms">${bag}<h3>${tr(j.title)}</h3>${j.description?.ar ? `<p>${tr(j.description)}</p>` : ''}${j.requirements?.ar ? `<p class="req"><b>${T('jobs.req')}</b> ${tr(j.requirements)}</p>` : ''}<a class="btn small" href="${root}register.html">${T('jobs.apply')}</a></li>`).join('')
        : `<li class="empty-jobs">${T('jobs.empty')}</li>`;
    });
  }

  // أسئلة شائعة من لوحة الإدارة (النسخة المكتوبة في الصفحة تظهر إلى أن تصل)
  let faqs = null;
  function renderFaqs() {
    if (!faqs) return;
    document.querySelectorAll('[data-faq]').forEach(box => {
      box.innerHTML = faqs.map((f, i) => `<details class="pop" style="--d:${i * 50}ms"><summary>${tr(f.question)}</summary>${f.answer?.ar ? `<p>${tr(f.answer)}</p>` : ''}</details>`).join('');
    });
  }

  header(); footer(); quickbar(); render(); renderJobs();
  RB.onSettings(s => { settings = s; render(); }).catch(() => {});
  if (document.querySelector('[data-jobs]')) RB.onJobs(j => { jobs = j; renderJobs(); }).catch(() => { jobs ||= []; renderJobs(); });
  if (document.querySelector('[data-faq]')) RB.onFaqs(f => { faqs = f; renderFaqs(); }).catch(() => {});
  document.addEventListener('rb:lang', () => { header(); footer(); quickbar(); render(); renderJobs(); renderFaqs(); scrolled(); });

  // الرأس يتغير شكله عند التمرير
  const scrolled = () => document.getElementById('header').classList.toggle('scrolled', scrollY > 10);
  addEventListener('scroll', scrolled, { passive: true }); scrolled();

  // ظهور العناصر تدريجيًا عند التمرير
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets = document.querySelectorAll('main section h2, main section .sub, .grid > li, details, fieldset, .narrow > p, .narrow > ul, .narrow > h2, .cta .wrap > *, .stat-pill');
  targets.forEach(el => {
    el.classList.add('reveal');
    const i = [...el.parentElement.children].indexOf(el);
    el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms');
  });
  const count = el => {
    const end = +el.dataset.count; if (!end || el.dataset.done) return;
    el.dataset.done = 1;
    if (reduce) { el.textContent = end; return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 1200); el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('in'));
    document.querySelectorAll('[data-count]').forEach(count);
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.dataset.count) count(e.target);
      io.unobserve(e.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(el => io.observe(el));
    document.querySelectorAll('[data-count]').forEach(el => io.observe(el));
  }

  // عداد الزيارات (يظهر للمدير الأساسي في اللوحة): رقم عشوائي للمتصفح بدل أي بيانات شخصية.
  // بيتبعت بعد ما الصفحة تفتح عشان ميأخرش أي حاجة
  if (RB.configured) setTimeout(() => {
    try {
      let v = localStorage.getItem('rb_vid');
      if (!v) { v = crypto.randomUUID(); localStorage.setItem('rb_vid', v); }
      const mobile = navigator.userAgentData?.mobile ?? /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
      RB.request('/rest/v1/rpc/log_visit', { method: 'POST', body: { p: { page, device: mobile ? 'mobile' : 'desktop', visitor: v } } }).catch(() => {});
    } catch {}
  }, 1200);
})();
