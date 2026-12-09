-- قسم الشكاوي والاستفسارات: 4 أقسام، ولكل قسم مسؤول يرى شكاوى قسمه فقط. شغّله مرة واحدة بعد 006.
-- المدير العام (جدول admins) يرى كل الأقسام ويقدر يحوّل الشكوى من قسم لقسم.
-- مسؤول القسم يُضاف بملف make_staff.sql، ولا يرى طلبات المناديب ولا الإعدادات (كل سياساتها على is_admin).
begin;

-- الأقسام (أسماؤها المعروضة في site/js/i18n.js بمفاتيح dep.<slug>)
create table public.departments (
  slug text primary key check (slug ~ '^[a-z_]{2,30}$'),
  sort int not null default 0
);
insert into public.departments (slug, sort) values
  ('keeta', 1), ('hungerstation', 2), ('accounts', 3), ('car_maintenance', 4);

-- مسؤولو الأقسام: القسم يقبل أكثر من مسؤول، والمسؤول يقبل أكثر من قسم
create table public.department_staff (
  user_id uuid not null references auth.users(id) on delete cascade,
  department text not null references public.departments(slug) on update cascade,
  primary key (user_id, department)
);

create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  ref_no bigint generated always as identity,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  department text not null references public.departments(slug) on update cascade,
  kind text not null check (kind in ('complaint', 'question')),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  full_name text not null check (char_length(full_name) between 3 and 100),
  phone text not null check (phone ~ '^\+9665[0-9]{8}$'),
  message text not null check (char_length(message) between 10 and 1000),
  track_code text not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
);
create index on public.complaints (department, created_at desc);
create index on public.complaints (phone);

