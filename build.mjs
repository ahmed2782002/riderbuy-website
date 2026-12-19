// يولّد صفحات الموقع العامة: node build.mjs
// النصوص في site/js/i18n.js، والصفحات تحمل مفاتيح data-i18n مع النص العربي كنص افتراضي.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { art } from './art.mjs';

const S = new URL('./site/', import.meta.url);
// سياسة الحماية من XSS: لا يعمل أي سكربت إلا ملفات الموقع نفسه (GitHub Pages لا يقرأ ملف _headers)
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://*.supabase.co; frame-src blob:; connect-src 'self' https://*.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'";
const ctx = {
  window: {}, navigator: { languages: [] }, localStorage: { getItem: () => 'ar', setItem() {} },
  setTimeout() {}, requestAnimationFrame() {}, CustomEvent: class {},
  document: { documentElement: { classList: { add() {}, remove() {} }, hasAttribute: () => true }, readyState: 'loading', addEventListener() {}, querySelectorAll: () => [] }
};
vm.runInNewContext(readFileSync(new URL('js/i18n.js', S), 'utf8'), ctx);
const ar = ctx.window.I18N.t;

// عنصر مترجم: tx('key') أو tx('key', 'h2', 'class="x"')
const tx = (key, tag = 'span', attrs = '') => `<${tag} data-i18n="${key}"${attrs ? ' ' + attrs : ''}>${ar(key)}</${tag}>`;
const icon = d => `<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">${d}</svg></span>`;
const ICONS = {
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 3h6v3H9zM9 13.5l2 2 4-4.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  car: '<path d="M4 16l1.5-5A2 2 0 0 1 7.4 9.5h9.2a2 2 0 0 1 1.9 1.5L20 16v3h-3v-2H7v2H4z"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M6 16c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4M14 10h4M14 13h3"/>',
  license: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 15l1.2-3.2a1.5 1.5 0 0 1 1.4-1h4.8a1.5 1.5 0 0 1 1.4 1L17 15"/><path d="M7 15h10"/>',
  front: '<rect x="4" y="6" width="16" height="12" rx="2"/><circle cx="9.5" cy="11.5" r="2"/><path d="M14 10h3M14 13h3"/>',
  back: '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 9.5h16M7 14h5"/>'
};

function page(name, key, title, body, { extra = '', abs = false, head = '' } = {}) {
  const r = abs ? '/' : '';
  writeFileSync(new URL(name, S), `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">${abs ? '\n<base href="/">' : ''}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0f1f38">
<title>${ar(title)} | ${ar('brand.full')}</title>
<meta name="description" content="${ar('hero.sub')}">
<link rel="icon" href="${r}assets/icon.png">
<link rel="preconnect" href="https://okxwkmdzjvrrokgqvrcq.supabase.co" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${r}css/style.css">${head}
<script src="${r}js/i18n.js"></script>
</head>
<body data-page="${key}" data-title="${title}">
<header id="header"></header>
<main>
${body}
</main>
<footer id="footer"></footer>
<script src="${r}js/config.js"></script>
<script src="${r}js/api.js"></script>
<script src="${r}js/common.js"></script>${extra}
</body>
</html>
`);
}

const pageHead = (t, s, a) => `<div class="page-head${a ? ' has-art' : ''}"><div class="blob b1"></div><div class="blob b2"></div><div class="wrap">${tx(t, 'h1')}${tx(s, 'p')}${a ? art(a, 'end') : ''}</div></div>`;
const cta = `<section class="cta"><div class="wrap">${tx('cta.title', 'h2')}${tx('cta.sub', 'p')}<a class="btn" href="register.html">${tx('cta.btn')}<span class="arrow" aria-hidden="true"></span></a></div></section>`;
const heading = (t, s) => `<div class="heading">${tx(t, 'h2')}${s ? tx(s, 'p', 'class="sub"') : ''}</div>`;
const cities = '<ul class="cities" data-cities></ul>';

const features = [['phone', 'f1t', 'f1d'], ['pin', 'f2t', 'f2d'], ['check', 'f3t', 'f3d'], ['shield', 'f4t', 'f4d']];
const steps = [['s1t', 's1d'], ['s2t', 's2d'], ['s3t', 's3d'], ['s4t', 's4d']];

