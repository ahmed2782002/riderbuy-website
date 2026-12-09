-- إضافة مسؤول قسم في لوحة التحكم (يرى شكاوى قسمه فقط). شغّله بعد 007.
-- 1) أنشئ المستخدم من Authentication > Users > Add user بكلمة مرور قوية (مع تفعيل Auto Confirm User).
--    البريد بصيغة: اسم-الشخص@gmail.com
-- 2) ضع بريده واسم القسم هنا ثم شغّل. الأقسام: keeta | hungerstation | accounts | car_maintenance | jahez | keemart | ninja | ninja_maqadi | the_chefs
--    (لو المسؤول في أكثر من قسم، شغّل الملف مرة لكل قسم)
insert into public.department_staff (user_id, department)
select id, 'PUT-DEPARTMENT-HERE' from auth.users where email = lower('PUT-STAFF-EMAIL-HERE')
on conflict do nothing;

-- للتأكد: يعرض كل المسؤولين وأقسامهم
select u.email, s.department from public.department_staff s join auth.users u on u.id = s.user_id order by s.department, u.email;

-- لإزالة مسؤول من قسم:
-- delete from public.department_staff where department = 'keeta' and user_id = (select id from auth.users where email = '...');