create table public.complaint_notes (
  id bigint generated always as identity primary key,
  complaint_id uuid not null references public.complaints(id) on delete cascade,
  author uuid default auth.uid(),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- محاولات الإرسال، للحد من الإغراق
create table public.complaint_attempts (
  ip text not null,
  at timestamptz not null default now()
);
create index complaint_attempts_ip_at on public.complaint_attempts (ip, at);

alter table public.departments enable row level security;
alter table public.department_staff enable row level security;
alter table public.complaints enable row level security;
alter table public.complaint_notes enable row level security;
alter table public.complaint_attempts enable row level security;

revoke all on public.departments, public.department_staff, public.complaints,
  public.complaint_notes, public.complaint_attempts from anon, authenticated;
grant select on public.departments to anon, authenticated;
grant select on public.department_staff to authenticated;
grant select, delete on public.complaints to authenticated;
grant update (status, department) on public.complaints to authenticated;
grant select on public.complaint_notes to authenticated;
grant insert (complaint_id, body) on public.complaint_notes to authenticated;

-- أقسام المستخدم الحالي
create function public.my_departments() returns text[]
language sql stable security definer set search_path = public as
$$ select coalesce(array_agg(department), '{}') from department_staff where user_id = auth.uid() $$;

-- يرى الشكوى: المدير العام أو مسؤول قسمها
create function public.can_see_department(p_department text) returns boolean
language sql stable security definer set search_path = public as
$$ select is_admin() or exists (select 1 from department_staff where user_id = auth.uid() and department = p_department) $$;

-- صلاحيات المستخدم الحالي، للوحة التحكم: {admin, departments}
create function public.my_access() returns jsonb
language sql stable security definer set search_path = public as
$$ select jsonb_build_object('admin', is_admin(), 'departments', to_jsonb(my_departments())) $$;

create policy departments_read on public.departments for select to anon, authenticated using (true);
create policy staff_read on public.department_staff for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy complaints_read on public.complaints for select to authenticated
  using (public.can_see_department(department));
create policy complaints_update on public.complaints for update to authenticated
  using (public.can_see_department(department)) with check (public.can_see_department(department));
create policy complaints_delete on public.complaints for delete to authenticated using (public.is_admin());
create policy cnotes_read on public.complaint_notes for select to authenticated
  using (exists (select 1 from complaints c where c.id = complaint_id and public.can_see_department(c.department)));
create policy cnotes_add on public.complaint_notes for insert to authenticated
  with check (author = auth.uid()
    and exists (select 1 from complaints c where c.id = complaint_id and public.can_see_department(c.department)));

-- تحويل الشكوى لقسم آخر: للمدير العام فقط
create function public.complaints_guard() returns trigger language plpgsql as $$
begin
  if new.department is distinct from old.department and not public.is_admin() then
    raise exception 'FORBIDDEN:department';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger complaints_guard before update on public.complaints
  for each row execute function public.complaints_guard();

-- إرسال شكوى من الموقع. يعيد رقم الشكوى وكود المتابعة
create function public.submit_complaint(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h json; v_ip text; r record;
  v_name text := regexp_replace(trim(coalesce(p->>'full_name', '')), '\s+', ' ', 'g');
  v_phone text := coalesce(p->>'phone', '');
  v_msg text := trim(coalesce(p->>'message', ''));
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if (select count(*) from complaint_attempts where ip = v_ip and at > now() - interval '1 hour') >= 10
     or (select count(*) from complaint_attempts where at > now() - interval '1 hour') >= 300
    then raise exception 'RATE_LIMIT'; end if;
  insert into complaint_attempts (ip) values (v_ip);
  delete from complaint_attempts where at < now() - interval '1 day';

  if char_length(v_name) not between 3 and 100 or public.bad_text(v_name) then raise exception 'INVALID:full_name'; end if;
  if v_phone ~ '^(966|0)?5[0-9]{8}$' then v_phone := '+966' || right(v_phone, 9); end if;
  if v_phone !~ '^\+9665[0-9]{8}$' then raise exception 'INVALID:phone'; end if;
  if not exists (select 1 from departments where slug = p->>'department') then raise exception 'INVALID:department'; end if;
  if coalesce(p->>'kind', '') not in ('complaint', 'question') then raise exception 'INVALID:kind'; end if;
  -- الرسالة نص حر، لكن بدون وسوم HTML أو حروف تحكم (مسموح بسطر جديد)
  if char_length(v_msg) not between 10 and 1000 or v_msg ~ '[<>]' or regexp_replace(v_msg, '[\n\r\t]', '', 'g') ~ '[[:cntrl:]]'
    then raise exception 'INVALID:message'; end if;

  insert into complaints (department, kind, full_name, phone, message)
  values (p->>'department', p->>'kind', v_name, v_phone, v_msg)
  returning ref_no, track_code into r;
  return jsonb_build_object('ref', r.ref_no, 'code', r.track_code);
end $$;

-- متابعة الشكوى: الجوال + الكود. يعيد الحالة فقط
create function public.track_complaint(p_phone text, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h json; v_ip text; v_phone text := coalesce(p_phone, ''); v_code text := upper(coalesce(p_code, '')); r record;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if (select count(*) from track_attempts where ip = v_ip and at > now() - interval '1 hour') >= 30
    then raise exception 'RATE_LIMIT'; end if;
  insert into track_attempts (ip) values (v_ip);

  if v_phone ~ '^(966|0)?5[0-9]{8}$' then v_phone := '+966' || right(v_phone, 9); end if;
  if v_phone !~ '^\+9665[0-9]{8}$' then raise exception 'INVALID:phone'; end if;
  if v_code !~ '^[0-9A-F]{8}$' then raise exception 'INVALID:code'; end if;

  select ref_no, status, kind, department, created_at, updated_at, split_part(full_name, ' ', 1) as first_name into r
  from complaints where phone = v_phone and track_code = v_code
  order by created_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('ref', r.ref_no, 'status', r.status, 'kind', r.kind, 'department', r.department,
    'name', r.first_name, 'created_at', r.created_at, 'updated_at', r.updated_at);
end $$;

revoke execute on function public.my_departments(), public.can_see_department(text), public.my_access(),
  public.complaints_guard(), public.submit_complaint(jsonb), public.track_complaint(text, text)
  from public, anon, authenticated;
grant execute on function public.my_departments(), public.can_see_department(text), public.my_access() to authenticated;
grant execute on function public.submit_complaint(jsonb), public.track_complaint(text, text) to anon, authenticated;

commit;