page('index.html', 'index', 'nav.home', `
<div class="hero">
<div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
<div class="wrap">
<div class="hero-text">
<p class="badge-live"><span class="dot"></span>${tx('hero.badge')}</p>
<h1>${tx('hero.t1')} <span class="grad" data-i18n="hero.t2">${ar('hero.t2')}</span></h1>
${tx('hero.sub', 'p', 'class="lead"')}
<div class="actions"><a class="btn" href="register.html">${tx('cta.btn')}<span class="arrow" aria-hidden="true"></span></a><a class="btn ghost" href="jobs.html">${tx('hero.browse')}</a></div>
<ul class="stats-row">
<li class="stat-pill"><b data-count data-count-cities>15</b>${tx('stat.cities')}</li>
<li class="stat-pill"><b data-count="4">4</b>${tx('stat.steps')}</li>
<li class="stat-pill"><b>100%</b>${tx('stat.online')}</li>
</ul>
</div>
<div class="hero-art">
<div class="ring r1"></div><div class="ring r2"></div>
<img src="assets/hero.svg" data-i18n-alt="hero.alt" alt="${ar('hero.alt')}" width="520" height="460">
<div class="float-card fc1">${icon(ICONS.shield)}<span data-i18n="f4t">${ar('f4t')}</span></div>
<div class="float-card fc2">${icon(ICONS.phone)}<span data-i18n="f1t">${ar('f1t')}</span></div>
</div>
</div>
<svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c240 40 480 40 720 0s480-40 720 0v40H0z"/></svg>
</div>
<section>${art('rider')}<div class="wrap">${heading('feat.title', 'feat.sub')}
<ul class="grid features">${features.map(([i, a, b]) => `<li class="card">${icon(ICONS[i])}${tx(a, 'h3')}${tx(b, 'p')}</li>`).join('')}</ul></div></section>
<section class="alt">${art('steps', 'end')}<div class="wrap">${heading('steps.title', 'steps.sub')}
<ol class="grid steps">${steps.map(([a, b]) => `<li class="card">${tx(a, 'h3')}${tx(b, 'p')}</li>`).join('')}</ol></div></section>
<section>${art('jobs')}<div class="wrap">${heading('jobs.latest', 'jobs.sub')}<ul class="grid jobs" data-jobs data-limit="3"></ul><p class="center more"><a class="btn ghost dark" href="jobs.html">${tx('jobs.all')}<span class="arrow" aria-hidden="true"></span></a></p></div></section>
<section class="alt">${art('map', 'end')}<div class="wrap">${heading('cities.title')}${cities}</div></section>
<section>${art('chat')}<div class="wrap narrow">${heading('faq.title')}
<div data-faq>${[1, 2, 3, 4, 5, 6].map(i => `<details>${tx('q' + i, 'summary')}${tx('a' + i, 'p')}</details>`).join('')}</div></div></section>
<section class="alt">${art('social', 'end')}<div class="wrap">${heading('follow.title')}<div class="social"></div>${tx('follow.empty', 'p', 'data-when-empty')}</div></section>
${cta}`);

page('jobs.html', 'jobs', 'nav.jobs', pageHead('nav.jobs', 'jobs.sub', 'jobs') + `
<section><div class="wrap"><ul class="grid jobs" data-jobs></ul></div></section>
<section class="alt">${art('map')}<div class="wrap">${heading('jobs.cities')}${cities}</div></section>${cta}`);

const field = (name, label, input, cond) => `<div class="field"${cond ? ` data-if="${cond}"` : ''}>${label}${input}</div>`;
const text = (name, type = 'text', attrs = '', cond = '') => field(name, `<label for="${name}" data-i18n="f.${name}">${ar('f.' + name)}</label>`, `<input id="${name}" name="${name}" type="${type}" ${attrs}>`, cond);
const yesno = (name, cond = '') => field(name, `<span class="label" id="l-${name}" data-i18n="f.${name}">${ar('f.' + name)}</span>`,
  `<div class="choices" role="radiogroup" aria-labelledby="l-${name}"><label><input type="radio" name="${name}" value="yes"> ${tx('yes')}</label><label><input type="radio" name="${name}" value="no"> ${tx('no')}</label></div>`, cond);
