-- تقييم الشكوى بعد حلها + أقسام جديدة. شغّله مرة واحدة بعد 008.
-- العميل يقيّم الشكوى (نجوم + وصف) من صفحة "تابع طلبك" بعد ما تتحل.
-- التقييمات والنقاط يشوفها المدير الأساسي فقط (OWNER_EMAIL تحت)، ولا يشوفها مسؤولو الأقسام.
-- النقاط من 10 حسب النجوم: 1→1، 2→2، 3→6، 4→8، 5→10، وتُحسب للشخص اللي غيّر الحالة إلى "تم الحل".
begin;

-- أقسام جديدة: يتابعها المدير العام بنفسه (مفيش مسؤولين ليها، فتظهر له هو بس)
insert into public.departments (slug, sort) values
  ('jahez', 5), ('keemart', 6), ('ninja', 7), ('ninja_maqadi', 8), ('the_chefs', 9)
on conflict do nothing;

-- مين حل الشكوى ومتى (يتسجل تلقائيًا، ومحدش يقدر يكتبه بنفسه)
alter table public.complaints
  add column resolved_by uuid references auth.users(id) on delete set null,
  add column resolved_at timestamptz;

create or replace function public.complaints_guard() returns trigger language plpgsql as $$
begin
  if (new.department is distinct from old.department or new.assigned_to is distinct from old.assigned_to) and not public.is_admin() then
    raise exception 'FORBIDDEN:department';
  end if;
  if new.assigned_to is not null and not exists (select 1 from public.department_staff where id = new.assigned_to and department = new.department) then
    new.assigned_to := null;
  end if;
  if new.status = 'resolved' and old.status is distinct from 'resolved' then
    new.resolved_by := auth.uid(); new.resolved_at := now();
  elsif new.status <> 'resolved' then
    new.resolved_by := null; new.resolved_at := null;
  else
    new.resolved_by := old.resolved_by; new.resolved_at := old.resolved_at;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- التقييمات: تفضل محفوظة حتى لو الشكوى اتحذفت (عشان النقاط ما تضيعش)
create table public.complaint_ratings (
  id bigint generated always as identity primary key,
  complaint_id uuid unique references public.complaints(id) on delete set null,
  ref_no bigint not null,
  department text not null,
  resolved_by uuid references auth.users(id) on delete set null,
  stars smallint not null check (stars between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 500),
  created_at timestamptz not null default now()
);
alter table public.complaint_ratings enable row level security;
revoke all on public.complaint_ratings from anon, authenticated;

-- المدير الأساسي: أدمن + البريد ده بالذات
create function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() and exists (select 1 from auth.users where id = auth.uid() and lower(email) = 'mrmody572002@gmail.com')
$$;

create function public.rating_points(p_stars int) returns int language sql immutable as
$$ select case p_stars when 1 then 1 when 2 then 2 when 3 then 6 when 4 then 8 when 5 then 10 else 0 end $$;

create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public as
$$ select jsonb_build_object('admin', is_admin(), 'owner', is_owner(), 'departments', to_jsonb(my_departments())) $$;

-- العميل يقيّم: الجوال + الكود، والشكوى لازم تكون "تم الحل" ولم تُقيّم قبل كده
create function public.rate_complaint(p_phone text, p_code text, p_stars int, p_comment text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h json; v_ip text; c record;
  v_phone text := coalesce(p_phone, ''); v_code text := upper(coalesce(p_code, ''));
  v_comment text := nullif(trim(coalesce(p_comment, '')), '');
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if (select count(*) from track_attempts where ip = v_ip and at > now() - interval '1 hour') >= 30
    then raise exception 'RATE_LIMIT'; end if;
  insert into track_attempts (ip) values (v_ip);

  if v_phone ~ '^(966|0)?5[0-9]{8}$' then v_phone := '+966' || right(v_phone, 9); end if;
  if v_phone !~ '^\+9665[0-9]{8}$' then raise exception 'INVALID:phone'; end if;
  if v_code !~ '^[0-9A-F]{8}$' then raise exception 'INVALID:code'; end if;
  if p_stars is null or p_stars not between 1 and 5 then raise exception 'INVALID:stars'; end if;
  if v_comment is not null and (char_length(v_comment) > 500 or v_comment ~ '[<>]'
     or regexp_replace(v_comment, '[\n\r\t]', '', 'g') ~ '[[:cntrl:]]') then raise exception 'INVALID:comment'; end if;

  select id, ref_no, department, status, resolved_by into c
  from complaints where phone = v_phone and track_code = v_code order by created_at desc limit 1;
  if not found then raise exception 'NOT_FOUND'; end if;
  if c.status <> 'resolved' then raise exception 'NOT_RESOLVED'; end if;
  if exists (select 1 from complaint_ratings where complaint_id = c.id) then raise exception 'ALREADY_RATED'; end if;

  insert into complaint_ratings (complaint_id, ref_no, department, resolved_by, stars, comment)
  values (c.id, c.ref_no, c.department, c.resolved_by, p_stars, v_comment);
  return jsonb_build_object('stars', p_stars);
end $$;

-- المتابعة ترجع كمان هل الشكوى اتقيّمت
create or replace function public.track_complaint(p_phone text, p_code text) returns jsonb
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

  select c.ref_no, c.status, c.kind, c.department, c.created_at, c.updated_at, split_part(c.full_name, ' ', 1) as first_name, cr.stars into r
  from complaints c left join complaint_ratings cr on cr.complaint_id = c.id
  where c.phone = v_phone and c.track_code = v_code
  order by c.created_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('ref', r.ref_no, 'status', r.status, 'kind', r.kind, 'department', r.department,
    'name', r.first_name, 'created_at', r.created_at, 'updated_at', r.updated_at, 'rated', r.stars);
end $$;

-- للمدير الأساسي فقط: كل التقييمات مع اسم اللي حل الشكوى ونقاطه
create function public.complaint_ratings_report() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_owner() then raise exception 'FORBIDDEN'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', r.id, 'complaint_id', r.complaint_id, 'ref', r.ref_no, 'department', r.department,
      'stars', r.stars, 'points', rating_points(r.stars), 'comment', r.comment, 'created_at', r.created_at,
      'resolver', r.resolved_by, 'email', u.email,
      'name', (select s.display_name from department_staff s where s.user_id = r.resolved_by and s.display_name is not null
               order by (s.department = r.department) desc, s.id limit 1),
      'is_admin', exists (select 1 from admins a where a.user_id = r.resolved_by)
    ) order by r.id desc)
    from complaint_ratings r left join auth.users u on u.id = r.resolved_by), '[]'::jsonb);
end $$;

revoke execute on function public.is_owner(), public.rating_points(int), public.rate_complaint(text, text, int, text),
  public.complaint_ratings_report() from public, anon, authenticated;
grant execute on function public.is_owner(), public.complaint_ratings_report() to authenticated;
grant execute on function public.rate_complaint(text, text, int, text) to anon, authenticated;

commit;
