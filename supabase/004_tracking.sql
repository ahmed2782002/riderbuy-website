-- متابعة الطلب بدون تسجيل دخول: كود متابعة لكل طلب + صفحة "تابع طلبك". شغّله مرة واحدة بعد 003.
begin;

-- كود من 8 حروف/أرقام لكل طلب (الطلبات القديمة تأخذ كودًا تلقائيًا أيضًا)
alter table public.applications
  add column track_code text not null default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
create index if not exists applications_phone_idx on public.applications (phone);

-- بعد الإرسال مباشرة: يعيد كود المتابعة لصاحب تذكرة الرفع فقط (التذكرة سرية ولا يعرفها غيره)
create function public.application_code(p_ticket uuid) returns text
language sql stable security definer set search_path = public as $$
  select track_code from applications
  where split_part(doc_id, '/', 1) = p_ticket::text and created_at > now() - interval '30 minutes'
  limit 1
$$;

-- محاولات البحث، للحد من التخمين
create table public.track_attempts (
  ip text not null,
  at timestamptz not null default now()
);
create index track_attempts_ip_at on public.track_attempts (ip, at);
alter table public.track_attempts enable row level security;
revoke all on public.track_attempts from anon, authenticated;

-- البحث: رقم الجوال + (كود المتابعة أو تاريخ الميلاد). يعيد الحالة فقط، بدون أي بيانات شخصية
create function public.track_application(p_phone text, p_code text default null, p_birth date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h json; v_ip text; r record;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if (select count(*) from track_attempts where ip = v_ip and at > now() - interval '1 hour') >= 30
    then raise exception 'RATE_LIMIT'; end if;
  insert into track_attempts (ip) values (v_ip);
  delete from track_attempts where at < now() - interval '1 day';
  if coalesce(trim(p_code), '') = '' and p_birth is null then return null; end if;

  select ref_no, status, created_at, updated_at, split_part(full_name, ' ', 1) as first_name into r
  from applications
  where phone = p_phone
    and ((coalesce(trim(p_code), '') <> '' and track_code = upper(trim(p_code)))
      or (p_birth is not null and birth_date = p_birth))
  order by created_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('ref', r.ref_no, 'status', r.status, 'name', r.first_name,
    'created_at', r.created_at, 'updated_at', r.updated_at);
end $$;

revoke execute on function public.application_code(uuid), public.track_application(text, text, date) from public;
grant execute on function public.application_code(uuid), public.track_application(text, text, date) to anon, authenticated;

commit;
