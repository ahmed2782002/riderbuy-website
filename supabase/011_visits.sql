-- عداد زيارات الموقع: كل فتحة صفحة بتتسجل بدون IP أو أي بيانات شخصية (رقم عشوائي للمتصفح بس).
-- الأرقام بتظهر للمدير الأساسي بس (is_owner) في تبويب "الزيارات" في اللوحة. شغّله مرة واحدة بعد 010.
begin;

create table public.page_visits (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  page text not null,
  device text not null check (device in ('mobile', 'desktop')),
  visitor uuid not null
);
create index on public.page_visits (at);
create index on public.page_visits (visitor, at);
-- مفيش policies: محدش يقرأ أو يكتب في الجدول مباشرة، بس من خلال الدالتين تحت
alter table public.page_visits enable row level security;
revoke all on public.page_visits from anon, authenticated;

-- تسجيل زيارة (أي زائر). نفس المتصفح ونفس الصفحة خلال 30 دقيقة = زيارة واحدة، فتحديث الصفحة مش بيتحسب تاني
create function public.log_visit(p jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_page text := p->>'page';
  v_device text := case when p->>'device' = 'mobile' then 'mobile' else 'desktop' end;
  v_visitor uuid;
begin
  if coalesce(v_page, '') not in ('index', 'jobs', 'register', 'track', 'complaints', 'store', 'about', 'privacy', '404') then return false; end if;
  if coalesce(p->>'visitor', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  v_visitor := (p->>'visitor')::uuid;
  if exists (select 1 from page_visits where visitor = v_visitor and page = v_page and at > now() - interval '30 minutes') then return false; end if;
  -- حماية من الإغراق: متصفح واحد بحد أقصى 60 زيارة في الساعة، والموقع كله 5000 في الساعة
  if (select count(*) from page_visits where visitor = v_visitor and at > now() - interval '1 hour') >= 60
     or (select count(*) from page_visits where at > now() - interval '1 hour') >= 5000 then return false; end if;
  insert into page_visits (page, device, visitor) values (v_page, v_device, v_visitor);
  -- تنظيف: الزيارات الأقدم من 400 يوم
  if random() < 0.002 then delete from page_visits where at < now() - interval '400 days'; end if;
  return true;
end $$;

-- تقرير الزيارات (بتوقيت السعودية): للمدير الأساسي بس
create function public.visits_report() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  d0 date := (now() at time zone 'Asia/Riyadh')::date;
  t0 timestamptz := d0::timestamp at time zone 'Asia/Riyadh';
  m0 timestamptz := t0 - interval '29 days';
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'today', (select jsonb_build_object('visits', count(*), 'visitors', count(distinct visitor)) from page_visits where at >= t0),
    'week', (select jsonb_build_object('visits', count(*), 'visitors', count(distinct visitor)) from page_visits where at >= t0 - interval '6 days'),
    'month', (select jsonb_build_object('visits', count(*), 'visitors', count(distinct visitor)) from page_visits where at >= m0),
    'total', (select count(*) from page_visits),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day::date, 'visits', coalesce(v.n, 0)) order by d.day), '[]')
      from generate_series(d0 - 29, d0, interval '1 day') as d(day)
      left join (select (at at time zone 'Asia/Riyadh')::date as day, count(*) n from page_visits where at >= m0 group by 1) v on v.day = d.day::date),
    'pages', (select coalesce(jsonb_agg(jsonb_build_object('page', page, 'visits', n) order by n desc), '[]')
      from (select page, count(*) n from page_visits where at >= m0 group by page) x),
    'devices', (select coalesce(jsonb_object_agg(device, n), '{}')
      from (select device, count(*) n from page_visits where at >= m0 group by device) x)
  );
end $$;

revoke execute on function public.log_visit(jsonb), public.visits_report() from public, anon, authenticated;
grant execute on function public.log_visit(jsonb) to anon, authenticated;
grant execute on function public.visits_report() to authenticated;

commit;
