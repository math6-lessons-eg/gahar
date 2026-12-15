/* خريطة المسارات: كل أول جزء في المسار (#/<a>/...) -> القسم اللي يخصه.
   'h' = المستشفيات (معايير جهار) ، 'u' = وحدات الرعاية الأولية ، null = مش تابع لقسم (ماينفعش يتحفظ كآخر مكان).
   أي مسار جديد في route() لازم يتسجل هنا، وإلا tests/check-routes.js يفشل.
   "آخر مكان" في الرئيسية (remember / hospRoute في app.js) بيقرا من الخريطة دي بس. */
window.ROUTE_SECTION = {
  '': null, h: null,
  c: 'h', s: 'h', m: 'h', pol: 'h', v: 'h', cov: 'h', p: 'h', lib: 'h', b: 'h', map: 'h', new: 'h',
  u: 'u',
  frm: null, f: null, mr: null, ip: null, rm: null, more: null,
  lec: null,
  qz: null, qx: null, quiz: null, lb: null
};