// خانة رفع ملف. labelKey = عنوان الخانة، group = معرّف عنوان المجموعة (للأمام/الخلف)
const file = (name, ic, labelKey, group = '') => field(name, `<span class="label" id="l-${name}" data-i18n="${labelKey}">${ar(labelKey)}</span>`,
  `<label class="drop">${icon(ICONS[ic])}<img class="thumb" alt="" hidden><span class="drop-text"><b data-pick data-i18n="file.pick">${ar('file.pick')}</b><span class="file-name"></span></span><input id="${name}" name="${name}" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" aria-labelledby="${group ? 'g-' + group + ' ' : ''}l-${name}"></label>`);
// مستند بوجهين: أمامي وخلفي
const docPair = (g, ic, cond = '') => `<div class="doc-group"${cond ? ` data-need="${cond}"` : ''}><p class="group-title" id="g-${g}">${icon(ICONS[ic])}${tx('doc.' + g)}</p>${cond ? `<p class="need-hint">${tx('doc.need_' + cond, 'span')}</p>` : ''}<div class="pair">${file('doc_' + g, 'front', 'side.front', g)}${file('doc_' + g + '_back', 'back', 'side.back', g)}</div></div>`;
const select = name => field(name, `<label for="${name}" data-i18n="f.${name}">${ar('f.' + name)}</label>`, `<select id="${name}" name="${name}"></select>`);
const legend = (n, key) => `<legend><span class="num">${n}</span>${tx(key)}</legend>`;

page('register.html', 'register', 'reg.title', pageHead('reg.title', 'reg.sub', 'card') + `
<section class="form-section"><div class="wrap narrow">
<div id="alert" class="alert" role="alert" hidden></div>
<div id="success" class="success" role="status" tabindex="-1" hidden>
<svg class="check-anim" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg>
${tx('reg.success', 'h2')}<p class="ref">${tx('reg.ref')}: <b id="ref-no" dir="ltr"></b></p>
<div class="track-box" id="track-box" hidden>${tx('reg.code')}<b id="track-code" dir="ltr"></b>${tx('reg.code_hint', 'small')}</div>
<p class="row center-row"><a class="btn" href="track.html">${tx('nav.track')}</a><a class="btn ghost dark" href="index.html">${tx('reg.back')}</a></p></div>
<form id="reg" novalidate>
<fieldset>${legend(1, 'sec.personal')}<div class="fields">
${text('full_name', 'text', 'autocomplete="name" maxlength="100"')}
${text('phone', 'tel', 'dir="ltr" placeholder="05XXXXXXXX" autocomplete="tel"')}
${text('whatsapp', 'tel', 'dir="ltr" placeholder="05XXXXXXXX"')}
${select('nationality')}
${select('city')}
${text('birth_date', 'date')}
</div></fieldset>
<fieldset>${legend(2, 'sec.work')}<div class="fields">
${yesno('has_car')}
${yesno('has_license')}
${text('car_type', 'text', `maxlength="60" data-i18n-ph="f.car_type_ph" placeholder="${ar('f.car_type_ph')}"`, 'car')}
${text('car_year', 'text', 'inputmode="numeric" maxlength="4" placeholder="2020" dir="ltr"', 'car')}
${yesno('has_iqama', 'foreign')}
${yesno('has_experience')}
${yesno('worked_apps')}
</div></fieldset>
<fieldset>${legend(3, 'sec.docs')}${tx('docs.hint', 'p', 'class="hint"')}<div class="fields">
${docPair('id', 'id')}
${docPair('license', 'license', 'license')}
${docPair('registration', 'car', 'car')}
<div class="doc-group"><p class="group-title" id="g-photo">${icon(ICONS.user)}${tx('f.doc_photo')}</p><div class="pair">${file('doc_photo', 'upload', 'doc.photo_hint', 'photo')}</div></div>
</div></fieldset>
<div class="hp" aria-hidden="true"><label>${tx('hp')}<input name="website" tabindex="-1" autocomplete="off"></label></div>
<div class="field consent"><label class="check"><input type="checkbox" name="consent"><span data-i18n-html="consent">${ar('consent')}</span></label></div>
<button class="btn submit" type="submit"><span class="spinner" aria-hidden="true"></span><span class="label" data-i18n="submit">${ar('submit')}</span></button>
<div id="progress" class="progress" hidden><span></span></div>
</form></div></section>`, { extra: '\n<script src="js/register.js"></script>' });

