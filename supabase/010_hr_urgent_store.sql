-- قسم الموارد البشرية (شؤون المناديب) + قسم التطوير + الرسائل العاجلة + متجر الشنط والخوذ. شغّله مرة واحدة بعد 009.
-- بعده شغّل make_staff.sql لربط حساب مسؤول الموارد البشرية بقسم hr، وحساب عبد العليم بقسم development.
begin;

-- ===== أقسام جديدة =====
-- allows_urgent: الأقسام اللي العميل يقدر يبعت لها "رسالة عاجلة" (تنبيه بصوت في لوحة المسؤول)
alter table public.departments add column allows_urgent boolean not null default false;
insert into public.departments (slug, sort, allows_urgent) values ('hr', 10, true), ('development', 11, false)
on conflict (slug) do update set allows_urgent = excluded.allows_urgent;
-- الصيانة: الرسالة العاجلة في حالة حادث
update public.departments set allows_urgent = true where slug = 'car_maintenance';

-- ===== الرسائل العاجلة =====
-- مثال: وفاة قريب للمندوب (الموارد البشرية)، أو حادث (صيانة السيارات)
alter table public.complaints add column urgent boolean not null default false;
create index on public.complaints (urgent) where urgent;

create or replace function public.submit_complaint(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h json; v_ip text; r record; v_assign bigint;
  v_dept text := p->>'department';
  v_name text := regexp_replace(trim(coalesce(p->>'full_name', '')), '\s+', ' ', 'g');
  v_phone text := coalesce(p->>'phone', '');
  v_msg text := trim(coalesce(p->>'message', ''));
  v_urgent boolean;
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
  -- عاجلة: بس في الأقسام المسموح لها
  v_urgent := coalesce(p->>'urgent', '') = 'true' and (select allows_urgent from departments where slug = v_dept);

  if (select count(*) from department_staff where department = v_dept and display_name is not null) >= 2 then
    if coalesce(p->>'assigned_to', '') !~ '^[0-9]{1,12}$' then raise exception 'INVALID:assigned_to'; end if;
    v_assign := (p->>'assigned_to')::bigint;
    if not exists (select 1 from department_staff where id = v_assign and department = v_dept and display_name is not null)
      then raise exception 'INVALID:assigned_to'; end if;
  end if;

  insert into complaints (department, kind, full_name, phone, message, assigned_to, urgent)
  values (v_dept, p->>'kind', v_name, v_phone, v_msg, v_assign, v_urgent)
  returning ref_no, track_code into r;
  return jsonb_build_object('ref', r.ref_no, 'code', r.track_code);
end $$;

-- ===== المتجر: شنط وخوذ الشركة =====
-- المدير الأساسي (is_owner) هو اللي يضيف المنتجات ويستقبل الطلبات ويقفلها
create table public.store_products (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  description text check (description is null or char_length(description) <= 1000),
  price numeric(10, 2) not null check (price >= 0 and price <= 100000),
  image text check (image is null or image ~ '^products/[A-Za-z0-9._-]{1,120}$'),
  active boolean not null default true,
  sort int not null default 0
);

create table public.store_orders (
  id uuid primary key default gen_random_uuid(),
  ref_no bigint generated always as identity,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  product_id bigint references public.store_products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10, 2) not null,
  quantity int not null check (quantity between 1 and 20),
  full_name text not null check (char_length(full_name) between 3 and 100),
  whatsapp text not null check (whatsapp ~ '^[1-9][0-9]{9,14}$'),
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'new' check (status in ('new', 'sold', 'cancelled')),
  paid_amount numeric(10, 2) check (paid_amount is null or paid_amount >= 0),
  payment_method text check (payment_method is null or payment_method in ('cash', 'transfer')),
  proof_path text check (proof_path is null or proof_path ~ '^proofs/[A-Za-z0-9._-]{1,120}$'),
  closed_at timestamptz,
  closed_by uuid references auth.users(id) on delete set null,
  -- البيع لازم يكون معاه المبلغ وطريقة الدفع، والتحويل لازم معاه صورة التحويل
  constraint sold_needs_payment check (status <> 'sold' or (paid_amount is not null and payment_method is not null
    and (payment_method = 'cash' or proof_path is not null)))
);
create index on public.store_orders (created_at desc);

create table public.store_attempts (ip text not null, at timestamptz not null default now());
create index store_attempts_ip_at on public.store_attempts (ip, at);

alter table public.store_products enable row level security;
alter table public.store_orders enable row level security;
alter table public.store_attempts enable row level security;
revoke all on public.store_products, public.store_orders, public.store_attempts from anon, authenticated;
grant select on public.store_products to anon, authenticated;
grant insert, update, delete on public.store_products to authenticated;
grant select, delete on public.store_orders to authenticated;
grant update (status, paid_amount, payment_method, proof_path) on public.store_orders to authenticated;

