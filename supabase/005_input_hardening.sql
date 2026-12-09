-- حماية خانات الطلب من الأكواد البرمجية (XSS / حقن). شغّله مرة واحدة بعد 004.
-- الخانات النصية لا تقبل رموزًا مثل < > { } ; = $ ` \ إلخ، حتى لو تم تجاوز الموقع وإرسال الطلب مباشرة للخادم.
-- ملاحظة: كل الاستعلامات في المشروع تمر عبر Supabase بمتغيرات منفصلة (لا يوجد SQL ديناميكي)، فلا يوجد SQL injection؛
-- هذه طبقة حماية إضافية للبيانات نفسها. الفحص على الطلبات الجديدة فقط، فلا يمنع تعديل حالة الطلبات القديمة.
begin;

-- true لو النص فيه رمز ممنوع أو حرف تحكم. allowed = رموز مسموحة استثناءً لهذه الخانة
create or replace function public.bad_text(s text, allowed text default '') returns boolean
language sql immutable as $$
  select s is not null and (
    s ~ '[[:cntrl:]]'
    or translate(s, translate('<>"`{}[]\;=$%&|^*+@#~:!?()''/0123456789', allowed, ''), '') <> s)
$$;

create or replace function public.check_application_text() returns trigger language plpgsql as $$
begin
  if public.bad_text(new.full_name) then raise exception 'INVALID:full_name'; end if;          -- حروف ومسافات و . - فقط
  if public.bad_text(new.car_type, '0123456789/') then raise exception 'INVALID:car_type'; end if; -- + أرقام و /
  if public.bad_text(new.nationality) then raise exception 'INVALID:nationality'; end if;
  if public.bad_text(new.city) then raise exception 'INVALID:city'; end if;
  return new;
end $$;
drop trigger if exists applications_text_check on public.applications;
create trigger applications_text_check before insert on public.applications
  for each row execute function public.check_application_text();

-- المدن تُدار من لوحة الإدارة: نفس القيود على قائمة المدن
create or replace function public.check_settings() returns trigger language plpgsql as $$
declare c text;
begin
  for c in select jsonb_array_elements_text(coalesce(new.data->'cities', '[]'::jsonb)) loop
    if public.bad_text(c) or char_length(c) not between 2 and 50 then raise exception 'INVALID:city'; end if;
  end loop;
  return new;
end $$;
drop trigger if exists site_settings_check on public.site_settings;
create trigger site_settings_check before update on public.site_settings
  for each row execute function public.check_settings();

revoke execute on function public.check_application_text(), public.check_settings() from public, anon, authenticated;

commit;

-- اختبار سريع بعد التشغيل (يجب أن يرجع: true | false | false)
-- select public.bad_text('<script>'), public.bad_text('محمد أحمد'), public.bad_text('Camry 2020', '0123456789/');
