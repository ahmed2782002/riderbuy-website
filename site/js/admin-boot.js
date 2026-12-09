// يعمل قبل عرض الصفحة: لو المدير مسجل دخول، تُخفى صفحة الدخول فورًا ولا تظهر عند التحديث
try { if (sessionStorage.getItem('rb_session')) document.documentElement.classList.add('has-session', 'is-loading'); } catch {}
