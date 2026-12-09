-- الشكوى توصل لشخص بعينه: لو القسم فيه أكثر من مسؤول (زي هنقرستيشن) العميل يختار واحد منهم،
-- وكل مسؤول يشوف الشكاوى اللي اختاروه فيها بس. المدير العام يشوف كل حاجة. شغّله مرة واحدة بعد 007.
-- أسماء المسؤولين تُحفظ في قاعدة البيانات (department_staff.display_name) ولا تُكتب في كود الموقع.
begin;

alter table public.department_staff
  add column id bigint generated always as identity unique,
  add column display_name text check (display_name is null or char_length(display_name) between 2 and 60);

alter table public.complaints
  add column assigned_to bigint references public.department_staff(id) on delete set null;
create index on public.complaints (assigned_to);

-- يرى الشكوى: المدير العام، أو مسؤول قسمها بشرط إنها موجّهة له (أو مش موجّهة لحد)
create function public.can_see_complaint(p_department text, p_assigned bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select is_admin() or exists (
    select 1 from department_staff s where s.user_id = auth.uid() and s.department = p_department
      and (p_assigned is null or exists (select 1 from department_staff a where a.id = p_assigned and a.user_id = auth.uid())))
$$;

drop policy complaints_read on public.complaints;
drop policy complaints_update on public.complaints;
drop policy cnotes_read on public.complaint_notes;
drop policy cnotes_add on public.complaint_notes;
create policy complaints_read on public.complaints for select to authenticated
  using (public.can_see_complaint(department, assigned_to));
create policy complaints_update on public.complaints for update to authenticated
  using (public.can_see_complaint(department, assigned_to)) with check (public.can_see_complaint(department, assigned_to));
create policy cnotes_read on public.complaint_notes for select to authenticated
  using (exists (select 1 from complaints c where c.id = complaint_id and public.can_see_complaint(c.department, c.assigned_to)));
create policy cnotes_add on public.complaint_notes for insert to authenticated
  with check (author = auth.uid()
    and exists (select 1 from complaints c where c.id = complaint_id and public.can_see_complaint(c.department, c.assigned_to)));

grant update (assigned_to) on public.complaints to authenticated;

-- التحويل لقسم آخر أو لشخص آخر: للمدير العام فقط. والشخص لازم يكون من نفس القسم
create or replace function public.complaints_guard() returns trigger language plpgsql as $$
begin
  if (new.department is distinct from old.department or new.assigned_to is distinct from old.assigned_to) and not public.is_admin() then
    raise exception 'FORBIDDEN:department';
  end if;
  if new.assigned_to is not null and not exists (select 1 from public.department_staff where id = new.assigned_to and department = new.department) then
    new.assigned_to := null;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- للموقع: المسؤولون اللي العميل يختار منهم (في الأقسام اللي فيها أكثر من مسؤول بأسماء). الاسم فقط
create function public.department_people() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'department', s.department, 'name', s.display_name) order by s.department, s.id), '[]')
  from department_staff s
  where s.display_name is not null
    and (select count(*) from department_staff x where x.department = s.department and x.display_name is not null) >= 2
$$;

create or replace function public.submit_complaint(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h json; v_ip text; r record; v_assign bigint;
  v_dept text := p->>'department';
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
  if not exists (select 1 from departments where slug = v_dept) then raise exception 'INVALID:department'; end if;
  if coalesce(p->>'kind', '') not in ('complaint', 'question') then raise exception 'INVALID:kind'; end if;
  if char_length(v_msg) not between 10 and 1000 or v_msg ~ '[<>]' or regexp_replace(v_msg, '[\n\r\t]', '', 'g') ~ '[[:cntrl:]]'
    then raise exception 'INVALID:message'; end if;

  -- القسم اللي فيه أكثر من مسؤول: لازم العميل يختار واحد منهم
  if (select count(*) from department_staff where department = v_dept and display_name is not null) >= 2 then
    if coalesce(p->>'assigned_to', '') !~ '^[0-9]{1,12}$' then raise exception 'INVALID:assigned_to'; end if;
    v_assign := (p->>'assigned_to')::bigint;
    if not exists (select 1 from department_staff where id = v_assign and department = v_dept and display_name is not null)
      then raise exception 'INVALID:assigned_to'; end if;
  end if;

  insert into complaints (department, kind, full_name, phone, message, assigned_to)
  values (v_dept, p->>'kind', v_name, v_phone, v_msg, v_assign)
  returning ref_no, track_code into r;
  return jsonb_build_object('ref', r.ref_no, 'code', r.track_code);
end $$;

revoke execute on function public.can_see_complaint(text, bigint), public.department_people() from public, anon, authenticated;
grant execute on function public.can_see_complaint(text, bigint) to authenticated;
grant execute on function public.department_people() to anon, authenticated;

commit;
