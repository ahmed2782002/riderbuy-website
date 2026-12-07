from pathlib import Path
S = Path(__file__).parent / 'site'
def page(name, key, title, body, extra=''):
    desc = 'انضم إلى فريق مناديب التوصيل مع رايدر باي في المملكة العربية السعودية.'
    (S/name).write_text(f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | رايدر باي Rider Buy</title>
<meta name="description" content="{desc}">
<link rel="icon" href="/assets/icon.png">
<link rel="stylesheet" href="/css/style.css">
</head>
<body data-page="{key}">
<header id="header"></header>
<main>
{body}
</main>
<footer id="footer"></footer>
<script src="/js/config.js"></script>
<script src="/js/api.js"></script>
<script src="/js/common.js"></script>
{extra}
</body>
</html>
''' if name == '404.html' else f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | رايدر باي Rider Buy</title>
<meta name="description" content="{desc}">
<link rel="icon" href="assets/icon.png">
<link rel="stylesheet" href="css/style.css">
</head>
<body data-page="{key}">
<header id="header"></header>
<main>
{body}
</main>
<footer id="footer"></footer>
<script src="js/config.js"></script>
<script src="js/api.js"></script>
<script src="js/common.js"></script>
{extra}
</body>
</html>
''', encoding='utf-8')

def head(t, s): return f'<div class="page-head"><div class="wrap"><h1>{t}</h1><p>{s}</p></div></div>'
cta = '<section class="cta"><div class="wrap"><h2>جاهز للانطلاق؟</h2><a class="btn" href="register.html">سجل الآن</a></div></section>'
def cards(items, cls='grid'): return f'<ul class="{cls}">' + ''.join(f'<li class="card"><h3>{a}</h3><p>{b}</p></li>' for a,b in items) + '</ul>'
features = [('تسجيل إلكتروني كامل','قدّم طلبك وارفع مستنداتك من جوالك دون زيارة أي مكتب.'),
 ('فرص في عدة مدن','اختر المدينة التي ترغب بالعمل فيها عند التسجيل.'),
 ('مراجعة منظمة لطلبك','يراجع فريقنا بياناتك ويتواصل معك بعد المراجعة.'),
 ('بياناتك محمية','مستنداتك محفوظة في تخزين خاص لا يطّلع عليه إلا المخولون من الإدارة.')]
steps = [('عبّئ النموذج','أدخل بياناتك الشخصية وبيانات العمل.'),('ارفع المستندات','الهوية أو الإقامة، والرخصة، والاستمارة، وصورتك الشخصية.'),
 ('مراجعة الطلب','نراجع بياناتك، وقد نطلب منك استكمالها.'),('التواصل معك','نتواصل معك بعد المراجعة بنتيجة طلبك.')]
faq = [('من يمكنه التسجيل؟','من بلغ 18 سنة فأكثر، من السعوديين أو المقيمين. تتم مراجعة أهلية كل طلب على حدة.'),
 ('هل يشترط امتلاك سيارة؟','يمكنك إرسال الطلب سواء كنت تمتلك سيارة أم لا، ويتوقف القبول على الفرص المتاحة.'),
 ('ما المستندات المطلوبة؟','صورة الهوية أو الإقامة وصورة شخصية، إضافة إلى رخصة القيادة إن كانت لديك، واستمارة السيارة إن كنت تمتلك سيارة.'),
 ('ما الصيغ والأحجام المقبولة؟','PDF أو JPG أو PNG، بحد أقصى 5 ميجابايت للملف الواحد.'),
 ('متى يتم الرد على طلبي؟','نتواصل معك بعد مراجعة بياناتك.'),
 ('هل يمكنني إرسال أكثر من طلب؟','لا يُقبل طلب جديد بنفس رقم الجوال ما دام طلبك السابق جديدًا أو قيد المراجعة أو معتمدًا.')]
faq_html = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q,a in faq)
cities = '<ul class="cities" data-cities></ul>'

