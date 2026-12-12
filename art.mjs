// رسومات متحركة صغيرة بتتحط في المساحات الفاضية جنب عناوين الأقسام وفي رأس كل صفحة.
// كل رسمة SVG بتعبر عن محتوى القسم، والحركة كلها CSS في site/css/style.css (قسم "رسومات المساحات الفاضية").
// الألوان: ik = لون الحبر (كحلي على الفاتح، فاتح على الغامق)، pp = لون الورقة، ln = خطوط خفيفة.
const svg = body => `<svg viewBox="0 0 240 190" focusable="false">${body}</svg>`;
const pin = (x, y, n) => `<g transform="translate(${x} ${y})"><g class="a-pin p${n}"><path d="M0 0c-9-11-14-18-14-25a14 14 0 0 1 28 0c0 7-5 14-14 25z" fill="#ef7b2d"/><circle cy="-25" r="5" fill="#fff"/></g></g>`;
const star = (x, y, n) => `<path class="a-tw t${n}" d="M${x} ${y - 12}l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#f5b326"/>`;
const heart = 'M0 6c-6-8-18-4-14 6 2 5 14 14 14 14s12-9 14-14c4-10-8-14-14-6z';

export const ART = {
  // مندوب على سكوتر ماشي، العجل بيلف والطريق بيتحرك
  rider: svg(`
<ellipse class="ln" cx="124" cy="176" rx="86" ry="5"/>
<g class="a-speed"><path d="M14 92h38M2 112h46M20 132h30" stroke="#f5b326" stroke-width="5" stroke-linecap="round"/></g>
<path class="a-road" d="M0 184h240" stroke="#f5b326" stroke-width="4" stroke-dasharray="20 16" stroke-linecap="round"/>
<g class="a-bob">
<rect x="50" y="80" width="50" height="44" rx="7" fill="#ef7b2d"/><path d="M75 80v44M50 97h50" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>
<path class="iks" d="M76 152h66l26-48h12" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<path class="iks" d="M170 104l6 50" stroke-width="8" stroke-linecap="round"/>
<path d="M112 138l12-42" stroke="#f5b326" stroke-width="17" stroke-linecap="round"/>
<path d="M124 100l50 6" stroke="#f5b326" stroke-width="8" stroke-linecap="round"/>
<path class="iks" d="M112 140l30-2 2 14" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="130" cy="78" r="13" fill="#d99a6c"/>
<path class="ik" d="M116 77a14 14 0 0 1 28 0z"/><path class="ik" d="M141 73h11a3 3 0 0 1 0 6h-11z"/>
</g>
<g class="a-wheel"><circle class="pp iks" cx="78" cy="158" r="16" stroke-width="6"/><path class="iks" d="M78 146v24M66 158h24" stroke-width="3"/></g>
<g class="a-wheel"><circle class="pp iks" cx="176" cy="158" r="16" stroke-width="6"/><path class="iks" d="M176 146v24M164 158h24" stroke-width="3"/></g>`),

  // موبايل عليه خطوات بتتعلّم ✓ واحدة ورا التانية
  steps: svg(`
<ellipse class="ln" cx="120" cy="182" rx="60" ry="5"/>
<g class="a-bob2"><rect class="ik" x="72" y="8" width="96" height="168" rx="18"/>
<rect class="pp" x="80" y="26" width="80" height="136" rx="8"/><rect x="108" y="15" width="24" height="5" rx="2.5" fill="#fff" fill-opacity=".45"/>
${[0, 1, 2].map(i => { const y = 52 + i * 40; return `<g class="a-step s${i}"><circle class="dot ln" cx="98" cy="${y}" r="10"/><path class="tick" d="M93 ${y}l4 4 7-8" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><rect class="ln" x="114" y="${y - 9}" width="36" height="7" rx="3.5"/><rect class="ln" x="114" y="${y + 3}" width="24" height="6" rx="3"/></g>`; }).join('')}
</g>
<g class="a-badge"><circle cx="176" cy="40" r="18" fill="#22a06b"/><path d="M168 40l6 6 11-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`),

  // شنطة شغل بتطلع وتنزل ونجوم بتلمع
  jobs: svg(`
<ellipse class="ln a-shadow" cx="120" cy="176" rx="58" ry="6"/>
<g class="a-bob2"><path class="iks" d="M100 66V54a9 9 0 0 1 9-9h22a9 9 0 0 1 9 9v12" fill="none" stroke-width="8"/>
<rect x="62" y="64" width="116" height="92" rx="14" fill="#ef7b2d"/><path d="M62 98h116" stroke="#f5b326" stroke-width="10"/>
<rect class="ik" x="110" y="90" width="20" height="20" rx="4"/></g>
${star(36, 56, 1)}${star(204, 44, 2)}${star(208, 134, 3)}${star(30, 140, 4)}`),

  // خريطة عليها دبابيس مدن بتنزل وطريق بيترسم بينها
  map: svg(`
<path class="pp iks" d="M18 54l68-22 68 22 68-22v120l-68 22-68-22-68 22z" stroke-width="3" stroke-linejoin="round"/>
<path class="lns" d="M86 32v120M154 54v120" stroke-width="3"/>
<path class="a-route" d="M50 140C80 100 104 128 122 104S170 70 196 82" fill="none" stroke="#f5b326" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 9"/>
${pin(50, 140, 1)}${pin(122, 106, 2)}${pin(196, 84, 3)}`),

  // فقاعات كلام: سؤال وبعدين رد بيكتب
  chat: svg(`
<g class="a-pop b1"><path class="ik" d="M30 22h112a14 14 0 0 1 14 14v44a14 14 0 0 1-14 14H66L42 114V94H30a14 14 0 0 1-14-14V36a14 14 0 0 1 14-14z"/>
<text x="86" y="76" font-size="46" font-weight="900" fill="#f5b326" text-anchor="middle" font-family="Tajawal,sans-serif">?</text></g>
<g class="a-pop b2"><path d="M98 98h112a14 14 0 0 1 14 14v38a14 14 0 0 1-14 14h-12v20l-24-20H98a14 14 0 0 1-14-14v-38a14 14 0 0 1 14-14z" fill="#ef7b2d"/>
<circle class="a-type d1" cx="130" cy="131" r="7" fill="#fff"/><circle class="a-type d2" cx="154" cy="131" r="7" fill="#fff"/><circle class="a-type d3" cx="178" cy="131" r="7" fill="#fff"/></g>`),

  // موبايل وقلوب وإعجابات طالعة منه (تابعنا / تواصل)
  social: svg(`
<ellipse class="ln" cx="96" cy="182" rx="46" ry="5"/>
<rect class="ik" x="58" y="40" width="76" height="136" rx="15"/><rect class="pp" x="65" y="54" width="62" height="108" rx="6"/>
<circle cx="96" cy="84" r="14" fill="#f5b326"/><rect class="ln" x="76" y="108" width="40" height="7" rx="3.5"/><rect class="ln" x="82" y="122" width="28" height="6" rx="3"/>
<g transform="translate(168 120)"><path class="a-float f1" d="${heart}" fill="#ef4f4f"/></g>
<g transform="translate(196 92)"><path class="a-float f2" d="${heart}" fill="#ef7b2d"/></g>
<g transform="translate(164 70)"><path class="a-float f3" d="${heart}" fill="#f5b326"/></g>
<g class="a-ring"><circle cx="134" cy="44" r="13" fill="#ef4f4f"/><text x="134" y="50" font-size="16" font-weight="900" fill="#fff" text-anchor="middle" font-family="sans-serif">3</text></g>`),

  // بطاقة هوية بتتملا وعلامة قبول بتظهر (التسجيل)
  card: svg(`
<ellipse class="ln" cx="120" cy="178" rx="78" ry="5"/>
<g class="a-bob2"><rect class="pp iks" x="30" y="42" width="180" height="116" rx="14" stroke-width="4"/>
<rect x="30" y="42" width="180" height="26" rx="14" fill="#f5b326"/><rect x="30" y="56" width="180" height="12" fill="#f5b326"/>
<circle class="ik" cx="74" cy="108" r="22"/><circle cx="74" cy="101" r="8" fill="#d99a6c"/><path d="M60 124a14 12 0 0 1 28 0z" fill="#d99a6c"/>
<path class="a-write w1 lns" d="M110 96h78" stroke-width="7" stroke-linecap="round"/>
<path class="a-write w2 lns" d="M110 114h60" stroke-width="7" stroke-linecap="round"/>
<path class="a-write w3 lns" d="M110 132h70" stroke-width="7" stroke-linecap="round"/></g>
<g class="a-badge"><circle cx="200" cy="44" r="19" fill="#22a06b"/><path d="M191 44l6 6 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`),

  // طريق من نقطة البداية لحد الدبوس والمندوب ماشي عليه (تابع طلبك)
  route: svg(`
<path class="lns" d="M34 160C94 160 60 70 124 84S176 160 204 52" fill="none" stroke-width="10" stroke-linecap="round"/>
<path d="M34 160C94 160 60 70 124 84S176 160 204 52" fill="none" stroke="#f5b326" stroke-width="3" stroke-dasharray="8 10" stroke-linecap="round"/>
<circle class="ik" cx="34" cy="160" r="9"/><circle cx="34" cy="160" r="4" fill="#f5b326"/>
${pin(204, 50, 1)}
<circle r="10" fill="#ef7b2d" stroke="#fff" stroke-width="4"><animateMotion dur="4.5s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;.8;1" calcMode="linear" path="M34 160C94 160 60 70 124 84S176 160 204 52"/></circle>`),

  // شنطة توصيل وخوذة بيتنططوا بالتبادل (المتجر)
  store: svg(`
<ellipse class="ln a-shadow s1" cx="72" cy="178" rx="44" ry="5"/><ellipse class="ln a-shadow s2" cx="172" cy="178" rx="40" ry="5"/>
<g class="a-jump j1"><path class="iks" d="M52 80V66a20 20 0 0 1 40 0v14" fill="none" stroke-width="7"/>
<rect x="28" y="78" width="88" height="88" rx="10" fill="#ef7b2d"/><rect x="28" y="78" width="88" height="22" rx="10" fill="#f5b326"/>
<text x="72" y="146" font-size="30" font-weight="900" fill="#fff" text-anchor="middle" font-family="Plus Jakarta Sans,sans-serif">RB</text></g>
<g class="a-jump j2"><path class="ik" d="M130 160a42 44 0 0 1 84 0v10h-84z"/><path d="M170 120h44v24h-34a10 12 0 0 1-10-12z" fill="#f5b326"/>
<path d="M138 150h56" stroke="#ef7b2d" stroke-width="6" stroke-linecap="round"/></g>`)
};

// رسمة في قسم: side = start (جنب بداية السطر) أو end
export const art = (name, side = 'start') => `<div class="sec-art ${side}" aria-hidden="true">${ART[name]}</div>`;
