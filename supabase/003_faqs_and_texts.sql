-- الأسئلة الشائعة + نصوص الموقع القابلة للتعديل من لوحة الإدارة. شغّله مرة واحدة بعد 002.
begin;

create table public.faqs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  sort int not null default 0,
  active boolean not null default true,
  question jsonb not null check (char_length(question->>'ar') between 2 and 300),
  answer jsonb not null default '{}'::jsonb
);
alter table public.faqs enable row level security;
grant select on public.faqs to anon, authenticated;
grant insert, update, delete on public.faqs to authenticated;
create policy faqs_read_public on public.faqs for select to anon using (active);
create policy faqs_read_auth on public.faqs for select to authenticated using (active or public.is_admin());
create policy faqs_insert on public.faqs for insert to authenticated with check (public.is_admin());
create policy faqs_update on public.faqs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy faqs_delete on public.faqs for delete to authenticated using (public.is_admin());

-- نصوص معدّلة فقط؛ أي نص غير موجود هنا يظهر بنصه الأصلي
create table public.site_texts (
  key text primary key check (key ~ '^[a-zA-Z0-9_.]{1,60}$'),
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_texts enable row level security;
grant select on public.site_texts to anon, authenticated;
grant insert, update, delete on public.site_texts to authenticated;
create policy texts_read on public.site_texts for select to anon, authenticated using (true);
create policy texts_insert on public.site_texts for insert to authenticated with check (public.is_admin());
create policy texts_update on public.site_texts for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy texts_delete on public.site_texts for delete to authenticated using (public.is_admin());

insert into public.faqs (sort, question, answer) values
  (1, '{"ar":"من يمكنه التسجيل؟","en":"Who can register?","hi":"कौन पंजीकरण कर सकता है?","ur":"کون رجسٹر کر سکتا ہے؟"}'::jsonb, '{"ar":"من بلغ 18 سنة فأكثر، من السعوديين أو المقيمين. تتم مراجعة أهلية كل طلب على حدة.","en":"Anyone aged 18 or over, Saudi citizens or residents. Each application is reviewed individually.","hi":"18 वर्ष या उससे अधिक उम्र का कोई भी सऊदी नागरिक या निवासी। हर आवेदन की अलग से समीक्षा होती है।","ur":"18 سال یا اس سے زیادہ عمر کا کوئی بھی سعودی شہری یا مقیم۔ ہر درخواست کا الگ سے جائزہ لیا جاتا ہے۔"}'::jsonb),
  (2, '{"ar":"هل يشترط امتلاك سيارة؟","en":"Do I need a car?","hi":"क्या कार होना ज़रूरी है?","ur":"کیا گاڑی ہونا ضروری ہے؟"}'::jsonb, '{"ar":"يمكنك إرسال الطلب سواء كنت تمتلك سيارة أم لا، ويتوقف القبول على الفرص المتاحة.","en":"You can apply whether or not you own a car; acceptance depends on available openings.","hi":"कार हो या न हो, आप आवेदन कर सकते हैं; चयन उपलब्ध मौकों पर निर्भर है।","ur":"گاڑی ہو یا نہ ہو، آپ درخواست دے سکتے ہیں؛ قبولیت دستیاب مواقع پر منحصر ہے۔"}'::jsonb),
  (3, '{"ar":"ما المستندات المطلوبة؟","en":"What documents are required?","hi":"कौन से दस्तावेज़ चाहिए?","ur":"کون سی دستاویزات درکار ہیں؟"}'::jsonb, '{"ar":"صورة الهوية أو الإقامة (الوجهين) وصورة شخصية، إضافة إلى رخصة القيادة (الوجهين) إن كانت لديك، واستمارة السيارة (الوجهين) إن كنت تمتلك سيارة.","en":"Your ID or Iqama (front and back) and a personal photo, plus your driving licence (front and back) if you have one and the vehicle registration (front and back) if you own a car.","hi":"आईडी या इक़ामा (आगे और पीछे) और आपकी फ़ोटो, साथ में ड्राइविंग लाइसेंस (आगे और पीछे, अगर है) और वाहन पंजीकरण (आगे और पीछे, अगर कार है)।","ur":"شناختی کارڈ یا اقامہ (آگے اور پیچھے) اور آپ کی تصویر، ساتھ میں ڈرائیونگ لائسنس (آگے اور پیچھے، اگر ہے) اور گاڑی کی رجسٹریشن (آگے اور پیچھے، اگر گاڑی ہے)۔"}'::jsonb),
  (4, '{"ar":"ما الصيغ والأحجام المقبولة؟","en":"Which file types and sizes are accepted?","hi":"कौन से फ़ाइल प्रकार और साइज़ मान्य हैं?","ur":"کون سی فائل اقسام اور سائز قابلِ قبول ہیں؟"}'::jsonb, '{"ar":"PDF أو JPG أو PNG. الصور تُضغط تلقائيًا، وملفات PDF بحد أقصى 5 ميجابايت.","en":"PDF, JPG or PNG. Photos are compressed automatically; PDFs can be up to 5 MB.","hi":"PDF, JPG या PNG। फ़ोटो अपने आप कंप्रेस होती हैं; PDF अधिकतम 5 MB।","ur":"PDF، JPG یا PNG۔ تصاویر خود بخود کمپریس ہوتی ہیں؛ PDF زیادہ سے زیادہ 5 MB۔"}'::jsonb),
  (5, '{"ar":"متى يتم الرد على طلبي؟","en":"When will I hear back?","hi":"मुझे जवाब कब मिलेगा?","ur":"مجھے جواب کب ملے گا؟"}'::jsonb, '{"ar":"نتواصل معك بعد مراجعة بياناتك.","en":"We will contact you once your details have been reviewed.","hi":"आपकी जानकारी की समीक्षा के बाद हम आपसे संपर्क करेंगे।","ur":"آپ کی معلومات کے جائزے کے بعد ہم آپ سے رابطہ کریں گے۔"}'::jsonb),
  (6, '{"ar":"هل يمكنني إرسال أكثر من طلب؟","en":"Can I submit more than one application?","hi":"क्या मैं एक से ज़्यादा आवेदन भेज सकता हूं?","ur":"کیا میں ایک سے زیادہ درخواستیں بھیج سکتا ہوں؟"}'::jsonb, '{"ar":"لا يُقبل طلب جديد بنفس رقم الجوال ما دام طلبك السابق جديدًا أو قيد المراجعة أو معتمدًا.","en":"No. A new application with the same mobile number is not accepted while your previous one is new, under review or approved.","hi":"नहीं। जब तक आपका पिछला आवेदन नया, समीक्षा में या स्वीकृत है, उसी मोबाइल नंबर से नया आवेदन स्वीकार नहीं होगा।","ur":"نہیں۔ جب تک آپ کی پچھلی درخواست نئی، زیرِ جائزہ یا منظور شدہ ہے، اسی موبائل نمبر سے نئی درخواست قبول نہیں ہوگی۔"}'::jsonb);

commit;