page('index.html','index','الرئيسية', f'''
<div class="hero"><div class="wrap">
<div><h1>ابدأ رحلتك مع رايدر باي</h1><p>انضم إلى فريق مناديب التوصيل، وابدأ فرصتك في العمل بمجال توصيل الطلبات</p>
<div class="actions"><a class="btn" href="register.html">سجل الآن</a><a class="btn ghost" href="jobs.html">استعرض الوظائف</a></div></div>
<img src="assets/hero.svg" alt="مندوب توصيل بزي العمل يحمل حقيبة توصيل وطردًا" width="520" height="460">
</div></div>
<section><div class="wrap"><h2>مميزات العمل والتسجيل</h2>{cards(features)}</div></section>
<section class="alt"><div class="wrap"><h2>خطوات التسجيل</h2>{cards(steps,'grid steps')}</div></section>
<section><div class="wrap"><h2>المدن المتاحة للتوظيف</h2>{cities}</div></section>
<section class="alt"><div class="wrap narrow"><h2>الأسئلة الشائعة</h2>{faq_html}</div></section>
<section><div class="wrap"><h2>تابعنا</h2><div class="social"></div><p data-when-empty>ستتوفر حسابات التواصل قريبًا.</p></div></section>
{cta}''')

page('jobs.html','jobs','الوظائف', head('الوظائف','فرص العمل المتاحة في مجال توصيل الطلبات') + f'''
<section><div class="wrap">{'<ul class="grid">' + ''.join(f'<li class="card"><h3>{t}</h3><p>{d}</p><p><b>المتطلبات:</b> {r}</p><a class="btn small" href="register.html">قدّم الآن</a></li>' for t,d,r in [
 ('مندوب توصيل بسيارته الخاصة','توصيل الطلبات داخل مدينتك باستخدام سيارتك.','العمر 18+، رخصة قيادة سارية، استمارة سيارة، هوية أو إقامة سارية.'),
 ('مندوب توصيل بدون سيارة','سجّل اهتمامك، ونتواصل معك عند توفر فرصة مناسبة.','العمر 18+، هوية أو إقامة سارية، صورة شخصية.')]) + '</ul>'}</div></section>
<section class="alt"><div class="wrap"><h2>المدن المتاحة</h2>{cities}</div></section>{cta}''')

def text(name,label,type_='text',extra='',cond=''):
    c = f' data-if="{cond}"' if cond else ''
    return f'<div class="field"{c}><label for="{name}">{label}</label><input id="{name}" name="{name}" type="{type_}" {extra}></div>'
def yesno(name,label,cond=''):
    c = f' data-if="{cond}"' if cond else ''
    return f'<div class="field"{c}><span class="label" id="l-{name}">{label}</span><div class="choices" role="radiogroup" aria-labelledby="l-{name}"><label><input type="radio" name="{name}" value="yes"> نعم</label><label><input type="radio" name="{name}" value="no"> لا</label></div></div>'
def file(name,label,cond=''):
    c = f' data-if="{cond}"' if cond else ''
    return f'<div class="field"{c}><label for="{name}">{label}</label><input id="{name}" name="{name}" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"><span class="file-name"></span></div>'
nats = ['سعودي','مصري','يمني','سوداني','سوري','أردني','فلسطيني','لبناني','مغربي','تونسي','جزائري','عراقي','باكستاني','هندي','بنغلاديشي','نيبالي','سريلانكي','فلبيني','إندونيسي','إثيوبي','كيني','أوغندي','أخرى']
nat = '<div class="field"><label for="nationality">الجنسية</label><select id="nationality" name="nationality"><option value="">اختر الجنسية</option>' + ''.join(f'<option>{n}</option>' for n in nats) + '</select></div>'

