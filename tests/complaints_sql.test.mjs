// اختبارات صلاحيات قسم الشكاوي على Postgres حقيقي (PGlite) بكل ملفات supabase/ بالترتيب.
// التشغيل: cd tests && npm install && npm run test:complaints
import { PGlite } from '@electric-sql/pglite';
import { fileURLToPath } from 'node:url';
import { readFileSync as r } from 'node:fs';
const R = fileURLToPath(new URL('../', import.meta.url));
const db = new PGlite();
const run = async f => { try { await db.exec(r(R + f, 'utf8')); } catch (e) { console.log('LOAD FAIL', f, e.message); process.exit(1); } };
await run('tests/supabase_stub.sql');
for (const f of ['schema.sql', '002_doc_backs_and_jobs.sql', '003_faqs_and_texts.sql', '004_tracking.sql', '005_input_hardening.sql', '006_track_code_only.sql', '007_complaints.sql', '008_complaint_assignee.sql', '009_complaint_ratings.sql', '010_hr_urgent_store.sql']) await run('supabase/' + f);
const U = { admin: '00000000-0000-0000-0000-000000000001', keeta: '00000000-0000-0000-0000-00000000000a', hs1: '00000000-0000-0000-0000-00000000000b', hs2: '00000000-0000-0000-0000-00000000000c', nobody: '00000000-0000-0000-0000-00000000000d', owner: '00000000-0000-0000-0000-00000000000e' };
await db.exec(`insert into auth.users values ${Object.entries(U).map(([k, v]) => `('${v}','${k === 'owner' ? 'MrMody572002' : k}@gmail.com')`).join(',')};
  insert into public.admins values ('${U.admin}'), ('${U.owner}');
  insert into public.department_staff (user_id, department, display_name) values ('${U.keeta}','keeta',null),('${U.hs1}','hungerstation','HS One'),('${U.hs2}','hungerstation','HS Two');`);
let ip = 1;
async function as(who, q, params = []) {
  const role = who === 'anon' ? 'anon' : 'authenticated', sub = U[who] || '';
  await db.exec(`reset role; select set_config('request.jwt.sub','${sub}',false); select set_config('request.headers','{"x-forwarded-for":"10.0.0.${ip}"}',false); set role ${role};`);
  try { return (await db.query(q, params)).rows; } finally { await db.exec('reset role'); }
}
const res = []; const check = (n, ok) => { res.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + n); };
const err = async (who, q, p) => { try { await as(who, q, p); return ''; } catch (e) { return e.message; } };
const submit = (p) => as('anon', 'select public.submit_complaint($1::jsonb) as r', [JSON.stringify(p)]);
const ok = { full_name: 'محمد أحمد', phone: '+966501234567', department: 'keeta', kind: 'complaint', message: 'الطلب اتأخر جدًا\nومحدش رد' };

const a = (await submit(ok))[0].r; check('إرسال شكوى صحيحة', a.ref && /^[0-9A-F]{8}$/.test(a.code));
const people = (await as('anon', 'select public.department_people() as r'))[0].r;
check('قائمة مسؤولي هنقرستيشن للعميل (الاسم فقط)', people.length === 2 && people.every(x => x.department === 'hungerstation' && x.name && !('user_id' in x)));
const [p1, p2] = people;
ip++; check('شكوى هنقرستيشن بدون اختيار المسؤول تُرفض', (await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: 'hungerstation' })])).includes('INVALID:assigned_to'));
ip++; check('مسؤول من قسم آخر يُرفض', (await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: 'hungerstation', assigned_to: 1 })])).includes('INVALID:assigned_to'));
ip++; check('قيمة غريبة للمسؤول تُرفض', (await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: 'hungerstation', assigned_to: '1; drop' })])).includes('INVALID:assigned_to'));
ip = 2;
await submit({ ...ok, department: 'hungerstation', phone: '0559876543', kind: 'question', assigned_to: p1.id });
await submit({ ...ok, department: 'hungerstation', phone: '0559876544', kind: 'complaint', assigned_to: String(p2.id) });
await submit({ ...ok, department: 'accounts' });
for (const [n, p, e] of [['جوال فيه حروف', { phone: '05a1234567' }, 'INVALID:phone'], ['جوال فيه رموز', { phone: '+966-501234567' }, 'INVALID:phone'],
  ['قسم غير موجود', { department: 'x' }, 'INVALID:department'], ['نوع غلط', { kind: 'spam' }, 'INVALID:kind'],
  ['رسالة فيها كود', { message: '<script>alert(1)</script> hello' }, 'INVALID:message'], ['رسالة قصيرة', { message: 'hi' }, 'INVALID:message'],
  ['اسم فيه رموز', { full_name: 'x=1; drop' }, 'INVALID:full_name']]) {
  ip++; check('يرفض ' + n, (await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, ...p })])).includes(e));
}
ip = 50; let rl = ''; for (let i = 0; i < 11; i++) rl = await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify(ok)]);
check('حد المحاولات', rl.includes('RATE_LIMIT')); ip = 2;
await db.exec("delete from public.complaints where ref_no > 4 and department <> 'hungerstation'");