create policy products_read_anon on public.store_products for select to anon using (active);
create policy products_read on public.store_products for select to authenticated using (active or public.is_owner());
create policy products_add on public.store_products for insert to authenticated with check (public.is_owner());
create policy products_edit on public.store_products for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy products_del on public.store_products for delete to authenticated using (public.is_owner());
create policy orders_read on public.store_orders for select to authenticated using (public.is_owner());
create policy orders_edit on public.store_orders for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy orders_del on public.store_orders for delete to authenticated using (public.is_owner());

-- قفل الطلب: يتسجل مين قفله ومتى. الطلب الملغي أو المفتوح ما يحتفظش ببيانات دفع
create function public.store_orders_guard() returns trigger language plpgsql as $$
begin
  if new.status = 'new' then
    new.paid_amount := null; new.payment_method := null; new.proof_path := null; new.closed_at := null; new.closed_by := null;
  elsif new.status is distinct from old.status then
    new.closed_at := now(); new.closed_by := auth.uid();
  end if;
  if new.status = 'cancelled' then new.paid_amount := null; new.payment_method := null; new.proof_path := null; end if;
  if new.payment_method = 'cash' then new.proof_path := null; end if;
  new.updated_at := now();
  return new;
end $$;
create trigger store_orders_guard before update on public.store_orders
  for each row execute function public.store_orders_guard();

-- طلب شراء من الموقع: الاسم + رقم الواتساب (أرقام فقط) + الكمية
create function public.place_store_order(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h json; v_ip text; pr record; r record;
  v_name text := regexp_replace(trim(coalesce(p->>'full_name', '')), '\s+', ' ', 'g');
  v_wa text := coalesce(p->>'whatsapp', '');
  v_qty text := coalesce(p->>'quantity', '');
  v_note text := nullif(trim(coalesce(p->>'note', '')), '');
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if (select count(*) from store_attempts where ip = v_ip and at > now() - interval '1 hour') >= 10
     or (select count(*) from store_attempts where at > now() - interval '1 hour') >= 300
    then raise exception 'RATE_LIMIT'; end if;
  insert into store_attempts (ip) values (v_ip);
  delete from store_attempts where at < now() - interval '1 day';

  if coalesce(p->>'product_id', '') !~ '^[0-9]{1,12}$' then raise exception 'INVALID:product'; end if;
  select id, name, price into pr from store_products where id = (p->>'product_id')::bigint and active;
  if not found then raise exception 'INVALID:product'; end if;
  if char_length(v_name) not between 3 and 100 or public.bad_text(v_name) then raise exception 'INVALID:full_name'; end if;
  -- أرقام فقط. الرقم السعودي 05XXXXXXXX يتحول لصيغة واتساب الدولية
  if v_wa !~ '^[0-9]+$' then raise exception 'INVALID:whatsapp'; end if;
  if v_wa ~ '^(00)' then v_wa := substr(v_wa, 3); end if;
  if v_wa ~ '^(966|0)?5[0-9]{8}$' then v_wa := '966' || right(v_wa, 9); end if;
  if v_wa !~ '^[1-9][0-9]{9,14}$' then raise exception 'INVALID:whatsapp'; end if;
  if v_qty !~ '^[0-9]{1,2}$' or v_qty::int not between 1 and 20 then raise exception 'INVALID:quantity'; end if;
  if v_note is not null and (char_length(v_note) > 500 or v_note ~ '[<>]' or regexp_replace(v_note, '[\n\r\t]', '', 'g') ~ '[[:cntrl:]]')
    then raise exception 'INVALID:note'; end if;

  insert into store_orders (product_id, product_name, unit_price, quantity, full_name, whatsapp, note)
  values (pr.id, pr.name, pr.price, v_qty::int, v_name, v_wa, v_note)
  returning ref_no into r;
  return jsonb_build_object('ref', r.ref_no);
end $$;

revoke execute on function public.store_orders_guard(), public.place_store_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_store_order(jsonb) to anon, authenticated;

-- صور المنتجات (عامة، يرفعها المدير الأساسي) وصور التحويلات (خاصة بالمدير الأساسي)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('store', 'store', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('store-proofs', 'store-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;
create policy store_img_add on storage.objects for insert to authenticated
  with check (bucket_id = 'store' and public.is_owner());
create policy store_img_del on storage.objects for delete to authenticated
  using (bucket_id = 'store' and public.is_owner());
create policy store_proof_add on storage.objects for insert to authenticated
  with check (bucket_id = 'store-proofs' and public.is_owner());
create policy store_proof_read on storage.objects for select to authenticated
  using (bucket_id = 'store-proofs' and public.is_owner());
create policy store_proof_del on storage.objects for delete to authenticated
  using (bucket_id = 'store-proofs' and public.is_owner());

commit;