page('register.html','register','التسجيل كمندوب', head('التسجيل كمندوب','جميع الحقول الظاهرة مطلوبة') + f'''
<section><div class="wrap narrow">
<div id="alert" class="alert" role="alert" hidden></div>
<div id="success" class="success" role="status" tabindex="-1" hidden><h2>تم استلام طلبك بنجاح، وسيتم التواصل معك بعد مراجعة بياناتك</h2><a class="btn" href="index.html">العودة للرئيسية</a></div>
<form id="reg" novalidate>
<fieldset><legend>البيانات الشخصية</legend><div class="fields">
{text('full_name','الاسم بالكامل',extra='autocomplete="name" maxlength="100"')}
{text('phone','رقم الجوال','tel','dir="ltr" placeholder="05XXXXXXXX" autocomplete="tel"')}
{text('whatsapp','رقم واتساب','tel','dir="ltr" placeholder="05XXXXXXXX"')}
{nat}
<div class="field"><label for="city">المدينة</label><select id="city" name="city"></select></div>
{text('birth_date','تاريخ الميلاد','date')}
</div></fieldset>
<fieldset><legend>بيانات العمل</legend><div class="fields">
{yesno('has_car','هل تمتلك سيارة؟')}
{yesno('has_license','هل تمتلك رخصة قيادة؟')}
{text('car_type','نوع السيارة',extra='maxlength="60" placeholder="مثال: تويوتا يارس"',cond='car')}
{text('car_year','سنة الصنع',extra='inputmode="numeric" maxlength="4" placeholder="2020"',cond='car')}
{yesno('has_iqama','هل تمتلك إقامة سارية؟',cond='foreign')}
{yesno('has_experience','هل لديك خبرة سابقة في التوصيل؟')}
{yesno('worked_apps','هل سبق لك العمل في تطبيقات التوصيل؟')}
</div></fieldset>
<fieldset><legend>المستندات</legend><p class="hint">PDF أو JPG أو PNG — بحد أقصى 5 ميجابايت لكل ملف</p><div class="fields">
{file('doc_id','صورة الهوية أو الإقامة')}
{file('doc_license','رخصة القيادة',cond='license')}
{file('doc_registration','استمارة السيارة',cond='car')}
{file('doc_photo','صورة شخصية')}
</div></fieldset>
<div class="hp" aria-hidden="true"><label>اتركه فارغًا<input name="website" tabindex="-1" autocomplete="off"></label></div>
<div class="field" style="margin-bottom:18px"><label class="check"><input type="checkbox" name="consent"><span>أوافق على <a href="privacy.html" target="_blank">سياسة الخصوصية وشروط التسجيل</a></span></label></div>
<button class="btn" type="submit">إرسال الطلب</button>
</form></div></section>''', '<script src="js/register.js"></script>')

page('about.html','about','عن رايدر باي', head('عن رايدر باي','منصة لاستقبال وتسجيل مناديب التوصيل') + f'''
<section><div class="wrap narrow"><p>رايدر باي (Rider Buy) منصة متخصصة في استقبال وتوظيف وتسجيل مناديب توصيل الطلبات داخل المملكة العربية السعودية.</p>
<p>نهدف إلى جعل التقديم على العمل في مجال التوصيل واضحًا ومنظمًا: نموذج واحد، ومستندات تُرفع إلكترونيًا، ومراجعة يتولاها فريق الإدارة.</p></div></section>{cta}''')

page('contact.html','contact','تواصل معنا', head('تواصل معنا','يسعدنا تواصلك') + '''
<section><div class="wrap narrow"><p data-when-empty>ستتوفر بيانات التواصل قريبًا.</p><div class="contact-list"></div><h2>وسائل التواصل الاجتماعي</h2><div class="social"></div></div></section>''')

page('privacy.html','privacy','سياسة الخصوصية وشروط التسجيل', head('سياسة الخصوصية وشروط التسجيل','يرجى قراءتها قبل إرسال الطلب') + '''
<section><div class="wrap narrow">
<h2>البيانات التي نجمعها</h2><p>الاسم، أرقام التواصل، الجنسية، المدينة، تاريخ الميلاد، بيانات السيارة والخبرة، وصور المستندات التي ترفعها.</p>
<h2>الغرض من جمعها</h2><p>مراجعة طلب التسجيل كمندوب توصيل والتواصل معك بشأنه. لا نبيع بياناتك.</p>
<h2>من يطّلع عليها</h2><p>المخولون من إدارة رايدر باي، ومزود خدمة الاستضافة وقاعدة البيانات بالقدر اللازم لتشغيل الخدمة.</p>
<h2>الاحتفاظ والحذف</h2><p>نحتفظ بالبيانات للمدة اللازمة لمعالجة الطلب وما تفرضه الأنظمة. يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها عبر وسائل التواصل في هذا الموقع.</p>
<h2>شروط التسجيل</h2><ul><li>أن تكون البيانات والمستندات صحيحة وتخصك.</li><li>ألا يقل عمرك عن 18 سنة.</li><li>إرسال الطلب لا يعني القبول أو ضمان الحصول على عمل.</li></ul>
</div></section>''')