check('الزائر لا يقرأ الشكاوى', (await err('anon', 'select * from public.complaints')).length > 0 || (await as('anon', 'select * from public.complaints')).length === 0);
check('مستخدم بدون قسم لا يرى شيئًا', (await as('nobody', 'select * from public.complaints')).length === 0);
const k = await as('keeta', 'select department from public.complaints');
check('مسؤول كيتا يرى شكاوى كيتا فقط', k.length === 1 && k[0].department === 'keeta');
const h1 = await as('hs1', 'select assigned_to from public.complaints'), h2 = await as('hs2', 'select assigned_to from public.complaints');
check('كل مسؤول هنقرستيشن يرى الشكوى الموجّهة له فقط', h1.length === 1 && h1[0].assigned_to == p1.id && h2.length === 1 && h2[0].assigned_to == p2.id);
check('مسؤول هنقرستيشن لا يعدّل شكوى زميله', (await as('hs1', `update public.complaints set status='resolved' where assigned_to=${p2.id} returning id`)).length === 0);
check('مسؤول هنقرستيشن لا يحوّل الشكوى لنفسه', (await err('hs2', `update public.complaints set assigned_to=${p2.id} where assigned_to=${p2.id}`)) === '' && (await err('hs1', `update public.complaints set assigned_to=${p2.id} where assigned_to=${p1.id}`)).includes('FORBIDDEN'));
check('المدير يرى كل الشكاوى', (await as('admin', 'select id from public.complaints')).length === 4);
check('مسؤول كيتا لا يعدّل شكوى قسم آخر', (await as('keeta', "update public.complaints set status='resolved' where department='hungerstation' returning id")).length === 0);
check('مسؤول كيتا يعدّل حالة شكوى قسمه', (await as('keeta', "update public.complaints set status='in_progress' where department='keeta' returning status"))[0]?.status === 'in_progress');
check('مسؤول القسم لا يحوّل الشكوى', (await err('keeta', "update public.complaints set department='accounts' where department='keeta'")).includes('FORBIDDEN'));
check('مسؤول القسم لا يعدّل الاسم أو الرسالة', (await err('keeta', "update public.complaints set message='xxxxxxxxxxxx'")).length > 0);
check('مسؤول القسم لا يحذف', (await as('keeta', 'delete from public.complaints returning id')).length === 0);
const kid = (await as('admin', "select id from public.complaints where department='keeta'"))[0].id;
const hid = (await as('admin', `select id from public.complaints where assigned_to=${p1.id}`))[0].id;
check('المدير يحوّل الشكوى من مسؤول لزميله', (await as('admin', `update public.complaints set assigned_to=${p2.id} where id='${hid}' returning assigned_to`))[0]?.assigned_to == p2.id && (await as('hs1', 'select id from public.complaints')).length === 0);
await as('admin', `update public.complaints set assigned_to=${p1.id} where id='${hid}'`);
check('مسؤول القسم يضيف ملاحظة لشكوى قسمه', (await err('keeta', 'insert into public.complaint_notes (complaint_id, body) values ($1, $2)', [kid, 'تم التواصل'])) === '');
check('مسؤول القسم لا يضيف ملاحظة لقسم آخر', (await err('keeta', 'insert into public.complaint_notes (complaint_id, body) values ($1, $2)', [hid, 'x'])).length > 0);
check('مسؤول القسم لا يزوّر كاتب الملاحظة', (await err('keeta', 'insert into public.complaint_notes (complaint_id, body, author) values ($1, $2, $3)', [kid, 'x', U.admin])).length > 0);
check('ملاحظات قسم لا تظهر لقسم آخر', (await as('hs1', 'select * from public.complaint_notes')).length === 0 && (await as('keeta', 'select * from public.complaint_notes')).length === 1);
for (const t of ['applications', 'application_notes', 'admins', 'upload_tickets'])
  check('مسؤول القسم لا يقرأ ' + t, (await err('keeta', `select * from public.${t}`)).length > 0 || (await as('keeta', `select * from public.${t}`)).length === 0);
