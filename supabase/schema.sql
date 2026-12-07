-- Rider Buy: قاعدة البيانات والصلاحيات. شغّل الملف كاملًا مرة واحدة في Supabase > SQL Editor.
begin;

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  ref_no bigint generated always as identity,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new'
    check (status in ('new','reviewing','approved','rejected','needs_info')),
  full_name text not null check (char_length(full_name) between 5 and 100),
  phone text not null check (phone ~ '^\+9665[0-9]{8}$'),
  whatsapp text not null check (whatsapp ~ '^\+[1-9][0-9]{8,14}$'),
  nationality text not null check (char_length(nationality) between 2 and 50),
  city text not null,
  birth_date date not null,
  has_car boolean not null,
  car_type text check (char_length(car_type) <= 60),
  car_year int check (car_year between 1990 and 2100),
  has_license boolean not null,
  has_iqama boolean,              -- null للسعوديين
  has_experience boolean not null,
  worked_apps boolean not null,
  doc_id text not null,
  doc_license text,
  doc_registration text,
  doc_photo text not null,
  consent_at timestamptz not null default now()
);
create index on public.applications (phone);
create index on public.applications (created_at desc);

create table public.application_notes (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null
);
insert into public.site_settings (data) values (jsonb_build_object(
  'phone','', 'email','', 'address','',
  'social', jsonb_build_object(
    'instagram', jsonb_build_object('url','','visible',false),
    'tiktok',    jsonb_build_object('url','','visible',false),
    'snapchat',  jsonb_build_object('url','','visible',false),
    'facebook',  jsonb_build_object('url','','visible',false),
    'whatsapp',  jsonb_build_object('url','','visible',false),
    'x',         jsonb_build_object('url','','visible',false)),
  'cities', jsonb_build_array('الرياض','جدة','مكة المكرمة','المدينة المنورة','الدمام','الخبر','الطائف','بريدة','تبوك','أبها','خميس مشيط','حائل','جازان','نجران','الجبيل')
));

-- تذاكر الرفع: تمنع الرفع العشوائي وتحدّ من الإغراق
create table public.upload_tickets (
  id uuid primary key default gen_random_uuid(),
  ip text not null,
  created_at timestamptz not null default now(),
  used boolean not null default false
);

alter table public.admins enable row level security;
alter table public.applications enable row level security;
alter table public.application_notes enable row level security;
alter table public.site_settings enable row level security;
alter table public.upload_tickets enable row level security;

revoke all on public.admins, public.applications, public.application_notes,
  public.site_settings, public.upload_tickets from anon, authenticated;
grant select, delete on public.applications to authenticated;
grant update (status) on public.applications to authenticated;
grant select, insert on public.application_notes to authenticated;
grant select on public.site_settings to anon, authenticated;
grant update (data) on public.site_settings to authenticated;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from admins where user_id = auth.uid()) $$;

create policy admin_read   on public.applications for select to authenticated using (public.is_admin());
create policy admin_update on public.applications for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_delete on public.applications for delete to authenticated using (public.is_admin());
create policy notes_read   on public.application_notes for select to authenticated using (public.is_admin());
create policy notes_add    on public.application_notes for insert to authenticated with check (public.is_admin());
create policy settings_read  on public.site_settings for select to anon, authenticated using (true);
create policy settings_write on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create function public.touch_updated() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
create trigger applications_touch before update on public.applications
  for each row execute function public.touch_updated();

create function public.phone_taken(p_phone text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from applications where phone = p_phone and status in ('new','reviewing','approved')) $$;

create function public.create_upload_ticket(p_phone text) returns uuid
language plpgsql security definer set search_path = public as $$
declare h json; v_ip text; v_id uuid;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if phone_taken(p_phone) then raise exception 'DUPLICATE'; end if;
  if (select count(*) from upload_tickets where ip = v_ip and created_at > now() - interval '1 hour') >= 20
     or (select count(*) from upload_tickets where created_at > now() - interval '1 hour') >= 300
  then raise exception 'RATE_LIMIT'; end if;
  insert into upload_tickets (ip) values (v_ip) returning id into v_id;
  return v_id;