page('track.html', 'track', 'track.title', pageHead('track.title', 'track.sub', 'route') + `
<section class="form-section"><div class="wrap narrow">
<form id="track" class="panel-card track-form" novalidate>
<div class="track-tabs" role="tablist"><button type="button" role="tab" data-type="app" aria-selected="true" data-i18n="track.tab_app">${ar('track.tab_app')}</button><button type="button" role="tab" data-type="complaint" aria-selected="false" data-i18n="track.tab_cmp">${ar('track.tab_cmp')}</button></div>
<div class="field"><label for="t-phone" data-i18n="f.phone">${ar('f.phone')}</label><input id="t-phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9]*" autocomplete="tel" placeholder="05XXXXXXXX" dir="ltr"></div>
<div class="field"><label for="t-code" data-i18n="reg.code">${ar('reg.code')}</label><input id="t-code" name="code" autocomplete="off" dir="ltr" class="code-input" data-i18n-ph="track.code_ph" placeholder="${ar('track.code_ph')}"></div>
<div id="t-alert" class="alert" role="alert" hidden></div>
<button class="btn submit" type="submit"><span class="spinner" aria-hidden="true"></span>${tx('track.btn', 'span', 'class="label"')}</button>
</form>
<div id="t-result" class="track-result" role="status" tabindex="-1" hidden></div>
</div></section>`, { extra: '\n<script src="js/track.js"></script>' });