await as('keeta', "update public.site_settings set data='{}'::jsonb");
check('مسؤول القسم لا يعدّل الإعدادات', JSON.stringify((await db.query('select data from public.site_settings')).rows[0].data).includes('cities'));
check('مسؤول القسم لا يضيف وظائف', (await err('keeta', "insert into public.jobs (title) values ('{\"ar\":\"x\"}')")).length > 0);
check('مسؤول القسم لا يضيف نفسه لقسم آخر', (await err('keeta', `insert into public.department_staff values ('${U.keeta}','accounts')`)).length > 0);
check('المدير يحوّل الشكوى لقسم آخر', (await as('admin', `update public.complaints set department='car_maintenance' where id='${hid}' returning department`))[0]?.department === 'car_maintenance');
check('بعد التحويل لا يراها هنقرستيشن', (await as('hs1', 'select id from public.complaints')).length === 0);
check('التحويل لقسم آخر يلغي اختيار المسؤول', (await as('admin', `select assigned_to from public.complaints where id='${hid}'`))[0].assigned_to === null);
check('my_access للمسؤول', JSON.stringify((await as('keeta', 'select public.my_access() as a'))[0].a) === '{"admin": false, "departments": ["keeta"]}'.replace(/ /g, '') || (await as('keeta', 'select public.my_access() as a'))[0].a.departments[0] === 'keeta');
check('my_access للمدير', (await as('admin', 'select public.my_access() as a'))[0].a.admin === true);
const t = (await as('anon', 'select public.track_complaint($1, $2) as r', ['0501234567', a.code.toLowerCase()]))[0].r;
check('متابعة الشكوى بالجوال والكود', t?.status === 'in_progress' && t.department === 'keeta' && !('message' in t) && !('phone' in t));
check('كود غلط لا يرجع شيئًا', (await as('anon', 'select public.track_complaint($1, $2) as r', ['0501234567', '00000000']))[0].r === null);
check('متابعة بجوال فيه حروف تُرفض', (await err('anon', 'select public.track_complaint($1, $2)', ['05o1234567', a.code])).includes('INVALID'));
check('متابعة الطلبات ما زالت تعمل', (await err('anon', 'select public.track_application($1, $2)', ['+966501234567', 'ABCDEF12'])) === '');
check('الزائر لا يستدعي my_access', (await err('anon', 'select public.my_access()')).length > 0);

