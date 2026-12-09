-- صفحة "تابع طلبك": البحث برقم الجوال + كود المتابعة فقط (تم إلغاء البحث بتاريخ الميلاد). شغّله مرة واحدة بعد 005.
-- الخادم يرفض أي رقم جوال فيه حروف أو رموز، وأي كود ليس 8 خانات (0-9 / A-F)، حتى لو أُرسل الطلب مباشرة بدون الموقع.
begin;

drop function if exists public.track_application(text, text, date);

create function public.track_application(p_phone text, p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h json; v_ip text; v_phone text; v_code text; r record;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'unknown');
  if (select count(*) from track_attempts where ip = v_ip and at > now() - interval '1 hour') >= 30
    then raise exception 'RATE_LIMIT'; end if;
  insert into track_attempts (ip) values (v_ip);
  delete from track_attempts where at < now() - interval '1 day';

  -- رقم الجوال: أرقام فقط (بعد +966 التي يضيفها الموقع)، بصيغة 05XXXXXXXX أو 5XXXXXXXX أو 9665XXXXXXXX
  v_phone := coalesce(p_phone, '');
  if v_phone ~ '^\+9665[0-9]{8}$' then null;
  elsif v_phone ~ '^(966|0)?5[0-9]{8}$' then v_phone := '+966' || right(v_phone, 9);
  else raise exception 'INVALID:phone';
  end if;

  v_code := upper(coalesce(p_code, ''));
  if v_code !~ '^[0-9A-F]{8}$' then raise exception 'INVALID:code'; end if;

  select ref_no, status, created_at, updated_at, split_part(full_name, ' ', 1) as first_name into r
  from applications
  where phone = v_phone and track_code = v_code
  order by created_at desc limit 1;
  if not found then return null; end if;
  return jsonb_build_object('ref', r.ref_no, 'status', r.status, 'name', r.first_name,
    'created_at', r.created_at, 'updated_at', r.updated_at);
end $$;

revoke execute on function public.track_application(text, text) from public;
grant execute on function public.track_application(text, text) to anon, authenticated;

commit;