// الشكاوي والاستفسارات: الأقسام هنا لازم تطابق جدول departments في 007_complaints.sql
// تطبيقات التوصيل كلها تحت أيقونة واحدة، ولما يختارها يظهر له اختيار التطبيق نفسه (القسم الفعلي)
const APPS = ['keeta', 'hungerstation', 'jahez', 'keemart', 'ninja', 'ninja_maqadi', 'the_chefs'];
const DGROUPS = [
  ['apps', 'dep.apps', '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/><path d="M9.5 9h5l-.5 5h-4z"/><path d="M10.8 9V8a1.2 1.2 0 0 1 2.4 0v1"/>'],
  ['accounts', 'dep.accounts', '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8v3H8z"/><path d="M8.5 14h.01M12 14h.01M15.5 14h.01M8.5 17.5h.01M12 17.5h.01M15.5 17.5h.01"/>'],
  ['car_maintenance', 'dep.car_maintenance', '<path d="M4 16l1.5-5A2 2 0 0 1 7.4 9.5h9.2a2 2 0 0 1 1.9 1.5L20 16v3h-3v-2H7v2H4z"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><path d="M9 6.5l1.5-2h3l1.5 2"/>'],
  ['hr', 'dep.hr', '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c1-3.4 3.3-5 6-5s5 1.6 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2c2.4-.2 4.2 1.2 5 4"/>'],
  ['development', 'dep.development', '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>']
];
// خيارات "مسؤول التطوير"
const DEV_TOPICS = ['contracts', 'inquiries', 'complaints', 'supervisors'];
const cfield = (id, labelKey, input, wide = '') => `<div class="field${wide}"><label for="${id}" data-i18n="${labelKey}">${ar(labelKey)}</label>${input}</div>`;
const radios = (id, labelKey, name, items, cls = 'choices') => `<span class="label" id="${id}" data-i18n="${labelKey}">${ar(labelKey)}</span><div class="${cls}" role="radiogroup" aria-labelledby="${id}">${items.map(([v, k, ico]) => `<label><input type="radio" name="${name}" value="${v}">${ico ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ico}</svg>` : ' '}${tx(k)}</label>`).join('')}</div>`;
page('complaints.html', 'complaints', 'cmp.title', pageHead('cmp.title', 'cmp.sub', 'chat') + `
<section class="form-section"><div class="wrap narrow">
<div id="c-success" class="success" role="status" tabindex="-1" hidden>
<svg class="check-anim" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg>
${tx('cmp.success', 'h2')}<p class="ref">${tx('cmp.ref')}: <b id="c-ref" dir="ltr"></b></p>
<div class="track-box">${tx('reg.code')}<b id="c-code" dir="ltr"></b>${tx('cmp.code_hint', 'small')}</div>
<p class="row center-row"><a class="btn" href="track.html?type=complaint">${tx('cmp.track')}</a><button type="button" class="btn ghost dark" id="c-again">${tx('cmp.new')}</button></p></div>
<form id="cmp" class="panel-card" novalidate>
<div id="c-alert" class="alert" role="alert" hidden></div>
<div class="fields">
${cfield('c-name', 'cmp.name', '<input id="c-name" name="full_name" autocomplete="name" maxlength="100">')}
${cfield('c-phone', 'f.phone', '<input id="c-phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9]*" autocomplete="tel" placeholder="05XXXXXXXX" dir="ltr">')}
<div class="field wide" id="c-dept-field">${radios('l-dept', 'cmp.dept', 'dgroup', DGROUPS, 'tiles')}<input type="hidden" name="department" id="c-dept"></div>
<div class="field wide" id="c-app-field" hidden>${radios('l-app', 'cmp.app', 'app', APPS.map(a => [a, 'dep.' + a]), 'choices chips')}</div>
<div class="field wide" id="c-topic-field" hidden>${radios('l-topic', 'cmp.topic', 'dev_topic', DEV_TOPICS.map(d => [d, 'dev.' + d]), 'choices chips')}</div>
<div class="field" id="c-person-field" hidden><label for="c-person" data-i18n="cmp.person">${ar('cmp.person')}</label><select id="c-person" name="assigned_to"></select></div>
<div class="field" id="c-kind-field"><span class="label" id="l-kind" data-i18n="cmp.kind">${ar('cmp.kind')}</span><div class="choices" role="radiogroup" aria-labelledby="l-kind"><label><input type="radio" name="kind" value="complaint"> ${tx('cmp.complaint')}</label><label><input type="radio" name="kind" value="question"> ${tx('cmp.question')}</label></div></div>
<div class="field wide urgent-field" id="c-urgent-field" hidden><label class="check urgent-check"><input type="checkbox" name="urgent" id="c-urgent"><span><b data-i18n="cmp.urgent">${ar('cmp.urgent')}</b><small id="c-urgent-hint" data-i18n="cmp.urgent_hr">${ar('cmp.urgent_hr')}</small></span></label></div>
${cfield('c-msg', 'cmp.msg', `<textarea id="c-msg" name="message" rows="6" maxlength="1000" data-i18n-ph="cmp.msg_ph" placeholder="${ar('cmp.msg_ph')}"></textarea><small class="counter" id="c-count" dir="ltr">0 / 1000</small>`, ' wide')}
</div>
<div class="hp" aria-hidden="true"><label>${tx('hp')}<input name="website" tabindex="-1" autocomplete="off"></label></div>
<button class="btn submit" type="submit"><span class="spinner" aria-hidden="true"></span>${tx('cmp.submit', 'span', 'class="label"')}</button>
</form>
</div></section>`, { extra: '\n<script src="js/complaints.js"></script>' });

// المتجر: المنتجات من قاعدة البيانات (store_products)، والطلب يروح للمدير الأساسي في اللوحة
const sfield = (id, labelKey, input, extra = '') => `<div class="field"><label for="${id}" data-i18n="${labelKey}">${ar(labelKey)}</label>${input}${extra}</div>`;
page('store.html', 'store', 'store.title', pageHead('store.title', 'store.sub', 'store') + `
<section><div class="wrap"><ul class="grid store" data-store><li class="card skeleton"></li><li class="card skeleton"></li><li class="card skeleton"></li></ul>
${tx('store.empty', 'p', 'class="empty-jobs" id="s-empty" hidden')}</div></section>
<dialog id="s-dlg" class="store-dlg" aria-labelledby="s-title">
<form id="s-form" novalidate>
<div class="s-head"><img id="s-img" alt="" hidden><div><p class="muted" data-i18n="store.order_title">${ar('store.order_title')}</p><h2 id="s-title"></h2><p class="price" id="s-price"></p></div></div>
<div id="s-alert" class="alert" role="alert" hidden></div>
<div id="s-done" class="success" role="status" tabindex="-1" hidden><svg class="check-anim" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg><p id="s-done-text"></p></div>
<div class="fields" id="s-fields">
${sfield('s-name', 'cmp.name', '<input id="s-name" name="full_name" autocomplete="name" maxlength="100">')}
${sfield('s-wa', 'store.whatsapp', '<input id="s-wa" name="whatsapp" type="tel" inputmode="numeric" pattern="[0-9]*" autocomplete="tel" placeholder="05XXXXXXXX" dir="ltr" maxlength="15">', `<small class="hint" data-i18n="store.wa_hint">${ar('store.wa_hint')}</small>`)}
${sfield('s-qty', 'store.qty', '<div class="qty"><button type="button" class="qty-btn" data-q="-1" aria-label="-">−</button><input id="s-qty" name="quantity" inputmode="numeric" pattern="[0-9]*" value="1" maxlength="2" dir="ltr"><button type="button" class="qty-btn" data-q="1" aria-label="+">+</button></div>')}
${sfield('s-note', 'store.note', `<textarea id="s-note" name="note" rows="2" maxlength="500" data-i18n-ph="store.note_ph" placeholder="${ar('store.note_ph')}"></textarea>`)}
</div>
<p class="s-total" id="s-total-row">${tx('store.total')}: <b id="s-total"></b></p>
<div class="hp" aria-hidden="true"><label>${tx('hp')}<input name="website" tabindex="-1" autocomplete="off"></label></div>
<div class="row center-row" id="s-actions"><button class="btn submit" type="submit"><span class="spinner" aria-hidden="true"></span>${tx('store.send', 'span', 'class="label"')}</button><button class="btn ghost dark" type="button" id="s-cancel">${tx('store.cancel')}</button></div>
</form></dialog>`, { extra: '\n<script src="js/store.js"></script>' });

page('about.html', 'about', 'about.title', pageHead('about.title', 'about.sub', 'rider') + `
<section><div class="wrap narrow prose">${tx('about.p1', 'p', 'class="lead-dark"')}${tx('about.p2', 'p')}</div></section>
<section class="alt"><div class="wrap"><ul class="grid features">${features.map(([i, a, b]) => `<li class="card">${icon(ICONS[i])}${tx(a, 'h3')}${tx(b, 'p')}</li>`).join('')}</ul></div></section>
<section id="contact">${art('social')}<div class="wrap narrow">${heading('contact.title', 'contact.sub')}<div class="panel-card">${tx('contact.empty', 'p', 'data-when-empty')}<div class="contact-list"></div>${tx('contact.social', 'h2')}<div class="social"></div></div></div></section>${cta}`);

// "تواصل معنا" اتدمجت في صفحة "من نحن": الرابط القديم يحوّل لها
page('contact.html', 'about', 'contact.title', `<section><div class="wrap center"><a class="btn" href="about.html#contact">${tx('contact.title')}</a></div></section>`, { head: '\n<meta http-equiv="refresh" content="0; url=about.html#contact">' });

page('privacy.html', 'privacy', 'footer.privacy', pageHead('footer.privacy', 'priv.sub') + `
<section><div class="wrap narrow prose">
${[1, 2, 3, 4].map(i => tx('priv.h' + i, 'h2') + tx('priv.p' + i, 'p')).join('\n')}
${tx('priv.h5', 'h2')}<ul>${[1, 2, 3].map(i => tx('priv.l' + i, 'li')).join('')}</ul>
</div></section>`);

page('404.html', '404', 'nf.title', pageHead('nf.title', 'nf.sub') + `<section><div class="wrap center"><a class="btn" href="index.html">${tx('reg.back')}</a></div></section>`, { abs: true });
// رقم نسخة لكل ملف js/css (من محتواه): بعد أي تحديث يحمّل المتصفح الملف الجديد فورًا بدل النسخة المخزنة
const ver = f => { try { return createHash('sha1').update(readFileSync(new URL(f, S))).digest('hex').slice(0, 8); } catch { return ''; } };
const PAGES = ['index', 'jobs', 'register', 'track', 'complaints', 'store', 'about', 'contact', 'privacy', '404', 'admin'].map(n => n + '.html');
for (const name of PAGES) {
  const file = new URL(name, S), html = readFileSync(file, 'utf8');
  const out = html.replace(/((?:src|href)="\/?)((?:js|css)\/[\w.-]+\.(?:js|css))(?:\?v=\w+)?"/g, (m, pre, f) => { const v = ver(f); return v ? pre + f + '?v=' + v + '"' : m; });
  if (out !== html) writeFileSync(file, out);
}
console.log('pages built');