// ===== تقييم الشكوى (009) =====
const rate = (phone, code, stars, comment = 'ممتاز وسريع') => err('anon', 'select public.rate_complaint($1, $2, $3, $4)', [phone, code, stars, comment]);
ip = 200;
check('لا يقيّم قبل الحل', (await rate('0501234567', a.code, 5)).includes('NOT_RESOLVED'));
check('المسؤول لا يكتب resolved_by بنفسه', (await err('keeta', `update public.complaints set resolved_by='${U.admin}' where department='keeta'`)).length > 0);
await as('keeta', "update public.complaints set status='resolved' where department='keeta'");
check('الحل يسجّل مين حل الشكوى', (await as('admin', "select resolved_by from public.complaints where department='keeta'"))[0].resolved_by === U.keeta);
check('يرفض نجوم غلط', (await rate('0501234567', a.code, 6)).includes('INVALID:stars') && (await rate('0501234567', a.code, 0)).includes('INVALID:stars'));
check('يرفض وصف فيه كود', (await rate('0501234567', a.code, 4, '<b>x</b>')).includes('INVALID:comment'));
check('يرفض كود غلط', (await rate('0501234567', '00000000', 4)).includes('NOT_FOUND'));
check('العميل يقيّم بعد الحل', (await rate('0501234567', a.code, 4)) === '');
check('لا يقيّم مرتين', (await rate('0501234567', a.code, 5)).includes('ALREADY_RATED'));
check('المتابعة ترجع التقييم', (await as('anon', 'select public.track_complaint($1, $2) as r', ['0501234567', a.code]))[0].r.rated === 4);
check('الزائر لا يقرأ التقييمات', (await err('anon', 'select * from public.complaint_ratings')).length > 0);
check('مسؤول القسم لا يقرأ التقييمات', (await err('keeta', 'select * from public.complaint_ratings')).length > 0 && (await err('keeta', 'select public.complaint_ratings_report()')).includes('FORBIDDEN'));
check('أدمن عادي لا يشوف تقرير التقييمات', (await err('admin', 'select public.complaint_ratings_report()')).includes('FORBIDDEN'));
const rep = (await as('owner', 'select public.complaint_ratings_report() as r'))[0].r;
check('المدير الأساسي يشوف التقييم والنقاط', rep.length === 1 && rep[0].stars === 4 && rep[0].points === 8 && rep[0].email === 'keeta@gmail.com' && rep[0].comment === 'ممتاز وسريع');
check('my_access يعرّف المدير الأساسي', (await as('owner', 'select public.my_access() as a'))[0].a.owner === true && (await as('admin', 'select public.my_access() as a'))[0].a.owner === false);
check('النقاط حسب النجوم', JSON.stringify((await db.query('select array_agg(public.rating_points(s) order by s) as p from generate_series(1,5) s')).rows[0].p) === '[1,2,6,8,10]');
await as('keeta', "update public.complaints set status='in_progress' where department='keeta'");
check('إعادة فتح الشكوى تمسح اللي حلها', (await as('admin', "select resolved_by from public.complaints where department='keeta'"))[0].resolved_by === null);
await as('admin', "delete from public.complaints where department='keeta'");
check('التقييم يفضل بعد حذف الشكوى', (await as('owner', 'select public.complaint_ratings_report() as r'))[0].r.length === 1);
for (const d of ['jahez', 'keemart', 'ninja', 'ninja_maqadi', 'the_chefs']) { ip++; check('قسم جديد ' + d, (await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: d })])) === ''); }
check('الأقسام الجديدة تظهر للمدير بس', (await as('admin', "select id from public.complaints where department='ninja'")).length === 1 && (await as('keeta', "select id from public.complaints where department='ninja'")).length === 0);
const hsRes = await as('admin', `update public.complaints set status='resolved' where assigned_to=${p2.id} returning track_code, phone`);
ip = 240; await rate(hsRes[0].phone, hsRes[0].track_code, 2, '');
const rep2 = (await as('owner', 'select public.complaint_ratings_report() as r'))[0].r;
check('حل الأدمن يُحسب له، ووصف فاضي مسموح', rep2[0].points === 2 && rep2[0].is_admin === true && rep2[0].comment === null);

// ===== 010: الموارد البشرية والتطوير والرسائل العاجلة والمتجر =====
const HR = '00000000-0000-0000-0000-0000000000f1', DEV = '00000000-0000-0000-0000-0000000000f2';
await db.exec(`insert into auth.users values ('${HR}','hr@gmail.com'),('${DEV}','abdelaleem@gmail.com');
  insert into public.department_staff (user_id, department) values ('${HR}','hr'),('${DEV}','development');`);
