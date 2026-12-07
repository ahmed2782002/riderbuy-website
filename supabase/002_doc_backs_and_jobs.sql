-- Rider Buy — تحديث 002: الوجه الخلفي للمستندات + الوظائف من لوحة الإدارة.
-- شغّله مرة واحدة في Supabase > SQL Editor بعد schema.sql.
begin;

-- 1) الوجه الخلفي للهوية/الإقامة والرخصة والاستمارة (الأعمدة القديمة = الوجه الأمامي)
alter table public.applications
  add column if not exists doc_id_back text,
  add column if not exists doc_license_back text,
  add column if not exists doc_registration_back text;

create or replace function public.can_upload(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if p_name !~ '^[0-9a-f-]{36}/(id|id_back|license|license_back|registration|registration_back|photo)\.(pdf|jpg|png)$' then return false; end if;
  return exists (select 1 from upload_tickets
    where id::text = split_part(p_name, '/', 1) and not used and created_at > now() - interval '1 hour');
end $$;

create or replace function public.submit_application(p_ticket uuid, p jsonb) returns bigint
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

  foreach k in array array['doc_id','doc_id_back','doc_license','doc_license_back','doc_registration','doc_registration_back','doc_photo'] loop
    v_path := p->>k;
    if v_path is null then
      if k in ('doc_id','doc_id_back','doc_photo')
         or (k in ('doc_license','doc_license_back') and v_lic)
         or (k in ('doc_registration','doc_registration_back') and v_car)
        then raise exception 'INVALID:%', k; end if;
    elsif split_part(v_path, '/', 1) <> p_ticket::text
       or split_part(split_part(v_path, '/', 2), '.', 1) <> substr(k, 5)
       or not exists (select 1 from storage.objects where bucket_id = 'documents' and name = v_path)
      then raise exception 'INVALID:%', k;
    end if;
  end loop;

  insert into applications (full_name, phone, whatsapp, nationality, city, birth_date, has_car, car_type,
    car_year, has_license, has_iqama, has_experience, worked_apps,
    doc_id, doc_id_back, doc_license, doc_license_back, doc_registration, doc_registration_back, doc_photo)
  values (trim(p->>'full_name'), v_phone, p->>'whatsapp', trim(p->>'nationality'), p->>'city', v_birth, v_car,
    case when v_car then trim(p->>'car_type') end, case when v_car then (p->>'car_year')::int end,
    v_lic, case when v_saudi then null else (p->>'has_iqama')::boolean end,
    (p->>'has_experience')::boolean, (p->>'worked_apps')::boolean,
    p->>'doc_id', p->>'doc_id_back', p->>'doc_license', p->>'doc_license_back',
    p->>'doc_registration', p->>'doc_registration_back', p->>'doc_photo')
  returning ref_no into v_ref;
  update upload_tickets set used = true where id = p_ticket;
  return v_ref;
end $$;

-- 2) الوظائف: يضيفها المدير من اللوحة وتظهر في الموقع. كل نص {"ar": ..., "en": ..., "hi": ..., "ur": ...}
create table if not exists public.jobs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  sort int not null default 0,
  active boolean not null default true,
  title jsonb not null check (char_length(coalesce(title->>'ar', '')) between 2 and 120),
  description jsonb not null default '{}'::jsonb,
  requirements jsonb not null default '{}'::jsonb
);
create index if not exists jobs_sort on public.jobs (sort, id);
alter table public.jobs enable row level security;
revoke all on public.jobs from anon, authenticated;
grant select on public.jobs to anon, authenticated;
grant insert, update, delete on public.jobs to authenticated;
create policy jobs_public_read on public.jobs for select to anon using (active);
create policy jobs_read on public.jobs for select to authenticated using (active or public.is_admin());
create policy jobs_insert on public.jobs for insert to authenticated with check (public.is_admin());
create policy jobs_update on public.jobs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy jobs_delete on public.jobs for delete to authenticated using (public.is_admin());

insert into public.jobs (sort, title, description, requirements)
select * from (values
  (1,
   '{"ar":"مندوب توصيل بسيارته الخاصة","en":"Delivery driver with own car","hi":"अपनी कार वाला डिलीवरी ड्राइवर","ur":"اپنی گاڑی والا ڈیلیوری ڈرائیور"}'::jsonb,
   '{"ar":"توصيل الطلبات داخل مدينتك باستخدام سيارتك.","en":"Deliver orders within your city using your own car.","hi":"अपनी कार से अपने शहर में ऑर्डर पहुंचाएं।","ur":"اپنی گاڑی سے اپنے شہر میں آرڈر پہنچائیں۔"}'::jsonb,
   '{"ar":"العمر 18+، رخصة قيادة سارية، استمارة سيارة، هوية أو إقامة سارية.","en":"Age 18+, valid driving licence, vehicle registration, valid ID or Iqama.","hi":"उम्र 18+, वैध ड्राइविंग लाइसेंस, वाहन पंजीकरण, वैध आईडी या इक़ामा।","ur":"عمر 18+، درست ڈرائیونگ لائسنس، گاڑی کی رجسٹریشن، درست شناختی کارڈ یا اقامہ۔"}'::jsonb),
  (2,
   '{"ar":"مندوب توصيل بدون سيارة","en":"Delivery driver without a car","hi":"बिना कार वाला डिलीवरी ड्राइवर","ur":"بغیر گاڑی والا ڈیلیوری ڈرائیور"}'::jsonb,
   '{"ar":"سجّل اهتمامك، ونتواصل معك عند توفر فرصة مناسبة.","en":"Register your interest and we will contact you when a suitable opening comes up.","hi":"अपनी रुचि दर्ज करें, उपयुक्त मौका मिलने पर हम संपर्क करेंगे।","ur":"اپنی دلچسپی درج کریں، مناسب موقع ملنے پر ہم رابطہ کریں گے۔"}'::jsonb,
   '{"ar":"العمر 18+، هوية أو إقامة سارية، صورة شخصية.","en":"Age 18+, valid ID or Iqama, personal photo.","hi":"उम्र 18+, वैध आईडी या इक़ामा, आपकी फ़ोटो।","ur":"عمر 18+، درست شناختی کارڈ یا اقامہ، آپ کی تصویر۔"}'::jsonb)
) v where not exists (select 1 from public.jobs);

commit;