page('404.html','404','الصفحة غير موجودة', head('الصفحة غير موجودة','تأكد من الرابط') + '<section><div class="wrap"><a class="btn" href="/index.html">العودة للرئيسية</a></div></section>')
# 404 يُعرض على أي مسار، لذا تحتاج سكربتاته مسارات مطلقة
p = S/'404.html'; p.write_text(p.read_text(encoding='utf-8').replace('<header id="header"></header>','<base href="/">\n<header id="header"></header>').replace('<base href="/">\n','').replace('<meta charset="utf-8">','<meta charset="utf-8">\n<base href="/">'), encoding='utf-8')

(S/'admin.html').write_text('''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>لوحة الإدارة | Rider Buy</title>
<link rel="icon" href="assets/icon.png">
<link rel="stylesheet" href="css/style.css">
</head>
<body class="admin-body">
<main id="login" class="login">
<img src="assets/logo.png" alt="Rider Buy"><h2>دخول الإدارة</h2>
<form id="login-form"><label>البريد الإلكتروني<input name="email" type="email" required autocomplete="username" dir="ltr"></label>
<label>كلمة المرور<input name="password" type="password" required autocomplete="current-password" dir="ltr"></label>
<button class="btn">دخول</button></form>
<p class="err" id="login-error" role="alert"></p>
</main>
<div id="app" hidden>
<div class="topbar"><div class="wrap bar"><span class="brand"><img src="assets/logo.png" alt="Rider Buy"></span>
<div class="tabs" role="tablist"><button data-tab="apps" role="tab" aria-selected="true">الطلبات</button> <button data-tab="settings" role="tab" aria-selected="false">إعدادات الموقع</button></div>
<button class="btn small ghost" id="logout" style="margin-inline-start:auto">خروج</button></div></div>
<div class="wrap" id="tab-apps">
<div class="stats" id="stats"></div>
<div class="filters">
<input id="f-q" type="search" placeholder="ابحث بالاسم أو رقم الجوال" aria-label="بحث">
<select id="f-city" aria-label="المدينة"><option value="">كل المدن</option></select>
<select id="f-status" aria-label="الحالة"><option value="">كل الحالات</option><option value="new">جديد</option><option value="reviewing">قيد المراجعة</option><option value="approved">معتمد</option><option value="rejected">غير معتمد</option><option value="needs_info">يحتاج إلى استكمال البيانات</option></select>
<button class="btn small" id="export">تصدير Excel</button><button class="btn small ghost" id="refresh">تحديث</button>
</div>
<table><thead><tr><th>#</th><th>الاسم</th><th>الجوال</th><th>المدينة</th><th>التاريخ</th><th>الحالة</th><th></th></tr></thead><tbody id="rows"></tbody></table>
<p id="empty" hidden>لا توجد طلبات مطابقة.</p>
<div class="row"><button class="btn small ghost" id="prev">السابق</button><span id="count"></span><button class="btn small ghost" id="next">التالي</button></div>
</div>
<div class="wrap narrow" id="tab-settings" hidden>
<form id="settings" class="panel">
<h2>بيانات التواصل</h2>
<label>رقم خدمة العملاء<input name="phone" dir="ltr"></label>
<label>البريد الإلكتروني<input name="email" type="email" dir="ltr"></label>
<label>موقع الشركة<input name="address"></label>
<h2>وسائل التواصل الاجتماعي</h2><div id="social-fields"></div>
<h2>المدن المتاحة</h2><label>مدينة في كل سطر<textarea name="cities" rows="8"></textarea></label>
<button class="btn">حفظ الإعدادات</button>
</form></div>
</div>
<dialog id="dlg"><button class="btn small ghost" id="close">إغلاق</button><div id="detail"></div></dialog>
<div id="toast" role="status" hidden></div>
<script src="js/config.js"></script>
<script src="js/api.js"></script>
<script src="js/xlsx.js"></script>
<script src="js/admin.js"></script>
</body>
</html>
''', encoding='utf-8')
