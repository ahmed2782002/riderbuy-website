-- 1) أنشئ المستخدم من Authentication > Users > Add user (مع تفعيل Auto Confirm).
-- 2) ضع بريده هنا ثم شغّل:
insert into public.admins (user_id)
select id from auth.users where email = 'PUT-ADMIN-EMAIL-HERE'
on conflict do nothing;
