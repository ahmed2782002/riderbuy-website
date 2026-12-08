// الترجمات: كل مفتاح = [عربي, English, हिन्दी, اردو]
(() => {
  const LANGS = {
    ar: { name: 'العربية', dir: 'rtl' },
    en: { name: 'English', dir: 'ltr' },
    hi: { name: 'हिन्दी', dir: 'ltr' },
    ur: { name: 'اردو', dir: 'rtl' }
  };
  const ORDER = ['ar', 'en', 'hi', 'ur'];
  const D = {
    'brand': ['رايدر باي', 'Rider Buy', 'राइडर बाय', 'رائیڈر بائے'],
    'brand.full': ['رايدر باي Rider Buy', 'Rider Buy', 'Rider Buy राइडर बाय', 'Rider Buy رائیڈر بائے'],
    'nav.home': ['الرئيسية', 'Home', 'होम', 'ہوم'],
    'nav.jobs': ['الوظائف', 'Jobs', 'नौकरियां', 'ملازمتیں'],
    'nav.register': ['التسجيل', 'Register', 'रजिस्टर करें', 'رجسٹریشن'],
    'nav.about': ['عن رايدر باي', 'About us', 'हमारे बारे में', 'ہمارے بارے میں'],
    'nav.contact': ['تواصل معنا', 'Contact', 'संपर्क करें', 'رابطہ کریں'],
    'cta.btn': ['سجل الآن', 'Apply now', 'अभी आवेदन करें', 'ابھی درخواست دیں'],
    'menu': ['فتح القائمة', 'Open menu', 'मेनू खोलें', 'مینو کھولیں'],
    'lang': ['اللغة', 'Language', 'भाषा', 'زبان'],
    'footer.tag': ['منصة استقبال وتسجيل مناديب توصيل الطلبات في المملكة العربية السعودية.', 'A platform for recruiting and registering delivery drivers in Saudi Arabia.', 'सऊदी अरब में डिलीवरी ड्राइवरों की भर्ती और पंजीकरण के लिए एक प्लेटफ़ॉर्म।', 'سعودی عرب میں ڈیلیوری ڈرائیوروں کی بھرتی اور رجسٹریشن کا پلیٹ فارم۔'],
    'footer.links': ['روابط', 'Links', 'लिंक', 'لنکس'],
    'footer.contact': ['تواصل معنا', 'Contact us', 'संपर्क करें', 'رابطہ'],
    'footer.privacy': ['سياسة الخصوصية وشروط التسجيل', 'Privacy policy & registration terms', 'गोपनीयता नीति और पंजीकरण की शर्तें', 'رازداری کی پالیسی اور رجسٹریشن کی شرائط'],
    'footer.rights': ['جميع الحقوق محفوظة', 'All rights reserved', 'सर्वाधिकार सुरक्षित', 'جملہ حقوق محفوظ ہیں'],
    'contact.empty': ['ستتوفر بيانات التواصل قريبًا.', 'Contact details will be available soon.', 'संपर्क विवरण जल्द ही उपलब्ध होंगे।', 'رابطے کی تفصیلات جلد دستیاب ہوں گی۔'],
    'contact.phone': ['خدمة العملاء', 'Customer service', 'ग्राहक सेवा', 'کسٹمر سروس'],
    'contact.email': ['البريد الإلكتروني', 'Email', 'ईमेल', 'ای میل'],
    'contact.address': ['موقع الشركة', 'Address', 'पता', 'پتہ'],

    'hero.badge': ['التسجيل مفتوح الآن', 'Registration is open', 'पंजीकरण अभी खुला है', 'رجسٹریشن اب کھلی ہے'],
    'hero.t1': ['ابدأ رحلتك مع', 'Start your journey with', 'राइडर बाय के साथ', 'رائیڈر بائے کے ساتھ'],
    'hero.t2': ['رايدر باي', 'Rider Buy', 'अपनी यात्रा शुरू करें', 'اپنا سفر شروع کریں'],
    'hero.sub': ['انضم إلى فريق مناديب التوصيل، وابدأ فرصتك في العمل بمجال توصيل الطلبات', 'Join our team of delivery drivers and start your career in order delivery.', 'हमारी डिलीवरी ड्राइवरों की टीम से जुड़ें और ऑर्डर डिलीवरी में अपना काम शुरू करें।', 'ہماری ڈیلیوری ڈرائیوروں کی ٹیم میں شامل ہوں اور آرڈر ڈیلیوری میں اپنا کام شروع کریں۔'],
    'hero.browse': ['استعرض الوظائف', 'Browse jobs', 'नौकरियां देखें', 'ملازمتیں دیکھیں'],
    'hero.alt': ['مندوب توصيل يحمل حقيبة توصيل وطردًا', 'A delivery driver carrying a delivery bag and a parcel', 'डिलीवरी बैग और पार्सल लिए एक डिलीवरी ड्राइवर', 'ڈیلیوری بیگ اور پارسل اٹھائے ایک ڈیلیوری ڈرائیور'],
    'stat.cities': ['مدينة متاحة', 'cities available', 'शहर उपलब्ध', 'شہر دستیاب'],
    'stat.steps': ['خطوات بسيطة', 'simple steps', 'आसान चरण', 'آسان مراحل'],
    'stat.online': ['تسجيل إلكتروني', 'online registration', 'ऑनलाइन पंजीकरण', 'آن لائن رجسٹریشن'],

    'feat.title': ['مميزات العمل والتسجيل', 'Why join us', 'हमसे क्यों जुड़ें', 'ہمارے ساتھ کیوں شامل ہوں'],
    'feat.sub': ['كل ما تحتاجه لتبدأ بسهولة', 'Everything you need to get started easily', 'आसानी से शुरू करने के लिए सब कुछ', 'آسانی سے شروع کرنے کے لیے سب کچھ'],
    'f1t': ['تسجيل إلكتروني كامل', 'Fully online registration', 'पूरी तरह ऑनलाइन पंजीकरण', 'مکمل آن لائن رجسٹریشن'],
    'f1d': ['قدّم طلبك وارفع مستنداتك من جوالك دون زيارة أي مكتب.', 'Apply and upload your documents from your phone, without visiting any office.', 'अपने फ़ोन से आवेदन करें और दस्तावेज़ अपलोड करें, किसी दफ़्तर जाने की ज़रूरत नहीं।', 'اپنے فون سے درخواست دیں اور دستاویزات اپ لوڈ کریں، کسی دفتر جانے کی ضرورت نہیں۔'],
    'f2t': ['فرص في عدة مدن', 'Jobs in many cities', 'कई शहरों में मौके', 'کئی شہروں میں مواقع'],
    'f2d': ['اختر المدينة التي ترغب بالعمل فيها عند التسجيل.', 'Choose the city you want to work in when you register.', 'पंजीकरण के समय वह शहर चुनें जहां आप काम करना चाहते हैं।', 'رجسٹریشن کے وقت وہ شہر منتخب کریں جہاں آپ کام کرنا چاہتے ہیں۔'],
    'f3t': ['مراجعة منظمة لطلبك', 'Organized review', 'व्यवस्थित समीक्षा', 'منظم جائزہ'],
    'f3d': ['يراجع فريقنا بياناتك ويتواصل معك بعد المراجعة.', 'Our team reviews your details and contacts you afterwards.', 'हमारी टीम आपके विवरण की समीक्षा करके आपसे संपर्क करती है।', 'ہماری ٹیم آپ کی تفصیلات کا جائزہ لے کر آپ سے رابطہ کرتی ہے۔'],
    'f4t': ['بياناتك محمية', 'Your data is protected', 'आपका डेटा सुरक्षित है', 'آپ کا ڈیٹا محفوظ ہے'],
    'f4d': ['مستنداتك محفوظة في تخزين خاص لا يطّلع عليه إلا المخولون من الإدارة.', 'Your documents are kept in private storage that only authorized staff can access.', 'आपके दस्तावेज़ निजी स्टोरेज में रखे जाते हैं, जिन्हें केवल अधिकृत स्टाफ़ देख सकता है।', 'آپ کی دستاویزات نجی اسٹوریج میں رکھی جاتی ہیں جنہیں صرف مجاز عملہ دیکھ سکتا ہے۔'],
    'steps.title': ['خطوات التسجيل', 'How to register', 'पंजीकरण कैसे करें', 'رجسٹریشن کا طریقہ'],
    'steps.sub': ['أربع خطوات فقط تفصلك عن البداية', 'Just four steps to get started', 'शुरू करने के लिए बस चार चरण', 'شروع کرنے کے لیے صرف چار مراحل'],
    's1t': ['عبّئ النموذج', 'Fill in the form', 'फ़ॉर्म भरें', 'فارم پُر کریں'],
    's1d': ['أدخل بياناتك الشخصية وبيانات العمل.', 'Enter your personal and work details.', 'अपनी व्यक्तिगत और काम की जानकारी दर्ज करें।', 'اپنی ذاتی اور کام کی معلومات درج کریں۔'],
    's2t': ['ارفع المستندات', 'Upload documents', 'दस्तावेज़ अपलोड करें', 'دستاویزات اپ لوڈ کریں'],
    's2d': ['الهوية أو الإقامة، والرخصة، والاستمارة، وصورتك الشخصية.', 'ID or Iqama, driving licence, vehicle registration and a personal photo.', 'आईडी या इक़ामा, ड्राइविंग लाइसेंस, वाहन पंजीकरण और आपकी फ़ोटो।', 'شناختی کارڈ یا اقامہ، ڈرائیونگ لائسنس، گاڑی کی رجسٹریشن اور آپ کی تصویر۔'],
    's3t': ['مراجعة الطلب', 'Review', 'समीक्षा', 'جائزہ'],
    's3d': ['نراجع بياناتك، وقد نطلب منك استكمالها.', 'We review your details and may ask you to complete them.', 'हम आपकी जानकारी की समीक्षा करते हैं और ज़रूरत हो तो और जानकारी मांग सकते हैं।', 'ہم آپ کی معلومات کا جائزہ لیتے ہیں اور ضرورت ہو تو مزید معلومات مانگ سکتے ہیں۔'],
    's4t': ['التواصل معك', 'We contact you', 'हम आपसे संपर्क करेंगे', 'ہم آپ سے رابطہ کریں گے'],
    's4d': ['نتواصل معك بعد المراجعة بنتيجة طلبك.', 'We contact you with the result after the review.', 'समीक्षा के बाद हम आपको नतीजा बताएंगे।', 'جائزے کے بعد ہم آپ کو نتیجہ بتائیں گے۔'],
    'cities.title': ['المدن المتاحة للتوظيف', 'Cities we are hiring in', 'जिन शहरों में भर्ती है', 'جن شہروں میں بھرتی ہو رہی ہے'],
    'faq.title': ['الأسئلة الشائعة', 'Frequently asked questions', 'अक्सर पूछे जाने वाले सवाल', 'اکثر پوچھے جانے والے سوالات'],
    'q1': ['من يمكنه التسجيل؟', 'Who can register?', 'कौन पंजीकरण कर सकता है?', 'کون رجسٹر کر سکتا ہے؟'],
    'a1': ['من بلغ 18 سنة فأكثر، من السعوديين أو المقيمين. تتم مراجعة أهلية كل طلب على حدة.', 'Anyone aged 18 or over, Saudi citizens or residents. Each application is reviewed individually.', '18 वर्ष या उससे अधिक उम्र का कोई भी सऊदी नागरिक या निवासी। हर आवेदन की अलग से समीक्षा होती है।', '18 سال یا اس سے زیادہ عمر کا کوئی بھی سعودی شہری یا مقیم۔ ہر درخواست کا الگ سے جائزہ لیا جاتا ہے۔'],
    'q2': ['هل يشترط امتلاك سيارة؟', 'Do I need a car?', 'क्या कार होना ज़रूरी है?', 'کیا گاڑی ہونا ضروری ہے؟'],
    'a2': ['يمكنك إرسال الطلب سواء كنت تمتلك سيارة أم لا، ويتوقف القبول على الفرص المتاحة.', 'You can apply whether or not you own a car; acceptance depends on available openings.', 'कार हो या न हो, आप आवेदन कर सकते हैं; चयन उपलब्ध मौकों पर निर्भर है।', 'گاڑی ہو یا نہ ہو، آپ درخواست دے سکتے ہیں؛ قبولیت دستیاب مواقع پر منحصر ہے۔'],
    'q3': ['ما المستندات المطلوبة؟', 'What documents are required?', 'कौन से दस्तावेज़ चाहिए?', 'کون سی دستاویزات درکار ہیں؟'],
    'a3': ['صورة الهوية أو الإقامة (الوجهين) وصورة شخصية، إضافة إلى رخصة القيادة (الوجهين) إن كانت لديك، واستمارة السيارة (الوجهين) إن كنت تمتلك سيارة.', 'Your ID or Iqama (front and back) and a personal photo, plus your driving licence (front and back) if you have one and the vehicle registration (front and back) if you own a car.', 'आईडी या इक़ामा (आगे और पीछे) और आपकी फ़ोटो, साथ में ड्राइविंग लाइसेंस (आगे और पीछे, अगर है) और वाहन पंजीकरण (आगे और पीछे, अगर कार है)।', 'شناختی کارڈ یا اقامہ (آگے اور پیچھے) اور آپ کی تصویر، ساتھ میں ڈرائیونگ لائسنس (آگے اور پیچھے، اگر ہے) اور گاڑی کی رجسٹریشن (آگے اور پیچھے، اگر گاڑی ہے)۔'],
    'q4': ['ما الصيغ والأحجام المقبولة؟', 'Which file types and sizes are accepted?', 'कौन से फ़ाइल प्रकार और साइज़ मान्य हैं?', 'کون سی فائل اقسام اور سائز قابلِ قبول ہیں؟'],
    'a4': ['PDF أو JPG أو PNG. الصور تُضغط تلقائيًا، وملفات PDF بحد أقصى 5 ميجابايت.', 'PDF, JPG or PNG. Photos are compressed automatically; PDFs can be up to 5 MB.', 'PDF, JPG या PNG। फ़ोटो अपने आप कंप्रेस होती हैं; PDF अधिकतम 5 MB।', 'PDF، JPG یا PNG۔ تصاویر خود بخود کمپریس ہوتی ہیں؛ PDF زیادہ سے زیادہ 5 MB۔'],
    'q5': ['متى يتم الرد على طلبي؟', 'When will I hear back?', 'मुझे जवाब कब मिलेगा?', 'مجھے جواب کب ملے گا؟'],
    'a5': ['نتواصل معك بعد مراجعة بياناتك.', 'We will contact you once your details have been reviewed.', 'आपकी जानकारी की समीक्षा के बाद हम आपसे संपर्क करेंगे।', 'آپ کی معلومات کے جائزے کے بعد ہم آپ سے رابطہ کریں گے۔'],
    'q6': ['هل يمكنني إرسال أكثر من طلب؟', 'Can I submit more than one application?', 'क्या मैं एक से ज़्यादा आवेदन भेज सकता हूं?', 'کیا میں ایک سے زیادہ درخواستیں بھیج سکتا ہوں؟'],
    'a6': ['لا يُقبل طلب جديد بنفس رقم الجوال ما دام طلبك السابق جديدًا أو قيد المراجعة أو معتمدًا.', 'No. A new application with the same mobile number is not accepted while your previous one is new, under review or approved.', 'नहीं। जब तक आपका पिछला आवेदन नया, समीक्षा में या स्वीकृत है, उसी मोबाइल नंबर से नया आवेदन स्वीकार नहीं होगा।', 'نہیں۔ جب تک آپ کی پچھلی درخواست نئی، زیرِ جائزہ یا منظور شدہ ہے، اسی موبائل نمبر سے نئی درخواست قبول نہیں ہوگی۔'],
    'follow.title': ['تابعنا', 'Follow us', 'हमें फ़ॉलो करें', 'ہمیں فالو کریں'],
    'follow.empty': ['ستتوفر حسابات التواصل قريبًا.', 'Our social accounts will be available soon.', 'हमारे सोशल अकाउंट जल्द उपलब्ध होंगे।', 'ہمارے سوشل اکاؤنٹس جلد دستیاب ہوں گے۔'],
    'cta.title': ['جاهز للانطلاق؟', 'Ready to get started?', 'शुरू करने के लिए तैयार?', 'شروع کرنے کے لیے تیار ہیں؟'],
    'cta.sub': ['قدّم طلبك الآن في دقائق من جوالك.', 'Apply now in minutes from your phone.', 'अपने फ़ोन से कुछ ही मिनटों में आवेदन करें।', 'اپنے فون سے چند منٹوں میں درخواست دیں۔'],

    'jobs.sub': ['فرص العمل المتاحة في مجال توصيل الطلبات', 'Available jobs in order delivery', 'ऑर्डर डिलीवरी में उपलब्ध नौकरियां', 'آرڈر ڈیلیوری میں دستیاب ملازمتیں'],
    'job1.t': ['مندوب توصيل بسيارته الخاصة', 'Delivery driver with own car', 'अपनी कार वाला डिलीवरी ड्राइवर', 'اپنی گاڑی والا ڈیلیوری ڈرائیور'],
    'job1.d': ['توصيل الطلبات داخل مدينتك باستخدام سيارتك.', 'Deliver orders within your city using your own car.', 'अपनी कार से अपने शहर में ऑर्डर पहुंचाएं।', 'اپنی گاڑی سے اپنے شہر میں آرڈر پہنچائیں۔'],
    'job1.r': ['العمر 18+، رخصة قيادة سارية، استمارة سيارة، هوية أو إقامة سارية.', 'Age 18+, valid driving licence, vehicle registration, valid ID or Iqama.', 'उम्र 18+, वैध ड्राइविंग लाइसेंस, वाहन पंजीकरण, वैध आईडी या इक़ामा।', 'عمر 18+، درست ڈرائیونگ لائسنس، گاڑی کی رجسٹریشن، درست شناختی کارڈ یا اقامہ۔'],
    'job2.t': ['مندوب توصيل بدون سيارة', 'Delivery driver without a car', 'बिना कार वाला डिलीवरी ड्राइवर', 'بغیر گاڑی والا ڈیلیوری ڈرائیور'],
    'job2.d': ['سجّل اهتمامك، ونتواصل معك عند توفر فرصة مناسبة.', 'Register your interest and we will contact you when a suitable opening comes up.', 'अपनी रुचि दर्ज करें, उपयुक्त मौका मिलने पर हम संपर्क करेंगे।', 'اپنی دلچسپی درج کریں، مناسب موقع ملنے پر ہم رابطہ کریں گے۔'],
    'job2.r': ['العمر 18+، هوية أو إقامة سارية، صورة شخصية.', 'Age 18+, valid ID or Iqama, personal photo.', 'उम्र 18+, वैध आईडी या इक़ामा, आपकी फ़ोटो।', 'عمر 18+، درست شناختی کارڈ یا اقامہ، آپ کی تصویر۔'],
    'jobs.req': ['المتطلبات:', 'Requirements:', 'ज़रूरतें:', 'تقاضے:'],
    'jobs.apply': ['قدّم الآن', 'Apply now', 'अभी आवेदन करें', 'ابھی درخواست دیں'],
    'jobs.cities': ['المدن المتاحة', 'Available cities', 'उपलब्ध शहर', 'دستیاب شہر'],

    'reg.title': ['التسجيل كمندوب', 'Register as a driver', 'ड्राइवर के रूप में पंजीकरण', 'ڈرائیور کے طور پر رجسٹریشن'],
    'reg.sub': ['جميع الحقول الظاهرة مطلوبة', 'All visible fields are required', 'दिखाए गए सभी फ़ील्ड ज़रूरी हैं', 'تمام ظاہر خانے ضروری ہیں'],
    'reg.success': ['تم استلام طلبك بنجاح، وسيتم التواصل معك بعد مراجعة بياناتك', 'Your application has been received. We will contact you after reviewing your details.', 'आपका आवेदन मिल गया है। जानकारी की समीक्षा के बाद हम आपसे संपर्क करेंगे।', 'آپ کی درخواست موصول ہو گئی ہے۔ معلومات کے جائزے کے بعد ہم آپ سے رابطہ کریں گے۔'],
    'reg.ref': ['رقم طلبك', 'Your application number', 'आपका आवेदन नंबर', 'آپ کا درخواست نمبر'],
    'reg.code': ['كود المتابعة', 'Tracking code', 'ट्रैकिंग कोड', 'ٹریکنگ کوڈ'],
    'reg.code_hint': ['احتفظ بهذا الكود مع رقم جوالك لتتابع حالة طلبك في أي وقت', 'Keep this code with your phone number to check your application status anytime', 'अपने आवेदन की स्थिति कभी भी देखने के लिए यह कोड अपने फ़ोन नंबर के साथ संभाल कर रखें', 'اپنی درخواست کی صورتحال کسی بھی وقت دیکھنے کے لیے یہ کوڈ اپنے فون نمبر کے ساتھ محفوظ رکھیں'],
    'nav.track': ['تابع طلبك', 'Track application', 'आवेदन की स्थिति', 'درخواست کی صورتحال'],
    'track.title': ['تابع حالة طلبك', 'Track your application', 'अपने आवेदन की स्थिति देखें', 'اپنی درخواست کی صورتحال دیکھیں'],
    'track.sub': ['أدخل رقم جوالك وكود المتابعة الذي ظهر لك بعد التسجيل', 'Enter your phone number and the tracking code you got after applying', 'अपना फ़ोन नंबर और आवेदन के बाद मिला ट्रैकिंग कोड डालें', 'اپنا فون نمبر اور درخواست کے بعد ملا ٹریکنگ کوڈ درج کریں'],
    'track.code_ph': ['مثال: 7F3A9C21', 'e.g. 7F3A9C21', 'उदाहरण: 7F3A9C21', 'مثال: 7F3A9C21'],
    'track.no_code': ['ليس لديك كود متابعة؟ استخدم تاريخ الميلاد', 'No tracking code? Use your date of birth', 'ट्रैकिंग कोड नहीं है? जन्म तिथि इस्तेमाल करें', 'ٹریکنگ کوڈ نہیں ہے؟ تاریخِ پیدائش استعمال کریں'],
    'track.use_code': ['استخدم كود المتابعة', 'Use the tracking code', 'ट्रैकिंग कोड इस्तेमाल करें', 'ٹریکنگ کوڈ استعمال کریں'],
    'track.btn': ['عرض حالة الطلب', 'Check status', 'स्थिति देखें', 'صورتحال دیکھیں'],
    'track.not_found': ['لم نجد طلبًا بهذه البيانات. تأكد من رقم الجوال والكود.', 'We could not find an application with these details. Check your phone number and code.', 'इन जानकारियों से कोई आवेदन नहीं मिला। फ़ोन नंबर और कोड जांचें।', 'ان تفصیلات سے کوئی درخواست نہیں ملی۔ فون نمبر اور کوڈ چیک کریں۔'],
    'track.hello': ['مرحبًا {name}', 'Hello {name}', 'नमस्ते {name}', 'السلام علیکم {name}'],
    'track.ref': ['رقم الطلب', 'Application number', 'आवेदन नंबर', 'درخواست نمبر'],
    'track.date': ['تاريخ التقديم', 'Submitted on', 'आवेदन की तारीख', 'درخواست کی تاریخ'],
    'track.step1': ['استلام الطلب', 'Received', 'आवेदन मिला', 'درخواست موصول'],
    'track.step2': ['المراجعة', 'Review', 'समीक्षा', 'جائزہ'],
    'track.step3': ['النتيجة', 'Result', 'नतीजा', 'نتیجہ'],
    'st.new': ['تم استلام طلبك وهو بانتظار المراجعة', 'Your application was received and is waiting for review', 'आपका आवेदन मिल गया है और समीक्षा का इंतज़ार है', 'آپ کی درخواست موصول ہو گئی ہے اور جائزے کی منتظر ہے'],
    'st.reviewing': ['طلبك قيد المراجعة الآن', 'Your application is being reviewed', 'आपके आवेदन की समीक्षा हो रही है', 'آپ کی درخواست کا جائزہ لیا جا رہا ہے'],
    'st.approved': ['مبروك! تم قبول طلبك، وسنتواصل معك قريبًا لاستكمال الإجراءات', 'Congratulations! Your application was accepted. We will contact you soon to complete the next steps.', 'बधाई हो! आपका आवेदन स्वीकार हो गया है। आगे की प्रक्रिया के लिए हम जल्द संपर्क करेंगे।', 'مبارک ہو! آپ کی درخواست قبول ہو گئی ہے۔ اگلے مراحل کے لیے ہم جلد رابطہ کریں گے۔'],
    'st.rejected': ['نعتذر، لم يتم قبول طلبك حاليًا. يمكنك التقديم مرة أخرى لاحقًا', 'Sorry, your application was not accepted at this time. You can apply again later.', 'माफ़ कीजिए, अभी आपका आवेदन स्वीकार नहीं हुआ। आप बाद में फिर आवेदन कर सकते हैं।', 'معذرت، اس وقت آپ کی درخواست قبول نہیں ہوئی۔ آپ بعد میں دوبارہ درخواست دے سکتے ہیں۔'],
    'st.needs_info': ['طلبك يحتاج استكمال بعض البيانات، وسنتواصل معك', 'Your application needs some more information. We will contact you.', 'आपके आवेदन में कुछ और जानकारी चाहिए। हम आपसे संपर्क करेंगे।', 'آپ کی درخواست میں کچھ مزید معلومات درکار ہیں۔ ہم آپ سے رابطہ کریں گے۔'],
    'e.track': ['أدخل كود المتابعة أو تاريخ الميلاد', 'Enter the tracking code or date of birth', 'ट्रैकिंग कोड या जन्म तिथि डालें', 'ٹریکنگ کوڈ یا تاریخِ پیدائش درج کریں'],
    'wa.new': ['مرحبًا {name}، تم استلام طلبك رقم {ref} في رايدر باي وهو بانتظار المراجعة.', 'Hello {name}, your Rider Buy application no. {ref} was received and is waiting for review.', 'नमस्ते {name}, Rider Buy में आपका आवेदन नंबर {ref} मिल गया है और समीक्षा का इंतज़ार है।', 'السلام علیکم {name}، Rider Buy میں آپ کی درخواست نمبر {ref} موصول ہو گئی ہے اور جائزے کی منتظر ہے۔'],
    'wa.reviewing': ['مرحبًا {name}، طلبك رقم {ref} في رايدر باي قيد المراجعة الآن، وسنبلغك بالنتيجة قريبًا.', 'Hello {name}, your Rider Buy application no. {ref} is being reviewed. We will let you know the result soon.', 'नमस्ते {name}, Rider Buy में आपके आवेदन नंबर {ref} की समीक्षा हो रही है। हम जल्द नतीजा बताएंगे।', 'السلام علیکم {name}، Rider Buy میں آپ کی درخواست نمبر {ref} کا جائزہ لیا جا رہا ہے۔ ہم جلد نتیجہ بتائیں گے۔'],
    'wa.approved': ['مرحبًا {name}، يسعدنا إبلاغك بقبول طلبك رقم {ref} للعمل مندوب توصيل في رايدر باي. سنتواصل معك قريبًا لاستكمال الإجراءات.', 'Hello {name}, we are happy to tell you that your Rider Buy application no. {ref} has been accepted. We will contact you soon to complete the next steps.', 'नमस्ते {name}, खुशी के साथ बता रहे हैं कि Rider Buy में आपका आवेदन नंबर {ref} स्वीकार हो गया है। आगे की प्रक्रिया के लिए हम जल्द संपर्क करेंगे।', 'السلام علیکم {name}، خوشی سے بتا رہے ہیں کہ Rider Buy میں آپ کی درخواست نمبر {ref} قبول ہو گئی ہے۔ اگلے مراحل کے لیے ہم جلد رابطہ کریں گے۔'],
    'wa.rejected': ['مرحبًا {name}، شكرًا لاهتمامك بالانضمام إلى رايدر باي. نعتذر، لم يتم قبول طلبك رقم {ref} في الوقت الحالي، ويمكنك التقديم مرة أخرى لاحقًا.', 'Hello {name}, thank you for your interest in joining Rider Buy. Unfortunately your application no. {ref} was not accepted at this time. You are welcome to apply again later.', 'नमस्ते {name}, Rider Buy से जुड़ने में रुचि के लिए धन्यवाद। माफ़ कीजिए, अभी आपका आवेदन नंबर {ref} स्वीकार नहीं हुआ। आप बाद में फिर आवेदन कर सकते हैं।', 'السلام علیکم {name}، Rider Buy میں شامل ہونے میں دلچسپی کا شکریہ۔ معذرت، اس وقت آپ کی درخواست نمبر {ref} قبول نہیں ہوئی۔ آپ بعد میں دوبارہ درخواست دے سکتے ہیں۔'],
    'wa.needs_info': ['مرحبًا {name}، طلبك رقم {ref} في رايدر باي يحتاج استكمال بعض البيانات. نرجو الرد على هذه الرسالة لإكمال طلبك.', 'Hello {name}, your Rider Buy application no. {ref} needs some more information. Please reply to this message to complete it.', 'नमस्ते {name}, Rider Buy में आपके आवेदन नंबर {ref} में कुछ और जानकारी चाहिए। कृपया इस संदेश का जवाब दें।', 'السلام علیکم {name}، Rider Buy میں آپ کی درخواست نمبر {ref} میں کچھ مزید معلومات درکار ہیں۔ براہِ کرم اس پیغام کا جواب دیں۔'],
    'wa.track': ['لمتابعة طلبك: {link} — كود المتابعة: {code}', 'Track your application: {link} — tracking code: {code}', 'आवेदन की स्थिति देखें: {link} — ट्रैकिंग कोड: {code}', 'درخواست کی صورتحال دیکھیں: {link} — ٹریکنگ کوڈ: {code}'],
    'reg.back': ['العودة للرئيسية', 'Back to home', 'होम पर वापस जाएं', 'ہوم پر واپس جائیں'],
    'sec.personal': ['البيانات الشخصية', 'Personal details', 'व्यक्तिगत जानकारी', 'ذاتی معلومات'],
    'sec.work': ['بيانات العمل', 'Work details', 'काम की जानकारी', 'کام کی معلومات'],
    'sec.docs': ['المستندات', 'Documents', 'दस्तावेज़', 'دستاویزات'],
    'f.full_name': ['الاسم بالكامل', 'Full name', 'पूरा नाम', 'پورا نام'],
    'f.phone': ['رقم الجوال', 'Mobile number', 'मोबाइल नंबर', 'موبائل نمبر'],
    'f.whatsapp': ['رقم واتساب', 'WhatsApp number', 'व्हाट्सऐप नंबर', 'واٹس ایپ نمبر'],
    'f.nationality': ['الجنسية', 'Nationality', 'राष्ट्रीयता', 'قومیت'],
    'f.nat_ph': ['اختر الجنسية', 'Select nationality', 'राष्ट्रीयता चुनें', 'قومیت منتخب کریں'],
    'f.city': ['المدينة', 'City', 'शहर', 'شہر'],
    'f.city_ph': ['اختر المدينة', 'Select city', 'शहर चुनें', 'شہر منتخب کریں'],
    'f.birth_date': ['تاريخ الميلاد', 'Date of birth', 'जन्म तिथि', 'تاریخِ پیدائش'],
    'f.has_car': ['هل تمتلك سيارة؟', 'Do you own a car?', 'क्या आपके पास कार है?', 'کیا آپ کے پاس گاڑی ہے؟'],
    'f.has_license': ['هل تمتلك رخصة قيادة؟', 'Do you have a driving licence?', 'क्या आपके पास ड्राइविंग लाइसेंस है?', 'کیا آپ کے پاس ڈرائیونگ لائسنس ہے؟'],
    'f.car_type': ['نوع السيارة', 'Car model', 'कार का मॉडल', 'گاڑی کا ماڈل'],
    'f.car_type_ph': ['مثال: تويوتا يارس', 'e.g. Toyota Yaris', 'जैसे: टोयोटा यारिस', 'مثلاً: ٹویوٹا یارس'],
    'f.car_year': ['سنة الصنع', 'Year of manufacture', 'निर्माण वर्ष', 'سالِ تیاری'],
    'f.has_iqama': ['هل تمتلك إقامة سارية؟', 'Do you have a valid Iqama?', 'क्या आपके पास वैध इक़ामा है?', 'کیا آپ کے پاس درست اقامہ ہے؟'],
    'f.has_experience': ['هل لديك خبرة سابقة في التوصيل؟', 'Do you have previous delivery experience?', 'क्या आपको डिलीवरी का पिछला अनुभव है?', 'کیا آپ کو ڈیلیوری کا سابقہ تجربہ ہے؟'],
    'f.worked_apps': ['هل سبق لك العمل في تطبيقات التوصيل؟', 'Have you worked with delivery apps before?', 'क्या आपने पहले डिलीवरी ऐप्स के साथ काम किया है?', 'کیا آپ نے پہلے ڈیلیوری ایپس کے ساتھ کام کیا ہے؟'],
    'yes': ['نعم', 'Yes', 'हां', 'ہاں'],
    'no': ['لا', 'No', 'नहीं', 'نہیں'],
    'docs.hint': ['PDF أو JPG أو PNG — الصور تُضغط تلقائيًا لرفع أسرع', 'PDF, JPG or PNG — photos are compressed automatically for a faster upload', 'PDF, JPG या PNG — तेज़ अपलोड के लिए फ़ोटो अपने आप कंप्रेस होती हैं', 'PDF، JPG یا PNG — تیز اپ لوڈ کے لیے تصاویر خود بخود کمپریس ہوتی ہیں'],
    'f.doc_id': ['صورة الهوية أو الإقامة', 'ID or Iqama photo', 'आईडी या इक़ामा की फ़ोटो', 'شناختی کارڈ یا اقامہ کی تصویر'],
    'f.doc_license': ['رخصة القيادة', 'Driving licence', 'ड्राइविंग लाइसेंस', 'ڈرائیونگ لائسنس'],
    'f.doc_registration': ['استمارة السيارة', 'Vehicle registration', 'वाहन पंजीकरण', 'گاڑی کی رجسٹریشن'],
    'f.doc_photo': ['صورة شخصية', 'Personal photo', 'आपकी फ़ोटो', 'ذاتی تصویر'],
    'doc.id': ['الهوية أو الإقامة', 'ID or Iqama', 'आईडी या इक़ामा', 'شناختی کارڈ یا اقامہ'],
    'doc.license': ['رخصة القيادة', 'Driving licence', 'ड्राइविंग लाइसेंस', 'ڈرائیونگ لائسنس'],
    'doc.registration': ['استمارة السيارة', 'Vehicle registration (Istimara)', 'वाहन पंजीकरण (इस्तिमारा)', 'گاڑی کی رجسٹریشن (استمارہ)'],
    'doc.need_license': ['مطلوبة إذا كانت لديك رخصة قيادة', 'Required if you have a driving licence', 'ड्राइविंग लाइसेंस हो तो ज़रूरी', 'ڈرائیونگ لائسنس ہو تو ضروری'],
    'doc.need_car': ['مطلوبة إذا كنت تمتلك سيارة', 'Required if you own a car', 'कार हो तो ज़रूरी', 'گاڑی ہو تو ضروری'],
    'doc.photo_hint': ['صورة واضحة للوجه بخلفية فاتحة', 'A clear photo of your face on a light background', 'हल्की पृष्ठभूमि पर चेहरे की साफ़ फ़ोटो', 'ہلکے پس منظر پر چہرے کی واضح تصویر'],
    'side.front': ['الوجه الأمامي', 'Front side', 'सामने का हिस्सा', 'سامنے کا رخ'],
    'side.back': ['الوجه الخلفي', 'Back side', 'पीछे का हिस्सा', 'پیچھے کا رخ'],
    'jobs.latest': ['الوظائف المتاحة', 'Open positions', 'उपलब्ध नौकरियां', 'دستیاب ملازمتیں'],
    'jobs.all': ['عرض كل الوظائف', 'View all jobs', 'सभी नौकरियां देखें', 'تمام ملازمتیں دیکھیں'],
    'jobs.empty': ['لا توجد وظائف متاحة حاليًا. تابعنا قريبًا.', 'No open positions right now. Check back soon.', 'अभी कोई नौकरी उपलब्ध नहीं है। जल्द दोबारा देखें।', 'اس وقت کوئی ملازمت دستیاب نہیں۔ جلد دوبارہ دیکھیں۔'],
    'file.pick': ['اضغط لاختيار ملف أو التقاط صورة', 'Tap to choose a file or take a photo', 'फ़ाइल चुनने या फ़ोटो लेने के लिए टैप करें', 'فائل منتخب کرنے یا تصویر لینے کے لیے ٹیپ کریں'],
    'file.change': ['اضغط للتغيير', 'Tap to change', 'बदलने के लिए टैप करें', 'تبدیل کرنے کے لیے ٹیپ کریں'],
    'consent': ['أوافق على <a href="privacy.html" target="_blank">سياسة الخصوصية وشروط التسجيل</a>', 'I agree to the <a href="privacy.html" target="_blank">privacy policy and registration terms</a>', 'मैं <a href="privacy.html" target="_blank">गोपनीयता नीति और पंजीकरण की शर्तों</a> से सहमत हूं', 'میں <a href="privacy.html" target="_blank">رازداری کی پالیسی اور رجسٹریشن کی شرائط</a> سے متفق ہوں'],
    'file.uploading': ['جارٍ الرفع…', 'Uploading…', 'अपलोड हो रहा है…', 'اپ لوڈ ہو رہا ہے…'],
    'file.uploaded': ['✓ تم الرفع', '✓ Uploaded', '✓ अपलोड हो गया', '✓ اپ لوڈ ہو گیا'],
    'submit': ['إرسال الطلب', 'Submit application', 'आवेदन भेजें', 'درخواست بھیجیں'],
    'sending': ['جارٍ التحضير…', 'Preparing…', 'तैयारी हो रही है…', 'تیاری ہو رہی ہے…'],
    'uploading': ['جارٍ رفع المستندات {n} من {t}', 'Uploading documents {n} of {t}', 'दस्तावेज़ अपलोड हो रहे हैं {n}/{t}', 'دستاویزات اپ لوڈ ہو رہی ہیں {n}/{t}'],
    'saving': ['جارٍ حفظ الطلب…', 'Saving your application…', 'आवेदन सेव हो रहा है…', 'درخواست محفوظ ہو رہی ہے…'],
    'hp': ['اتركه فارغًا', 'Leave empty', 'खाली छोड़ें', 'خالی چھوڑیں'],
    'e.yesno': ['اختر نعم أو لا', 'Choose yes or no', 'हां या नहीं चुनें', 'ہاں یا نہیں منتخب کریں'],
    'e.consent': ['يجب الموافقة للمتابعة', 'You must agree to continue', 'आगे बढ़ने के लिए सहमति ज़रूरी है', 'آگے بڑھنے کے لیے رضامندی ضروری ہے'],
    'e.file_req': ['هذا الملف مطلوب', 'This file is required', 'यह फ़ाइल ज़रूरी है', 'یہ فائل ضروری ہے'],
    'e.file_big': ['حجم الملف أكبر من 5 ميجابايت', 'The file is larger than 5 MB', 'फ़ाइल 5 MB से बड़ी है', 'فائل 5 MB سے بڑی ہے'],
    'e.file_empty': ['الملف فارغ', 'The file is empty', 'फ़ाइल खाली है', 'فائل خالی ہے'],
    'e.file_type': ['الصيغة غير مقبولة. المسموح: PDF أو JPG أو PNG', 'File type not accepted. Allowed: PDF, JPG or PNG', 'यह फ़ाइल प्रकार मान्य नहीं। मान्य: PDF, JPG या PNG', 'یہ فائل قسم قابلِ قبول نہیں۔ اجازت: PDF، JPG یا PNG'],
    'e.image': ['تعذرت قراءة الصورة. جرّب صورة أخرى.', 'Could not read this image. Try another one.', 'यह फ़ोटो पढ़ी नहीं जा सकी। दूसरी फ़ोटो आज़माएं।', 'یہ تصویر پڑھی نہیں جا سکی۔ دوسری تصویر آزمائیں۔'],
    'e.required': ['هذا الحقل مطلوب', 'This field is required', 'यह फ़ील्ड ज़रूरी है', 'یہ خانہ ضروری ہے'],
    'e.name': ['اكتب الاسم بالكامل', 'Enter your full name', 'अपना पूरा नाम लिखें', 'اپنا پورا نام لکھیں'],
    'e.chars': ['استخدم الحروف والأرقام فقط، بدون رموز', 'Use letters and numbers only, no symbols', 'केवल अक्षर और अंक लिखें, कोई चिह्न नहीं', 'صرف حروف اور اعداد لکھیں، کوئی علامت نہیں'],
    'e.phone': ['أدخل رقم جوال سعودي صحيح مثل 05XXXXXXXX', 'Enter a valid Saudi mobile number, e.g. 05XXXXXXXX', 'सही सऊदी मोबाइल नंबर दर्ज करें, जैसे 05XXXXXXXX', 'درست سعودی موبائل نمبر درج کریں، جیسے 05XXXXXXXX'],
    'e.whatsapp': ['أدخل رقم واتساب صحيح (05XXXXXXXX أو مع مفتاح الدولة)', 'Enter a valid WhatsApp number (05XXXXXXXX or with country code)', 'सही व्हाट्सऐप नंबर दर्ज करें (05XXXXXXXX या देश कोड के साथ)', 'درست واٹس ایپ نمبر درج کریں (05XXXXXXXX یا ملک کے کوڈ کے ساتھ)'],
    'e.age': ['يجب أن يكون العمر بين 18 و75 سنة', 'Age must be between 18 and 75', 'उम्र 18 से 75 वर्ष के बीच होनी चाहिए', 'عمر 18 سے 75 سال کے درمیان ہونی چاہیے'],
    'e.car_year': ['أدخل سنة صنع صحيحة', 'Enter a valid year', 'सही वर्ष दर्ज करें', 'درست سال درج کریں'],
    'e.fields': ['لم يتم الإرسال. راجع الحقول المظللة.', 'Not sent. Please check the highlighted fields.', 'नहीं भेजा गया। हाइलाइट किए गए फ़ील्ड जांचें।', 'نہیں بھیجا گیا۔ نمایاں خانے چیک کریں۔'],
    'm.DUPLICATE': ['يوجد طلب سابق بهذا الرقم قيد المعالجة أو معتمد. سيتم التواصل معك.', 'There is already an application with this number that is in progress or approved. We will contact you.', 'इस नंबर से एक आवेदन पहले से प्रक्रिया में या स्वीकृत है। हम आपसे संपर्क करेंगे।', 'اس نمبر سے ایک درخواست پہلے سے زیرِ عمل یا منظور شدہ ہے۔ ہم آپ سے رابطہ کریں گے۔'],
    'm.RATE_LIMIT': ['تم تجاوز عدد المحاولات المسموح. حاول مرة أخرى بعد ساعة.', 'Too many attempts. Please try again in an hour.', 'बहुत ज़्यादा प्रयास। एक घंटे बाद फिर कोशिश करें।', 'بہت زیادہ کوششیں۔ ایک گھنٹے بعد دوبارہ کوشش کریں۔'],
    'm.BAD_TICKET': ['انتهت صلاحية الجلسة. أعد الإرسال.', 'Your session expired. Please submit again.', 'सत्र समाप्त हो गया। कृपया फिर से भेजें।', 'سیشن ختم ہو گیا۔ براہِ کرم دوبارہ بھیجیں۔'],
    'm.NETWORK': ['تعذر الاتصال. تحقق من الإنترنت ثم أعد المحاولة.', 'Connection failed. Check your internet and try again.', 'कनेक्शन नहीं हो सका। इंटरनेट जांचें और फिर कोशिश करें।', 'کنکشن نہیں ہو سکا۔ انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔'],
    'm.NOT_CONFIGURED': ['التسجيل غير مفعّل بعد.', 'Registration is not enabled yet.', 'पंजीकरण अभी चालू नहीं है।', 'رجسٹریشن ابھی فعال نہیں ہے۔'],
    'm.generic': ['لم يتم إرسال الطلب. تحقق من البيانات وحاول مرة أخرى.', 'The application was not sent. Check your details and try again.', 'आवेदन नहीं भेजा गया। जानकारी जांचें और फिर कोशिश करें।', 'درخواست نہیں بھیجی گئی۔ معلومات چیک کریں اور دوبارہ کوشش کریں۔'],

    'about.title': ['عن رايدر باي', 'About Rider Buy', 'राइडर बाय के बारे में', 'رائیڈر بائے کے بارے میں'],
    'about.sub': ['منصة لاستقبال وتسجيل مناديب التوصيل', 'A platform for registering delivery drivers', 'डिलीवरी ड्राइवरों के पंजीकरण का प्लेटफ़ॉर्म', 'ڈیلیوری ڈرائیوروں کی رجسٹریشن کا پلیٹ فارم'],
    'about.p1': ['رايدر باي (Rider Buy) منصة متخصصة في استقبال وتوظيف وتسجيل مناديب توصيل الطلبات داخل المملكة العربية السعودية.', 'Rider Buy is a platform that specializes in recruiting and registering order delivery drivers in Saudi Arabia.', 'राइडर बाय (Rider Buy) सऊदी अरब में ऑर्डर डिलीवरी ड्राइवरों की भर्ती और पंजीकरण में विशेषज्ञ प्लेटफ़ॉर्म है।', 'رائیڈر بائے (Rider Buy) سعودی عرب میں آرڈر ڈیلیوری ڈرائیوروں کی بھرتی اور رجسٹریشن کا خصوصی پلیٹ فارم ہے۔'],
    'about.p2': ['نهدف إلى جعل التقديم على العمل في مجال التوصيل واضحًا ومنظمًا: نموذج واحد، ومستندات تُرفع إلكترونيًا، ومراجعة يتولاها فريق الإدارة.', 'We aim to make applying for delivery work clear and organized: one form, documents uploaded online, and a review by our management team.', 'हमारा मकसद डिलीवरी के काम के लिए आवेदन को आसान और व्यवस्थित बनाना है: एक फ़ॉर्म, ऑनलाइन अपलोड किए गए दस्तावेज़ और हमारी टीम द्वारा समीक्षा।', 'ہمارا مقصد ڈیلیوری کے کام کے لیے درخواست کو آسان اور منظم بنانا ہے: ایک فارم، آن لائن اپ لوڈ شدہ دستاویزات اور ہماری ٹیم کا جائزہ۔'],
    'contact.title': ['تواصل معنا', 'Contact us', 'संपर्क करें', 'رابطہ کریں'],
    'contact.sub': ['يسعدنا تواصلك', 'We would love to hear from you', 'हमें आपसे सुनकर खुशी होगी', 'ہمیں آپ سے بات کر کے خوشی ہوگی'],
    'contact.social': ['وسائل التواصل الاجتماعي', 'Social media', 'सोशल मीडिया', 'سوشل میڈیا'],
    'priv.sub': ['يرجى قراءتها قبل إرسال الطلب', 'Please read before submitting your application', 'आवेदन भेजने से पहले कृपया पढ़ें', 'درخواست بھیجنے سے پہلے براہِ کرم پڑھیں'],
    'priv.h1': ['البيانات التي نجمعها', 'Data we collect', 'हम कौन सा डेटा लेते हैं', 'ہم کون سا ڈیٹا جمع کرتے ہیں'],
    'priv.p1': ['الاسم، أرقام التواصل، الجنسية، المدينة، تاريخ الميلاد، بيانات السيارة والخبرة، وصور المستندات التي ترفعها.', 'Your name, contact numbers, nationality, city, date of birth, car and experience details, and the document images you upload.', 'आपका नाम, संपर्क नंबर, राष्ट्रीयता, शहर, जन्म तिथि, कार और अनुभव की जानकारी, और आपके अपलोड किए दस्तावेज़।', 'آپ کا نام، رابطہ نمبر، قومیت، شہر، تاریخِ پیدائش، گاڑی اور تجربے کی معلومات، اور آپ کی اپ لوڈ کردہ دستاویزات۔'],
    'priv.h2': ['الغرض من جمعها', 'Why we collect it', 'हम इसे क्यों लेते हैं', 'ہم اسے کیوں جمع کرتے ہیں'],
    'priv.p2': ['مراجعة طلب التسجيل كمندوب توصيل والتواصل معك بشأنه. لا نبيع بياناتك.', 'To review your application as a delivery driver and contact you about it. We do not sell your data.', 'डिलीवरी ड्राइवर के रूप में आपके आवेदन की समीक्षा करने और आपसे संपर्क करने के लिए। हम आपका डेटा नहीं बेचते।', 'ڈیلیوری ڈرائیور کے طور پر آپ کی درخواست کا جائزہ لینے اور آپ سے رابطہ کرنے کے لیے۔ ہم آپ کا ڈیٹا فروخت نہیں کرتے۔'],
    'priv.h3': ['من يطّلع عليها', 'Who can see it', 'इसे कौन देख सकता है', 'اسے کون دیکھ سکتا ہے'],
    'priv.p3': ['المخولون من إدارة رايدر باي، ومزود خدمة الاستضافة وقاعدة البيانات بالقدر اللازم لتشغيل الخدمة.', 'Authorized Rider Buy staff, and our hosting and database provider only as needed to run the service.', 'राइडर बाय के अधिकृत स्टाफ़, और होस्टिंग व डेटाबेस प्रदाता केवल सेवा चलाने के लिए ज़रूरी हद तक।', 'رائیڈر بائے کا مجاز عملہ، اور ہوسٹنگ و ڈیٹا بیس فراہم کنندہ صرف سروس چلانے کی ضرورت کی حد تک۔'],
    'priv.h4': ['الاحتفاظ والحذف', 'Retention and deletion', 'डेटा रखना और हटाना', 'ڈیٹا رکھنا اور حذف کرنا'],
    'priv.p4': ['نحتفظ بالبيانات للمدة اللازمة لمعالجة الطلب وما تفرضه الأنظمة. يمكنك طلب الاطلاع على بياناتك أو تصحيحها أو حذفها عبر وسائل التواصل في هذا الموقع.', 'We keep data for as long as needed to process the application and as required by law. You can ask to view, correct or delete your data through the contact details on this site.', 'हम डेटा उतने समय तक रखते हैं जितना आवेदन की प्रक्रिया और कानून के लिए ज़रूरी हो। आप इस साइट के संपर्क विवरण से अपना डेटा देखने, सुधारने या हटाने का अनुरोध कर सकते हैं।', 'ہم ڈیٹا اتنی مدت رکھتے ہیں جتنی درخواست کی کارروائی اور قانون کے لیے ضروری ہو۔ آپ اس سائٹ کے رابطے کی تفصیلات کے ذریعے اپنا ڈیٹا دیکھنے، درست کرنے یا حذف کرنے کی درخواست کر سکتے ہیں۔'],
    'priv.h5': ['شروط التسجيل', 'Registration terms', 'पंजीकरण की शर्तें', 'رجسٹریشن کی شرائط'],
    'priv.l1': ['أن تكون البيانات والمستندات صحيحة وتخصك.', 'Your details and documents must be accurate and belong to you.', 'आपकी जानकारी और दस्तावेज़ सही और आपके अपने हों।', 'آپ کی معلومات اور دستاویزات درست اور آپ کی اپنی ہوں۔'],
    'priv.l2': ['ألا يقل عمرك عن 18 سنة.', 'You must be at least 18 years old.', 'आपकी उम्र कम से कम 18 वर्ष हो।', 'آپ کی عمر کم از کم 18 سال ہو۔'],
    'priv.l3': ['إرسال الطلب لا يعني القبول أو ضمان الحصول على عمل.', 'Submitting an application does not mean acceptance or guarantee a job.', 'आवेदन भेजने का मतलब चयन या नौकरी की गारंटी नहीं है।', 'درخواست بھیجنے کا مطلب قبولیت یا ملازمت کی ضمانت نہیں ہے۔'],
    'nf.title': ['الصفحة غير موجودة', 'Page not found', 'पेज नहीं मिला', 'صفحہ نہیں ملا'],
    'nf.sub': ['تأكد من الرابط', 'Please check the link', 'कृपया लिंक जांचें', 'براہِ کرم لنک چیک کریں']
  };
  // أسماء المدن والجنسيات تُحفظ بالعربية في قاعدة البيانات، وتُعرض مترجمة
  const NAMES = {
    'الرياض': ['Riyadh', 'रियाद', 'ریاض'], 'جدة': ['Jeddah', 'जेद्दा', 'جدہ'], 'مكة المكرمة': ['Makkah', 'मक्का', 'مکہ مکرمہ'],
    'المدينة المنورة': ['Madinah', 'मदीना', 'مدینہ منورہ'], 'الدمام': ['Dammam', 'दम्माम', 'دمام'], 'الخبر': ['Khobar', 'ख़ोबर', 'خبر'],
    'الطائف': ['Taif', 'ताइफ़', 'طائف'], 'بريدة': ['Buraydah', 'बुरैदा', 'بریدہ'], 'تبوك': ['Tabuk', 'तबूक', 'تبوک'], 'أبها': ['Abha', 'अबहा', 'ابہا'],
    'خميس مشيط': ['Khamis Mushait', 'ख़मीस मुशैत', 'خمیس مشیط'], 'حائل': ['Hail', 'हाइल', 'حائل'], 'جازان': ['Jazan', 'जाज़ान', 'جازان'],
    'نجران': ['Najran', 'नजरान', 'نجران'], 'الجبيل': ['Jubail', 'जुबैल', 'جبیل'],
    'سعودي': ['Saudi', 'सऊदी', 'سعودی'], 'مصري': ['Egyptian', 'मिस्री', 'مصری'], 'يمني': ['Yemeni', 'यमनी', 'یمنی'], 'سوداني': ['Sudanese', 'सूडानी', 'سوڈانی'],
    'سوري': ['Syrian', 'सीरियाई', 'شامی'], 'أردني': ['Jordanian', 'जॉर्डनियन', 'اردنی'], 'فلسطيني': ['Palestinian', 'फ़िलिस्तीनी', 'فلسطینی'],
    'لبناني': ['Lebanese', 'लेबनानी', 'لبنانی'], 'مغربي': ['Moroccan', 'मोरक्कन', 'مراکشی'], 'تونسي': ['Tunisian', 'ट्यूनीशियाई', 'تیونسی'],
    'جزائري': ['Algerian', 'अल्जीरियाई', 'الجزائری'], 'عراقي': ['Iraqi', 'इराक़ी', 'عراقی'], 'باكستاني': ['Pakistani', 'पाकिस्तानी', 'پاکستانی'],
    'هندي': ['Indian', 'भारतीय', 'بھارتی'], 'بنغلاديشي': ['Bangladeshi', 'बांग्लादेशी', 'بنگلہ دیشی'], 'نيبالي': ['Nepali', 'नेपाली', 'نیپالی'],
    'سريلانكي': ['Sri Lankan', 'श्रीलंकाई', 'سری لنکن'], 'فلبيني': ['Filipino', 'फ़िलिपीनी', 'فلپائنی'], 'إندونيسي': ['Indonesian', 'इंडोनेशियाई', 'انڈونیشیائی'],
    'إثيوبي': ['Ethiopian', 'इथियोपियाई', 'ایتھوپیائی'], 'كيني': ['Kenyan', 'केन्याई', 'کینیائی'], 'أوغندي': ['Ugandan', 'युगांडाई', 'یوگنڈائی'], 'أخرى': ['Other', 'अन्य', 'دیگر']
  };

  const pick = () => {
    try { const s = localStorage.getItem('rb_lang'); if (LANGS[s]) return s; } catch {}
    for (const l of navigator.languages || []) { const c = l.slice(0, 2).toLowerCase(); if (LANGS[c]) return c; }
    return 'ar';
  };
  const root = document.documentElement;
  // لوحة الإدارة تستخدم القاموس فقط ولا تغيّر لغة الصفحة
  const OFF = root.hasAttribute('data-i18n-off');
  let lang = OFF ? 'ar' : pick();
  const DEFAULTS = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.slice()]));
  const setAttrs = () => { root.lang = lang; root.dir = LANGS[lang].dir; };
  if (!OFF) {
    setAttrs();
    root.classList.add('i18n-wait');
    setTimeout(() => root.classList.remove('i18n-wait'), 1500);
  }

  const t = (key, vars) => {
    const row = D[key];
    let s = row ? (row[ORDER.indexOf(lang)] ?? row[0]) : key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace('{' + k + '}', v);
    return s;
  };
  // نص فيه رابط (مثل الموافقة على السياسة): كل شيء يُعرض كنص عادي ما عدا رابط صفحة الخصوصية فقط
  const safeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
    .replace(/&lt;a href=&quot;privacy\.html&quot;(?: target=&quot;_blank&quot;)?&gt;/g, '<a href="privacy.html" target="_blank" rel="noopener">')
    .replace(/&lt;\/a&gt;/g, '</a>');
  const name = ar =>lang === 'ar' ? ar : (NAMES[ar]?.[ORDER.indexOf(lang) - 1] || ar);

  function apply(scope = document) {
    scope.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
    scope.querySelectorAll('[data-i18n-html]').forEach(e => { e.innerHTML = safeHtml(t(e.dataset.i18nHtml)); });
    scope.querySelectorAll('[data-i18n-ph]').forEach(e => { e.placeholder = t(e.dataset.i18nPh); });
    scope.querySelectorAll('[data-i18n-alt]').forEach(e => { e.alt = t(e.dataset.i18nAlt); });
    scope.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
    const key = document.body?.dataset.title;
    if (key) document.title = t(key) + ' | ' + t('brand.full');
  }
  function set(l) {
    if (!LANGS[l] || l === lang) return;
    lang = l;
    try { localStorage.setItem('rb_lang', l); } catch {}
    setAttrs(); apply();
    document.dispatchEvent(new CustomEvent('rb:lang', { detail: l }));
  }
  // يطبّق النصوص المعدّلة من لوحة الإدارة: { key: {ar, en, hi, ur} }؛ اللغة الفارغة تبقى بنصها الأصلي
  let applied = '{}';
  function override(map) {
    const s = JSON.stringify(map || {});
    if (s === applied) return;
    applied = s;
    for (const k of Object.keys(D)) D[k] = DEFAULTS[k].slice();
    for (const [k, v] of Object.entries(map || {})) {
      if (DEFAULTS[k] && v) D[k] = ORDER.map((l, i) => (typeof v[l] === 'string' && v[l].trim()) ? v[l] : DEFAULTS[k][i]);
    }
    if (OFF || document.readyState === 'loading') return; // تُطبق عند اكتمال التحميل
    apply();
    document.dispatchEvent(new CustomEvent('rb:lang', { detail: lang }));
  }
  const ready = () => { apply(); requestAnimationFrame(() => root.classList.remove('i18n-wait')); };
  if (!OFF) document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ready) : ready();

  window.I18N = { LANGS, ORDER, DEFAULTS, t, name, apply, set, override, get lang() { return lang; } };
})();
