import json, os, re, subprocess, sys, tempfile, time, shutil, io
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import openpyxl
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).parent.parent
SHOTS = Path(sys.argv[1]); SHOTS.mkdir(parents=True, exist_ok=True)
BIN = '/usr/lib/postgresql/16/bin/'
d = Path(tempfile.mkdtemp()); os.chmod(d, 0o777)
as_pg = (lambda c: ['su', 'postgres', '-c', c]) if os.geteuid() == 0 else (lambda c: ['sh', '-c', c])
subprocess.run(as_pg(f'{BIN}initdb -D {d}/data -U postgres -A trust -E UTF8 >/dev/null && {BIN}pg_ctl -D {d}/data -o "-k {d} -p 5432 -c listen_addresses=" -l {d}/log -w start >/dev/null'), check=True, cwd=d)
def psql(db, *a): return subprocess.run(['psql', '-h', str(d), '-U', 'postgres', '-d', db, '-qtA', '-v', 'ON_ERROR_STOP=1', *a], check=True, capture_output=True, text=True).stdout.strip()
results = []
def check(name, ok): results.append((name, bool(ok))); print(('PASS ' if ok else 'FAIL ') + name, flush=True)
srv = None
try:
    psql('postgres', '-c', 'create database rb')
    psql('rb', '-f', str(ROOT/'tests/supabase_stub.sql'))
    psql('rb', '-f', str(ROOT/'supabase/schema.sql'))
    psql('rb', '-c', "insert into auth.users values ('00000000-0000-0000-0000-000000000001','admin@test.local'),('00000000-0000-0000-0000-000000000002','user@test.local'); insert into public.admins values ('00000000-0000-0000-0000-000000000001')")
    PORT = 8765; U = f'http://localhost:{PORT}'
    srv = subprocess.Popen([sys.executable, str(ROOT/'tests/mock_server.py'), str(d), str(PORT)]); time.sleep(1)

    def http(method, path, body=None, token=None, ctype='application/json'):
        data = body if isinstance(body, bytes) else json.dumps(body).encode() if body is not None else None
        h = {'Content-Type': ctype}
        if token: h['Authorization'] = 'Bearer ' + token
        try:
            r = urlopen(Request(U+path, data=data, headers=h, method=method)); return r.status, r.read()
        except HTTPError as e: return e.code, e.read()

    (d/'f').mkdir()
    png = d/'f/photo.png'; Image.new('RGB', (200, 200), '#1b2d47').save(png)
    jpg = d/'f/id.jpg'; Image.new('RGB', (300, 200), '#e8a422').save(jpg)
    pdf = d/'f/doc.pdf'; Image.new('RGB', (200, 280), 'white').save(pdf)
    fake = d/'f/fake.pdf'; fake.write_text('not a pdf')
    big = d/'f/big.pdf'; big.write_bytes(b'%PDF' + b'0'*(5*1024*1024+1))

    with sync_playwright() as p:
        br = p.chromium.launch()
        errors = []
        def newpage(w, h):
            c = br.new_context(viewport={'width': w, 'height': h}, accept_downloads=True)
            c.route(re.compile(r'https://fonts\..*'), lambda r: r.abort())
            pg = c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if 'Content Security Policy' in m.text and 'fonts.' not in m.text else None); return pg

        # الروابط والتجاوب
        for label, (w, h) in {'mobile': (390, 844), 'tablet': (820, 1180), 'desktop': (1366, 850)}.items():
            pg = newpage(w, h); overflow = []; broken = []
            for name in ['index', 'jobs', 'register', 'track', 'complaints', 'about', 'contact', 'privacy', 'admin', '404']:
                pg.goto(f'{U}/{name}.html'); pg.wait_for_load_state('networkidle')
                if pg.evaluate('document.documentElement.scrollWidth > innerWidth'): overflow.append(name)
                for href in pg.eval_on_selector_all('a[href], img[src], script[src], link[href]', 'e=>e.map(x=>x.getAttribute("href")||x.getAttribute("src"))'):
                    if href and not href.startswith(('http', 'mailto', 'tel', '#', 'blob')) and http('GET', '/' + href.lstrip('/'))[0] != 200: broken.append((name, href))
                if label != 'tablet' and name in ('index', 'register'): pg.screenshot(path=SHOTS/f'{name}-{label}.png', full_page=True)
            check(f'{label}: لا تمرير أفقي {overflow}', not overflow)
            check(f'{label}: لا روابط أو ملفات معطلة {broken}', not broken)
        pg = newpage(390, 844); pg.goto(U + '/index.html'); pg.click('.menu'); pg.click('nav >> text=الوظائف'); check('قائمة الجوال تعمل', pg.url.endswith('jobs.html'))
        pg.click('main >> text=قدّم الآن >> nth=0'); check('زر التقديم يفتح التسجيل', pg.url.endswith('register.html'))

        # التسجيل
        def fill(pg, name, phone, city, car=True):
            pg.goto(U + '/register.html'); pg.wait_for_load_state('networkidle')
            pg.fill('#full_name', name); pg.fill('#phone', phone); pg.fill('#whatsapp', phone)
            pg.select_option('#nationality', 'مصري' if car else 'سعودي'); pg.select_option('#city', city); pg.fill('#birth_date', '1995-04-10')
            for f, v in {'has_car': car, 'has_license': car, 'has_iqama': True, 'has_experience': True, 'worked_apps': False}.items():
                if f == 'has_iqama' and not car: continue
                pg.check(f'[name={f}][value={"yes" if v else "no"}]')
            if car:
                pg.fill('#car_type', 'تويوتا يارس'); pg.fill('#car_year', '٢٠٢٠')
                pg.set_input_files('#doc_license', pdf); pg.set_input_files('#doc_registration', pdf)
            pg.set_input_files('#doc_id', jpg); pg.set_input_files('#doc_photo', png); pg.check('[name=consent]')
        def send(pg):
            pg.click('#reg [type=submit]'); pg.wait_for_selector('#success:visible, #alert:visible')
        count = lambda: int(psql('rb', '-c', 'select count(*) from public.applications'))
        pg = newpage(390, 844); pg.goto(U + '/register.html'); send(pg)
        check('النموذج الفارغ يُرفض مع إظهار الأخطاء', count() == 0 and pg.locator('.invalid').count() >= 8)
        fill(pg, 'محمد أحمد العلي', '0501234567', 'الرياض'); pg.set_input_files('#doc_id', fake); send(pg)
        check('ملف مزيف الصيغة يُرفض', count() == 0 and 'الصيغة غير مقبولة' in pg.inner_text('#reg'))
        pg.set_input_files('#doc_id', big); send(pg); check('ملف أكبر من 5MB يُرفض', count() == 0 and 'أكبر من 5' in pg.inner_text('#reg'))
        pg.set_input_files('#doc_id', jpg); send(pg)
        check('إرسال ناجح يُظهر رسالة النجاح', 'تم استلام طلبك بنجاح' in pg.inner_text('main') and pg.is_visible('#success'))
        check('البيانات محفوظة في قاعدة البيانات مع 4 مستندات', count() == 1 and psql('rb', '-c', 'select phone, car_year, (select count(*) from storage.objects) from public.applications') == '+966501234567|2020|4')
        pg.screenshot(path=SHOTS/'success-mobile.png')
        fill(pg, 'محمد أحمد العلي', '+966501234567', 'الرياض'); send(pg)
        check('الطلب المكرر بنفس الرقم يُرفض', count() == 1 and 'يوجد طلب سابق' in pg.inner_text('#alert'))
        fill(pg, 'سعد خالد الحربي', '0559876543', 'جدة', car=False); send(pg)
        check('تسجيل سعودي بدون سيارة', count() == 2 and pg.is_visible('#success'))
        fill(pg, '=HYPERLINK("x") <img src=x onerror=alert(1)>', '0533333333', 'الدمام', car=False); send(pg)
        check('إدخال خبيث يُخزن كنص', count() == 3)

        # الصلاحيات من خارج الواجهة
        for who, tok in [('الزائر', None), ('مستخدم مسجل غير إداري', 'tok:00000000-0000-0000-0000-000000000002')]:
            for table in ['applications', 'application_notes', 'upload_tickets', 'admins']:
                code, body = http('GET', f'/rest/v1/{table}?select=*', token=tok)
                check(f'{who} لا يقرأ {table}', code >= 400 or json.loads(body) == [])
            path = psql('rb', '-c', 'select doc_id from public.applications limit 1')
            check(f'{who} لا يحمّل المستندات', http('GET', f'/storage/v1/object/authenticated/documents/{path}', token=tok)[0] >= 400)
            code, body = http('PATCH', '/rest/v1/applications?full_name=eq.x', {'status': 'approved'}, tok)
            check(f'{who} لا يعدّل الطلبات', code >= 400 or json.loads(body) == [])
            http('PATCH', '/rest/v1/site_settings?id=eq.1', {'data': {}}, tok)
            check(f'{who} لا يعدّل الإعدادات', 'cities' in psql('rb', '-c', 'select data from public.site_settings'))
        check('الإدراج المباشر في الجدول ممنوع', http('POST', '/rest/v1/applications', {'full_name': 'x'})[0] >= 400)
        check('الرفع بدون تذكرة ممنوع', http('POST', '/storage/v1/object/documents/11111111-1111-1111-1111-111111111111/id.png', png.read_bytes(), ctype='image/png')[0] >= 400)
        t = json.loads(http('POST', '/rest/v1/rpc/create_upload_ticket', {'p_phone': '+966511111111'})[1])
        code, body = http('POST', '/rest/v1/rpc/submit_application', {'p_ticket': t, 'p': {'consent': True, 'phone': '+966511111111', 'birth_date': '2020-01-01'}})
        check('الخادم يرفض البيانات غير الصحيحة', code >= 400 and b'INVALID' in body)
        codes = [http('POST', '/rest/v1/rpc/create_upload_ticket', {'p_phone': '+966522222222'}) for _ in range(25)]
        check('حد المحاولات يعمل ضد الإغراق', any(b'RATE_LIMIT' in b for _, b in codes))

        # الإدارة
        a = newpage(1366, 850); a.goto(U + '/admin.html')
        def login(mail, pw):
            a.fill('[name=email]', mail); a.fill('[name=password]', pw); a.click('#login-form button'); a.wait_for_load_state('networkidle'); a.wait_for_timeout(600)
        login('admin@test.local', 'wrong'); check('كلمة مرور خاطئة تُرفض', a.is_visible('#login') and 'غير صحيحة' in a.inner_text('#login-error'))
        login('user@test.local', 'UserPass!1'); check('حساب غير إداري لا يدخل اللوحة', not a.is_visible('#app') and 'صلاحية' in a.inner_text('#login-error'))
        login('admin@test.local', 'AdminPass!1'); a.wait_for_selector('#rows tr')
        rows = lambda: a.locator('#rows tr').count()
        check('اللوحة تعرض الطلبات والإحصاءات', rows() == 3 and a.inner_text('.stat >> nth=0').startswith('3'))
        check('لا تنفيذ لشيفرة مدخلة (XSS)', a.locator('#rows img').count() == 0)
        a.fill('#f-q', 'محمد'); check('البحث بالاسم', rows() == 1)
        a.fill('#f-q', '0559876543'); check('البحث بالجوال', rows() == 1)
        a.fill('#f-q', ''); a.select_option('#f-city', 'جدة'); check('الفلترة بالمدينة', rows() == 1); a.select_option('#f-city', '')
        a.fill('#f-q', 'محمد'); a.click('#rows [data-id]'); a.wait_for_selector('#notes li')
        for status, label in [('approved', 'قبول'), ('rejected', 'رفض')]:
            a.click(f'[data-set={status}]'); a.wait_for_timeout(500)
            check(f'{label} الطلب يُحفظ', psql('rb', '-c', "select status from public.applications where phone='+966501234567'") == status)
        for status in ['reviewing', 'needs_info']:
            a.select_option('#d-status', status); a.wait_for_timeout(500)
            check(f'تعديل الحالة إلى {status}', psql('rb', '-c', "select status from public.applications where phone='+966501234567'") == status)
        a.fill('#note-form textarea', 'تم الاتصال بالمتقدم'); a.click('#note-form button'); a.wait_for_selector('#notes p'); check('إضافة ملاحظة', 'تم الاتصال' in a.inner_text('#notes'))
        a.click('[data-view=doc_id]'); a.wait_for_selector('#preview img'); check('عرض المستند', a.evaluate("document.querySelector('#preview img').naturalWidth") == 300)
        with a.expect_download() as dl: a.click('[data-dl=doc_id]')
        check('تحميل المستند مطابق للأصل', Path(dl.value.path()).read_bytes() == jpg.read_bytes())
        a.screenshot(path=SHOTS/'admin-detail.png'); a.click('#close'); a.fill('#f-q', '')
        a.select_option('#f-status', 'needs_info'); check('الفلترة بالحالة', rows() == 1); a.select_option('#f-status', '')
        with a.expect_download() as dl: a.click('#export')
        ws = openpyxl.load_workbook(io.BytesIO(Path(dl.value.path()).read_bytes())).active
        vals = [c for r in ws.iter_rows(values_only=True) for c in r]
        check('تصدير Excel يُفتح ويحتوي البيانات والملاحظات', ws.max_row == 4 and 'محمد أحمد العلي' in vals and 'تم الاتصال بالمتقدم' in vals)
        check('لا معادلات في ملف Excel', all(c.data_type != 'f' for r in ws.iter_rows() for c in r))
        a.screenshot(path=SHOTS/'admin-desktop.png', full_page=True)
        a.set_viewport_size({'width': 390, 'height': 844}); check('اللوحة على الجوال دون تمرير أفقي', not a.evaluate('document.documentElement.scrollWidth > innerWidth')); a.screenshot(path=SHOTS/'admin-mobile.png', full_page=True); a.set_viewport_size({'width': 1366, 'height': 850})
        a.click('[data-tab=settings]'); a.fill('#settings [name=phone]', '920000000'); a.fill('[name=url_instagram]', 'https://instagram.com/example'); a.check('[name=vis_instagram]')
        a.fill('[name=url_tiktok]', 'https://tiktok.com/@example'); a.click('#settings button.btn'); a.wait_for_timeout(700)
        pg.goto(U + '/index.html'); pg.wait_for_selector('footer .chip')
        check('الروابط تظهر بالموقع والمخفية لا تظهر', pg.locator('footer .chip').all_inner_texts() == ['Instagram'] and '920000000' in pg.inner_text('footer'))
        a.click('[data-tab=apps]'); a.fill('#f-q', 'سعد'); a.click('#rows [data-id]'); a.on('dialog', lambda x: x.accept()); a.click('#del'); a.wait_for_timeout(1500)
        check('حذف الطلب ومستنداته', count() == 2)
        a.click('#logout'); check('تسجيل الخروج يمسح البيانات', a.is_visible('#login') and a.locator('#rows tr').count() == 0)
        check(f'لا أخطاء JavaScript {errors}', not errors)
        br.close()
finally:
    if srv: srv.terminate()
    subprocess.run(as_pg(f'{BIN}pg_ctl -D {d}/data -m immediate stop >/dev/null'), cwd=d); shutil.rmtree(d, ignore_errors=True)
print(f'\n{sum(o for _, o in results)}/{len(results)} passed')
sys.exit(0 if all(o for _, o in results) else 1)