U.hr = HR; U.dev = DEV;
ip = 300; check('شكوى عاجلة للموارد البشرية', (await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: 'hr', urgent: true, message: 'توفي والد المندوب ومحتاج إجازة' })])) === '');
ip++; await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: 'car_maintenance', urgent: true, message: 'حصل حادث للسيارة على الطريق' })]);
ip++; await err('anon', 'select public.submit_complaint($1::jsonb)', [JSON.stringify({ ...ok, department: 'development', urgent: true, message: 'اقتراح تطوير للموقع' })]);
const hrRows = await as('hr', 'select department, urgent from public.complaints');
check('الموارد البشرية تشوف شكاويها بس وعاجلة', hrRows.length === 1 && hrRows[0].department === 'hr' && hrRows[0].urgent === true);
check('الصيانة تقبل العاجل', (await as('admin', "select urgent from public.complaints where department='car_maintenance' and urgent")).length === 1);
const dv = await as('dev', 'select department, urgent from public.complaints');
check('التطوير يشوف قسمه بس، والعاجل يتجاهل في قسم مش مسموح', dv.length === 1 && dv[0].department === 'development' && dv[0].urgent === false);
check('المسؤول لا يغيّر العاجل', (await err('hr', 'update public.complaints set urgent=false')).length > 0);

// المتجر
check('الزائر لا يضيف منتج', (await err('anon', "insert into public.store_products (name, price) values ('شنطة', 100)")).length > 0);
check('أدمن عادي لا يضيف منتج', (await err('admin', "insert into public.store_products (name, price) values ('شنطة', 100)")).length > 0);
const prod = (await as('owner', "insert into public.store_products (name, description, price) values ('شنطة توصيل', 'شنطة حرارية', 150) returning id"))[0].id;
await as('owner', "insert into public.store_products (name, price, active) values ('خوذة قديمة', 80, false)");
check('الزائر يشوف المنتجات الظاهرة بس', (await as('anon', 'select name from public.store_products')).length === 1);
const order = p => err('anon', 'select public.place_store_order($1::jsonb)', [JSON.stringify({ product_id: prod, full_name: 'محمد أحمد', whatsapp: '0501234567', quantity: 2, ...p })]);
ip = 400; check('طلب شراء صحيح', (await order({})) === '');
for (const [n, p, e] of [['واتساب فيه حروف', { whatsapp: '05o1234567' }, 'INVALID:whatsapp'], ['واتساب فيه +', { whatsapp: '+966501234567' }, 'INVALID:whatsapp'],
  ['كمية غلط', { quantity: 50 }, 'INVALID:quantity'], ['منتج مخفي', { product_id: prod + 1 }, 'INVALID:product'], ['ملاحظة فيها كود', { note: '<b>' }, 'INVALID:note']]) {
  ip++; check('المتجر يرفض ' + n, (await order(p)).includes(e));
}
ip++; await order({ whatsapp: '00201001234567', quantity: 1 });
const ords = await as('owner', 'select id, whatsapp, unit_price, product_name, quantity from public.store_orders order by ref_no');
check('الواتساب يتحول لصيغة دولية', ords[0].whatsapp === '966501234567' && ords[1].whatsapp === '201001234567' && ords[0].product_name === 'شنطة توصيل' && +ords[0].unit_price === 150);
check('الزائر وأدمن عادي ما يشوفوش الطلبات', (await err('anon', 'select * from public.store_orders')).length > 0 && (await as('admin', 'select * from public.store_orders')).length === 0);
check('البيع بالتحويل لازم صورة', (await err('owner', `update public.store_orders set status='sold', paid_amount=300, payment_method='transfer' where id='${ords[0].id}'`)).length > 0);
check('البيع بدون مبلغ يُرفض', (await err('owner', `update public.store_orders set status='sold', payment_method='cash' where id='${ords[0].id}'`)).length > 0);
const sold = (await as('owner', `update public.store_orders set status='sold', paid_amount=300, payment_method='transfer', proof_path='proofs/a.jpg' where id='${ords[0].id}' returning closed_by, closed_at`))[0];
check('قفل الطلب يسجل مين قفله', sold.closed_by === U.owner && !!sold.closed_at);
const canc = (await as('owner', `update public.store_orders set status='cancelled', paid_amount=5, payment_method='cash' where id='${ords[1].id}' returning paid_amount`))[0];
check('الإلغاء ما يحتفظش بفلوس', canc.paid_amount === null);
check('المدير الأساسي لا يغيّر اسم المنتج في الطلب', (await err('owner', "update public.store_orders set product_name='x'")).length > 0);
console.log(`\n${res.filter(Boolean).length}/${res.length} passed`); process.exit(res.every(Boolean) ? 0 : 1);