end $$;

create function public.can_upload(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if p_name !~ '^[0-9a-f-]{36}/(id|license|registration|photo)\.(pdf|jpg|png)$' then return false; end if;
  return exists (select 1 from upload_tickets
    where id::text = split_part(p_name, '/', 1) and not used and created_at > now() - interval '1 hour');
end $$;

create function public.submit_application(p_ticket uuid, p jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_phone text := p->>'phone';
  v_birth date := (p->>'birth_date')::date;
  v_car boolean := (p->>'has_car')::boolean;
  v_lic boolean := (p->>'has_license')::boolean;
  v_saudi boolean := p->>'nationality' = 'سعودي';
  v_ref bigint; k text; v_path text;
begin
  if coalesce((p->>'consent')::boolean, false) is not true then raise exception 'INVALID:consent'; end if;
  perform 1 from upload_tickets where id = p_ticket and not used
    and created_at > now() - interval '1 hour' for update;
  if not found then raise exception 'BAD_TICKET'; end if;
  perform pg_advisory_xact_lock(hashtext(v_phone));
  if phone_taken(v_phone) then raise exception 'DUPLICATE'; end if;
  if v_birth is null or v_birth > current_date - interval '18 years' or v_birth < current_date - interval '75 years'
    then raise exception 'INVALID:birth_date'; end if;
  if not exists (select 1 from site_settings s where s.data->'cities' ? (p->>'city'))
    then raise exception 'INVALID:city'; end if;
  if v_car and (coalesce(trim(p->>'car_type'), '') = '' or p->>'car_year' is null
      or (p->>'car_year')::int > extract(year from current_date)::int + 1)
    then raise exception 'INVALID:car'; end if;
  if not v_saudi and p->>'has_iqama' is null then raise exception 'INVALID:has_iqama'; end if;

  foreach k in array array['doc_id','doc_license','doc_registration','doc_photo'] loop
    v_path := p->>k;
    if v_path is null then
      if k in ('doc_id','doc_photo') or (k = 'doc_license' and v_lic) or (k = 'doc_registration' and v_car)
        then raise exception 'INVALID:%', k; end if;
    elsif split_part(v_path, '/', 1) <> p_ticket::text
       or split_part(split_part(v_path, '/', 2), '.', 1) <> substr(k, 5)
       or not exists (select 1 from storage.objects where bucket_id = 'documents' and name = v_path)
      then raise exception 'INVALID:%', k;
    end if;
  end loop;

  insert into applications (full_name, phone, whatsapp, nationality, city, birth_date, has_car, car_type,
    car_year, has_license, has_iqama, has_experience, worked_apps, doc_id, doc_license, doc_registration, doc_photo)
  values (trim(p->>'full_name'), v_phone, p->>'whatsapp', trim(p->>'nationality'), p->>'city', v_birth, v_car,
    case when v_car then trim(p->>'car_type') end, case when v_car then (p->>'car_year')::int end,
    v_lic, case when v_saudi then null else (p->>'has_iqama')::boolean end,
    (p->>'has_experience')::boolean, (p->>'worked_apps')::boolean,
    p->>'doc_id', p->>'doc_license', p->>'doc_registration', p->>'doc_photo')
  returning ref_no into v_ref;
  update upload_tickets set used = true where id = p_ticket;
  return v_ref;
end $$;

revoke execute on function public.is_admin(), public.phone_taken(text), public.create_upload_ticket(text),
  public.can_upload(text), public.submit_application(uuid, jsonb), public.touch_updated()
  from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.create_upload_ticket(text), public.can_upload(text),
  public.submit_application(uuid, jsonb) to anon, authenticated;

-- تخزين خاص: 5MB كحد أقصى، PDF/JPG/PNG فقط
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 5242880, array['application/pdf','image/jpeg','image/png']);

create policy docs_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'documents' and public.can_upload(name));
create policy docs_read on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_admin());
create policy docs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.is_admin());

commit;
