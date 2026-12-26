const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/\s+/g,' ').trim();

const UNIT_CH={SER:'حلقات تعريفية',QPI:'الجودة وتحسين الأداء',GSR:'متطلبات السلامة (GSR)',ICD:'تقديم الرعاية المتكاملة',MMS:'إدارة الأدوية وسلامتها',PCC:'ثقافة الرعاية المتمركزة حول المريض',SIP:'الإجراءات الجراحية والتداخلية'};
function unitChapName(ch){ return (UNIT_CH[ch])||(CH[ch]?CH[ch].ar:ch); }
let VIDS_READY=false, VIDS_FAIL=false;
let DATA=null, VIDS={}, FVIDS={}, BY={}, CH={}, UNITS=[], PAGES={}, UT={order:[],topics:{}}, UPOL={};
const VCACHE='gv-videos';
let WATCH={}, DLSET=new Set();
try{ WATCH=JSON.parse(localStorage.getItem('gw')||'{}')||{}; }catch(e){ WATCH={}; }
if(!Object.keys(WATCH).length){ try{ const b=JSON.parse(localStorage.getItem('gw2')||'null'); if(b&&b.m&&Object.keys(b.m).length) WATCH=b.m; }catch(e){} }

function saveWatch(){ try{ localStorage.setItem('gw',JSON.stringify(WATCH)); localStorage.setItem('gw2',JSON.stringify({t:Date.now(),m:WATCH})); }catch(e){} }
function isWatched(k){ return !!WATCH[k]; }
function watchedIn(keys){ let c=0; keys.forEach(k=>{ if(WATCH[k]) c++; }); return c; }
function toggleWatch(k){ if(WATCH[k]) delete WATCH[k]; else WATCH[k]=1; saveWatch(); route(); }

function watchCount(){ return Object.keys(WATCH).filter(k=>WATCH[k]).length; }
function exportProgress(){
  const data={app:'gahar-fi-jebak', v:1, at:new Date().toISOString(), marks:WATCH};
  const blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const d=new Date(), pad=n=>String(n).padStart(2,'0');
  const a=document.createElement('a');
  a.href=url; a.download='تقدم-جهار-'+d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
  const st=document.getElementById('pgstat');
  if(st) st.textContent='اتصدّر ملف التقدم — احتفظ بيه في مكان آمن (واتساب لنفسك أو درايف).';
}
function importProgress(input){
  const f=input.files&&input.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{
    let added=0;
    try{
      const j=JSON.parse(String(r.result));
      const marks=(j&&j.marks)||(j&&j.watch)||(j&&j.m)||null;
      if(!marks||typeof marks!=='object') throw new Error('bad');
      Object.keys(marks).forEach(k=>{ if(marks[k]&&!WATCH[k]){ WATCH[k]=1; added++; } });
      saveWatch(); route();
      const st=document.getElementById('pgstat');
      if(st) st.textContent='اتضاف '+added+' علامة جديدة · إجمالي علاماتك '+watchCount()+' — محفوظ على هذا الجهاز.';
      alert('تم الاستيراد: '+added+' علامة جديدة، والإجمالي '+watchCount()+' علامة.');
    }catch(e){ alert('الملف ده مش ملف تقدم صالح.'); }
    input.value='';
  };
  r.readAsText(f);
}

function unitKeysOf(ch){ const c={},out=[]; UNITS.filter(u=>!ch||u.ch===ch).forEach(u=>{ const i=c[u.key]||0; c[u.key]=i+1; out.push('u'+u.key+':'+i); }); return out; }
function isDupStd(c){ const s=BY[c]; return !!(s&&s.dup); }
function epKeys(ch){ if(SERCH[ch]) return DATA.standards.filter(s=>s.ch===ch&&VIDS[s.code]).map(s=>'e'+s.code); return vidEps().filter(x=>!ch||(epChapters(x).indexOf(ch)>=0&&!(ch==='GSR'&&x.codes.every(isDupStd)))).map(x=>'e'+(x.ep||x.codes[0])); }
function hospStdStat(fallback){
  let total=0, seen=0;
  DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&!SERCH[s.ch]).forEach(s=>{
    const v=VIDS[s.code]; if(!v) return; total++;
    const ps=vparts(v);
    const keys=(ps.length>1)?ps.map((pt,i)=>'e'+(pt.ep||0)+'#'+(pt.part||i+1)):[(ps[0].ep?'e'+ps[0].ep:s.code)];
    if(keys.every(k=>WATCH[k])) seen++;
  });
  if(!total) return {total:(fallback||[]).length, seen:watchedIn(fallback||[])};
  return {total:total, seen:seen};
}
async function refreshDL(){ try{ const c=await caches.open(VCACHE); const ks=await c.keys(); DLSET=new Set(ks.map(r=>r.url.split('#')[0])); }catch(e){ DLSET=new Set(); } }
function isDownloaded(u){ return !!u && DLSET.has(u.split('#')[0]); }
function fmtSize(b){ if(!b) return ''; const mb=b/1048576; return mb>=1 ? (Math.round(mb*10)/10)+' ميجا' : Math.max(1,Math.round(b/1024))+' ك.ب'; }
async function dlVideo(url){
  if(!('caches' in window)){ alert('المتصفح ده مش بيدعم المشاهدة أوفلاين.'); return; }
  try{
    const c=await caches.open(VCACHE);
    let r=null;
    try{ r=await fetch(url,{mode:'cors'}); if(r && !r.ok) r=null; }catch(e){ r=null; }
    if(!r){ r=await fetch(url,{mode:'no-cors'}); }
    if(!r) throw new Error('مفيش اتصال');
    await c.put(url,r.clone());
    await refreshDL(); route();
  }catch(e){ alert('التحميل ما كملش: '+(e&&e.message?e.message:e)); }
}
async function unDlVideo(url){
  try{ const c=await caches.open(VCACHE); await c.delete(url); await c.delete(url,{ignoreSearch:true}); }catch(e){}
  await refreshDL(); route();
}
function vsrcOf(pt){return pt.url+(pt.v?(pt.url.indexOf("?")>-1?"&":"?")+"v="+pt.v:"")}
function vrow(wk,url,size){
  const w=isWatched(wk), d=isDownloaded(url);
  return `<div class="vrow">
    <button class="vbtn${w?' on':''}" onclick="toggleWatch('${wk}')">${w?'\u2713 شوهد':'علّم كمشاهَد'}</button>
    ${d?`<button class="vbtn dl" onclick="unDlVideo('${url}')">محفوظ أوفلاين \u2713 · امسح التحميل</button>`
       :`<button class="vbtn alt" onclick="dlVideo('${url}')">تحميل للمشاهدة أوفلاين${size?' · '+fmtSize(size):''}</button>`}
  </div>`;
}
const CHANNEL=["PYNc0LNeKC4", "AKHXQUohaE8", "7fPFu1xmA-M", "pE-eXHqf4Ps", "mum8jrcXL8k", "mqJNWA_dPuM", "JYJ__SE4rAc", "KlDi-XmXRgI", "m9aAbtLS22o", "PwCkP1Evuc4", "Pp5FohIVaPo", "Ym9n7On7OIk"];

let NEW={items:[]};

async function boot(){
  const V='1100';
  DATA=await (await fetch('data.json?v='+V)).json();
  const T=Date.now();
  try{ PAGES=await (await fetch('pages.json?v='+V+'&t='+T)).json(); }catch(e){ PAGES={}; }
  try{ UT=await (await fetch('unit-titles.json?v='+V+'&t='+T)).json(); }catch(e){ UT={order:[],topics:{}}; }
  try{ STEXT=await (await fetch('search-text.json?v='+V+'&t='+T)).json(); }catch(e){ STEXT={en:{}}; }
  try{ UPOL=await (await fetch('data/unit-pol.json?v='+V+'&t='+T)).json()||{}; }catch(e){ UPOL={}; }
  try{ VIDS=await (await fetch('videos.json?v='+V+'&t='+T)).json(); }catch(e){ VIDS={}; }
  try{ FVIDS=await (await fetch('form-videos.json?v='+V+'&t='+T)).json()||{}; }catch(e){ FVIDS={}; }
  try{ NEW=await (await fetch('data/new.json?v='+V+'&t='+T)).json()||{items:[]}; }catch(e){ NEW={items:[]}; }
  const VJSON=new Set(Object.keys(VIDS));
  const mapAssets=(assets)=>{(assets||[]).forEach(a=>{
    const m=/^GAHAR-EP(\d+)-(.+?)\.mp4$/i.exec(a.name||'');
    if(!m) return;
    const ep=+m[1];
    m[2].split('-').forEach(tok=>{
      const c=/^([A-Z]{3})(\d{2})$/i.exec(tok);
      if(c){ const code=c[1].toUpperCase()+'.'+c[2]; const cur=VIDS[code];
        if(!cur) VIDS[code]={ep:ep,url:a.url,title:'',size:a.size||0};
        else if(VJSON.has(code)){ if(cur.ep===ep&&!cur.size&&a.size) cur.size=a.size; }
        else if(cur.ep!==ep){ const ps=cur.parts||[{ep:cur.ep,url:cur.url,size:cur.size||0}]; if(!ps.some(x=>x.ep===ep)) ps.push({ep:ep,url:a.url,size:a.size||0}); ps.sort((x,y)=>x.ep-y.ep); cur.parts=ps; }
        else if(!cur.size&&a.size) cur.size=a.size; }
    });
  })};
  let cached=null;
  try{ const c=JSON.parse(localStorage.getItem('gv')||'null'); if(c&&Array.isArray(c.a)&&c.a.length) cached=c.a; }catch(e){}
  if(cached) mapAssets(cached);
  (async()=>{
    try{
      let assets=[];
      for(let page=1;page<=3;page++){
        const r=await fetch('https://api.github.com/repos/math6-lessons-eg/gahar/releases/472340408/assets?per_page=100&page='+page+'&t='+Date.now());
        const j=await r.json();
        const batch=(j.assets||j||[]).map(a=>({name:a.name,url:a.browser_download_url,size:a.size||0}));
        assets=assets.concat(batch);
        if(batch.length<100) break;
      }
      if(!assets.length){ VIDS_READY=true; VIDS_FAIL=!Object.keys(VIDS).length; route(); return; }
      try{ localStorage.setItem('gv',JSON.stringify({t:Date.now(),a:assets})); }catch(e){}
      const before=Object.keys(VIDS).length;
      mapAssets(assets);
      const freshEps=new Set(assets.map(a=>{const m=/^GAHAR-EP(\d+)-/i.exec(a.name||'');return m?+m[1]:0}).filter(Boolean));
      Object.keys(VIDS).forEach(k=>{const c=VIDS[k]; if(c&&Array.isArray(c.parts)){
        const ps=c.parts.filter(p=>freshEps.has(p.ep));
        if(ps.length!==c.parts.length){
          if(ps.length===1){ const p=ps[0]; c.ep=p.ep; c.url=p.url; c.size=p.size||0; delete c.parts; }
          else if(ps.length>1){ c.parts=ps; }
        }
      }});
      const now=Object.keys(VIDS).length;
      VIDS_READY=true; VIDS_FAIL=false;
      const v=document.querySelector('video');
      if(!(v&&!v.paused)) route();
    }catch(e){ VIDS_READY=true; VIDS_FAIL=!Object.keys(VIDS).length; route(); }
  })();
  loadUnits();
  DATA.standards.forEach(s=>{ BY[s.code+(s.frm?'-frm':'')]=s; s.norm=norm(s.code+' '+s.ar+' '+s.pname+' '+s.text); });
  DATA.chapters.forEach(c=>CH[c.code]=c);
  window.addEventListener('hashchange',route);
  let qt=null;
  $('#q').addEventListener('input',()=>{
    clearTimeout(qt);
    qt=setTimeout(()=>{ const v=$('#q').value.trim(); if(v) renderSearch(v); else route(); },140);
  });
  route();
}



const UNITCH=['IPC','OGM','CAI','WFM'];
const UGSR=[
 {c:'GSR.01',t:'تحديد هوية المريض',p:'ACT.03',g:'السلامة العامة للمرضى'},
 {c:'GSR.02',t:'الأوامر اللفظية والهاتفية',p:'ICD.11',g:'السلامة العامة للمرضى'},
 {c:'GSR.03',t:'النتائج الحرجة',p:'ICD.22',g:'السلامة العامة للمرضى'},
 {c:'GSR.04',t:'مسح ومنع السقوط',p:'ICD.07',g:'السلامة العامة للمرضى'},
 {c:'GSR.05',t:'برنامج السلامة من الإشعاع',p:'DAS.04',g:'الخدمات التشخيصية والمساعدة'},
 {c:'GSR.06',t:'برنامج السلامة في المعمل',p:'DAS.09',g:'الخدمات التشخيصية والمساعدة'},
 {c:'GSR.07',t:'تحديد موضع الجراحة',p:'SIP.03',g:'سلامة الإجراءات التدخلية والجراحية'},
 {c:'GSR.08',t:'قائمة التحقق قبل الجراحة',p:'SIP.04',g:'سلامة الإجراءات التدخلية والجراحية'},
 {c:'GSR.09',t:'التوقف المؤقت قبل الإجراء',p:'SIP.05',g:'سلامة الإجراءات التدخلية والجراحية'},
 {c:'GSR.10',t:'الأدوية عالية الخطورة',p:'MMS.06',g:'إدارة وسلامة الدواء'},
 {c:'GSR.11',t:'الأدوية المتشابهة في الشكل والنطق',p:'MMS.07',g:'إدارة وسلامة الدواء'},
 {c:'GSR.12',t:'التوافق بين الأدوية وأفضل تاريخ دوائي ممكن',p:'MMS.09',g:'إدارة وسلامة الدواء'},
 {c:'GSR.13',t:'تخزين الأدوية وملصقاتها',p:'MMS.04',g:'إدارة وسلامة الدواء'},
 {c:'GSR.14',t:'السلامة من الحرائق والدخان',p:'EFS.03',g:'سلامة البيئة والمنشأة'},
 {c:'GSR.15',t:'تدريبات مكافحة الحرائق',p:'EFS.04',g:'سلامة البيئة والمنشأة'},
 {c:'GSR.16',t:'السلامة من المواد الخطرة',p:'EFS.06',g:'سلامة البيئة والمنشأة'},
 {c:'GSR.17',t:'خطة إدارة السلامة',p:'EFS.07',g:'سلامة البيئة والمنشأة'},
 {c:'GSR.18',t:'خطة إدارة المعدات الطبية',p:'EFS.10',g:'سلامة البيئة والمنشأة'},
 {c:'GSR.19',t:'خطة إدارة المرافق والخدمات',p:'EFS.11',g:'سلامة البيئة والمنشأة'},
 {c:'GSR.20',t:'نظافة الأيدي',p:'IPC.04',g:'مكافحة العدوى ومنع انتشارها'},
 {c:'GSR.21',t:'استخدام الرموز والاختصارات',p:'IMT.03',g:'إدارة المعلومات والتكنولوجيا'}
];

function unitGsrPage(){
  const groups=[...new Set(UGSR.map(x=>x.g))];
  const blocks=groups.map(g=>`<h2 class="sec">${esc(g)}</h2><div class="list">${UGSR.filter(x=>x.g===g).map(x=>`<a class="row" href="#/u/s/${esc(x.p)}"><span class="code">${esc(x.c)}</span><span class="tt">${esc(x.t)}<span class="tags"><span class="tag">الأصل ${esc(x.p)}</span><span class="tag v">فيديو</span></span></span></a>`).join('')}</div>`).join('');
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/u">معايير الوحدات</a> \u2039 متطلبات السلامة (جسر)</div>
    <section class="hero"><h1><span class="hich">${chapIcon('GSR')}</span>متطلبات السلامة (جسر)</h1>
      <p>${nAr(UGSR.length,'بند سلامة','بند سلامة')} من دليل وحدات الرعاية الأولية ٢٠٢٥ — كل بند متاح من معياره الأصلي في الوحدات، ومربوط بيه بكوده.</p></section>
    ${blocks}
    <div class="count">المصدر: كتاب معايير مراكز الرعاية الأولية ٢٠٢٥ (ص ٣٦–٣٧) — متطلبات السلامة الوطنية موزّعة على ${nAr(groups.length,'مجال','مجالات')}، وكل بند مربوط بمعياره الأصلي.</div>`;
}

function parseUnit(name){
  let m=/([A-Z]{3})[.](\d{2})/.exec(name);
  if(!m) m=/-([A-Z]{3})(\d{2})[-.]/.exec(name);
  if(m) return {ch:m[1].toUpperCase(), num:+m[2]};
  let i=/([A-Z]{3})-(?:Chapter-)?Intro/i.exec(name);
  if(!i) i=/GAHAR-PHC-([A-Z]{3})/i.exec(name);
  if(i) return {ch:i[1].toUpperCase(), num:null};
  const e=/PHC-Ep(\d+)/i.exec(name);
  if(e) return {ch:'SER', num:null};
  return null;
}

function loadUnits(){
  const map=(assets)=>{let changed=false;(assets||[]).forEach(a=>{
    const p=parseUnit(a.name||'');
    if(!p) return;
    const key=p.ch+(p.num!==null?'.'+String(p.num).padStart(2,'0'):'');
    const ex=UNITS.find(u=>u.key===key);
    if(ex){ if(ex.url!==a.url||ex.file!==a.name||ex.size!==(a.size||0)){ ex.url=a.url; ex.file=a.name; ex.size=a.size||0; changed=true; } return; }
    UNITS.push({key:key,ch:p.ch,num:p.num,file:a.name,url:a.url,size:a.size||0}); changed=true;
  }); return changed;};
  let cached=null;
  try{ const c=JSON.parse(localStorage.getItem('gu')||'null'); if(c&&Array.isArray(c.a)&&c.a.length) cached=c; }catch(e){}
  if(cached) map(cached.a);
  (async()=>{
    try{
      const rj=await fetch('units.json?t='+Date.now());
      if(rj.ok){ const uj=await rj.json(); if(Array.isArray(uj)&&uj.length){ const b4=UNITS.length; map(uj); if(UNITS.length!==b4) route(); } }
    }catch(e){}
    try{
      const r=await fetch('https://api.github.com/repos/math6-lessons-eg/gahar/releases/tags/units');
      if(!r.ok) return;
      const rel=await r.json();
      let assets=[];
      for(let page=1;page<=3;page++){
        const rr=await fetch('https://api.github.com/repos/math6-lessons-eg/gahar/releases/'+rel.id+'/assets?per_page=100&page='+page);
        const jj=await rr.json();
        const batch=(jj.assets||jj||[]).map(a=>({name:a.name,url:a.browser_download_url,size:a.size||0}));
        assets=assets.concat(batch);
        if(batch.length<100) break;
      }
      if(!assets.length) return;
      const sig=assets.map(a=>a.name).sort().join('|');
      try{ localStorage.setItem('gu',JSON.stringify({t:Date.now(),a:assets,s:sig})); }catch(e){}
      const changed=map(assets) || !cached || cached.s!==sig;
      const v=document.querySelector('video');
      if(changed && !(v&&!v.paused)) route();
    }catch(e){}
  })();
}

const UNIT_TOPICS={
IPC01:'فريق مكافحة العدوى',
IPC02:'برنامج مكافحة العدوى',
IPC03:'لجنة مكافحة العدوى',
IPC04:'نظافة الأيدي',
IPC05:'الاحتياطات القياسية',
IPC06:'التعامل مع المرضى المشتبه في إصابتهم بعدوى',
IPC07:'التطهير والتعقيم',
IPC08:'متابعة جودة التعقيم',
IPC09:'المغسلة والمنسوجات',
OGM01:'مجلس الإدارة',
OGM02:'مدير الوحدة',
OGM03:'الحوكمة الإكلينيكية',
OGM04:'القيادة',
OGM05:'الخطة الاستراتيجية',
OGM06:'الخطط التشغيلية',
OGM07:'المخزون',
OGM08:'الفواتير والتحصيل',
OGM09:'العقود',
OGM10:'الأخلاقيات',
OGM11:'ثقافة بيئة العمل',
OGM12:'أماكن راحة العاملين',
OGM13:'صحة العاملين',
CAI01:'ملف المجتمع',
CAI02:'مشاركة المجتمع',
CAI03:'إعلانات المركز',
CAI04:'التثقيف الصحي',
CAI05:'تعزيز التغذية',
CAI06:'الترصد والإبلاغ',
CAI07:'إمداد المياه الآمن',
CAI08:'تقييم البرامج',
WFM01:'خطة القوى العاملة',
WFM02:'الوصف الوظيفي',
WFM03:'التعيين',
WFM04:'ملفات العاملين',
WFM05:'التهيئة والتعريف',
WFM06:'التعليم المستمر',
WFM07:'تقييم الأداء',
WFM08:'الامتيازات الإكلينيكية'
};

function unitTitle(u){
  if(u.num===null){ const it=(UT.intros&&UT.intros[u.key]); if(it) return it; return 'مقدمة الفصل — '+unitChapName(u.ch); }
  const k=u.ch+String(u.num).padStart(2,'0');
  return (UT.topics&&UT.topics[k]) || UNIT_TOPICS[k] || ('معيار '+u.key);
}

function unitChapters(){
  return [...new Set(UNITS.map(u=>u.ch))].filter(ch=>ch!=='SER').sort((a,b)=>{
    const order=(UT.order&&UT.order.length)?UT.order:UNITCH;
    const ia=order.indexOf(a), ib=order.indexOf(b);
    return ((ia<0?99:ia)-(ib<0?99:ib)) || a.localeCompare(b);
  });
}

function unitStdList(ch){
  const us=UNITS.filter(u=>u.ch===ch);
  const intros=us.filter(u=>u.num===null);
  const byKey={};
  us.filter(u=>u.num!==null).forEach(u=>{
    const s=byKey[u.key]||(byKey[u.key]={key:u.key,num:u.num,ch:u.ch,title:unitTitle(u),vids:[]});
    s.vids.push(u);
  });
  return {intros:intros, stds:Object.values(byKey).sort((a,b)=>a.num-b.num)};
}

function unitStats(){
  const keys=new Set(UNITS.filter(u=>u.num!==null).map(u=>u.key));
  return {stds:keys.size, vids:UNITS.length, chs:unitChapters().length};
}

const UFORMS=[
 {k:'gsr-01',t:'سجل المتابعة اليومية — GSR.01',codes:'GSR.01 · GSR.02 · GSR.03 · GSR.04 · GSR.07 · GSR.08 · GSR.17',n:'٧ مؤشرات'},
 {k:'gsr-06',t:'سجل المتابعة اليومية — GSR.06',codes:'GSR.06',n:'مؤشر'},
 {k:'gsr-09',t:'سجل المتابعة اليومية — GSR.09',codes:'GSR.09 · GSR.10 · GSR.11',n:'٣ مؤشرات'},
 {k:'gsr-14',t:'سجل المتابعة اليومية — GSR.14',codes:'GSR.14 · GSR.15 · GSR.17',n:'٣ مؤشرات'},
 {k:'gsr-16',t:'سجل المتابعة اليومية — GSR.16',codes:'GSR.16 · GSR.19 · GSR.20',n:'٣ مؤشرات'},
 {k:'gsr-18',t:'سجل المتابعة اليومية — GSR.18',codes:'GSR.18 · GSR.19',n:'مؤشران'},
 {k:'orientation',t:'نموذج التهيئة (عام / للقسم / وظيفي)',codes:'بدون أكواد',n:'نموذج'}
];
function unitFormsBlock(){
  const cards=UFORMS.map(f=>`<div class="fcard">
      <div class="fhead"><span class="fcode">${esc(f.k==='orientation'?'تهيئة':f.codes.split(' · ')[0])}</span><span class="fpg">${esc(f.n)}</span></div>
      <b class="fttl">${esc(f.t)}</b>
      <div class="fmeta">${esc(f.codes)}</div>
      <div class="fbtns"><a class="btn" href="forms/units/${esc(f.k)}.pdf" target="_blank" rel="noopener">افتح PDF</a>${fLink('units/'+f.k+'.docx','تحميل Word','btn alt')}</div>
    </div>`).join('');
  return `<h2 class="sec">نماذج وسجلات الوحدات</h2>
    <div class="note">٧ نماذج جاهزة للاستخدام المباشر: نسخة PDF للقراءة على الموبايل، ونسخة Word للتعديل والطباعة. الملفات منزوع منها أسماء الأماكن والأشخاص والترويسة، فتقدر تملأها بيانات وحدتك.</div>
    <div class="flist">${cards}</div>`;
}
function unitsPage(){
  const chs=unitChapters();
  const cards=chs.map(ch=>{
    const g=unitStdList(ch);
    const first=(g.stds[0]&&g.stds[0].vids[0])||g.intros[0];
    const vids=UNITS.filter(u=>u.ch===ch).length;
    const uw=watchedIn(unitKeysOf(ch));
    return `<a class="tch" href="#/u/c/${ch}"><span class="ticon">${chapIcon(ch)}</span><b>${esc(unitChapName(ch))}</b><span class="tn">${nAr(g.stds.length,'معيار','معايير')} · ${nAr(vids,'فيديو','فيديوهات')}</span>${uw?`<span class="tc">شوهد ${uw} من ${vids}</span>`:''}</a>`;
  }).join('');
  const ser=UNITS.filter(u=>u.ch==='SER');
  const serRow=ser.length?`<div class="list"><a class="row" href="#/u/c/SER"><img class="rthumb" src="thumbs/u-SER.webp" alt="" loading="lazy"><span class="code">مدخل</span><span class="tt">${esc(unitTitle(ser[0]))}<span class="tags"><span class="tag v">فيديو</span></span></span></a></div>`:'';
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 معايير وحدات الرعاية الأولية</div>
    <section class="hero"><h1>معايير وحدات الرعاية الأولية</h1>
      <p>${nAr(unitStats().stds,'معيار','معايير')} و${nAr(UNITS.length,'فيديو','فيديوهات')} مقسّمة على ${nAr(chs.length,'فصل','فصول')}. اختار الفصل تشوف معاييره وفيديوهاته.</p></section>
    <h2 class="sec">مقدمة الفيديوهات</h2>
    <div id="ivbox">${introVidHtml()}</div>
    ${quizEntryCard()}
    ${serRow}
    <div class="tgrid"><a class="tch" href="#/u/c/GSR"><span class="ticon">${chapIcon('GSR')}</span><b>متطلبات السلامة (جسر)</b><span class="tn">${nAr(UGSR.length,'بند سلامة','بند سلامة')}</span></a>${cards||'<div class="empty">الفيديوهات بتترفع دلوقتي، استنى شوية.</div>'}</div>
    <div class="count"><a href="#/cov" class="covlink">خريطة التغطية — إيه اللي لسه محتاج فيديو ←</a></div>
    ${unitFormsBlock()}
    ${bookCard('u')}
    ${unitVidBlock()}`;
}

function unitChapter(ch){
  const g=unitStdList(ch);
  if(!g.stds.length && !g.intros.length) return `<div class="empty">مفيش فيديوهات في الفصل ده.</div>`;
  const introRows=g.intros.map(u=>`<a class="row" href="#/u/${esc(u.key)}">
      <img class="rthumb" src="${thumbUk(u.key)}" alt="" loading="lazy">
      <span class="code">مدخل</span>
      <span class="tt">${esc(unitTitle(u))}
        <span class="tags"><span class="tag v">فيديو</span>${isWatched('u'+u.key+':0')?'<span class="tag w">\u2713 شوهد</span>':''}${isDownloaded(u.url)?'<span class="tag dl">أوفلاين</span>':''}</span>
      </span></a>`).join('');
  const rows=g.stds.map(s=>`<a class="row" href="#/u/s/${esc(s.key)}">
      <img class="rthumb" src="${thumbUk(s.key)}" alt="" loading="lazy">
      <span class="code">${esc(s.key)}</span>
      <span class="tt">${esc(s.title)}
        <span class="tags">${UPOL[s.key]?'<span class="tag p">سياسة</span>':''}<span class="tag v">فيديو</span>${s.vids.length>1?`<span class="tag">${s.vids.length} فيديو</span>`:''}${s.vids.some((vv,ix)=>isWatched('u'+s.key+':'+ix))?'<span class="tag w">\u2713 شوهد</span>':''}${s.vids.some(vv=>isDownloaded(vv.url))?'<span class="tag dl">أوفلاين</span>':''}</span>
      </span></a>`).join('');
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/u">معايير الوحدات</a> \u2039 ${esc(ch)}</div>
    <section class="hero"><h1><span class="hich">${chapIcon(ch)}</span>${esc(ch)} — ${esc(unitChapName(ch))}</h1>
      <p>${ch==='SER'?nAr(UNITS.filter(u=>u.ch===ch).length,'فيديو','فيديوهات'):`${nAr(g.stds.length,'معيار','معايير')} · ${nAr(UNITS.filter(u=>u.ch===ch).length,'فيديو','فيديوهات')}`} · دينا عادل مسؤول التدريب بإدارة سلامة المرضى</p></section>${markAllBtn(unitMarkKeys(ch),'unitMarkAll',ch)}
    <div id="qzch" data-ch="${esc(ch)}" data-unit="1"></div>
    <div class="list">${introRows}${rows}</div>`;
}

function unitPage(key){
  const list=UNITS.filter(u=>u.key===key);
  if(!list.length) return `<div class="empty">المعيار غير موجود</div>`;
  const u=list[0];
  const title=unitTitle(u);
  const crumb=`<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/u">معايير الوحدات</a> \u2039 <a href="#/u/c/${esc(u.ch)}">${esc(u.ch)}</a></div>`;
  const h1=u.num===null
    ? `<h1><span class="hich">${chapIcon(u.ch)}</span>${esc(title)}</h1>`
    : `<h1><span class="hich">${chapIcon(u.ch)}</span>${esc(u.key)} — ${esc(title)}</h1>`;
  const vids=`<img class="vthumb vthumb-full" src="${thumbUk(u.key)}" alt="" width="640" height="360">`+list.map((v,ix)=>`<div class="vid"><video controls playsinline preload="metadata" src="${esc(v.url)}"></video></div>${vrow('u'+v.key+':'+ix,v.url,v.size)}`).join('');
  const ubtns=`<div class="actions"><button class="btn alt sbtn" onclick="shareStd(this,'u/s/${esc(u.key)}')">انسخ اللينك</button><button class="btn alt sbtn" onclick="printStd('u:${esc(u.key)}')">طباعة</button></div>`;
  const bp=(PAGES.U||{})[u.key];
  const bps=bp?printedPage('u',bp):0;
  const stds=unitStdList(u.ch).stds.map(x=>({key:x.key,label:x.key+' — '+x.title}));
  const i=stds.findIndex(x=>x.key===u.key);
  return `${crumb}
    <section class="detail">
      <div class="kicker">معيار وحدات ${esc(u.num===null?'مدخل':u.key)} · ${esc(u.ch)}${bp?' · صفحة '+bps+' في الدليل':''}</div>
      ${h1}
      <div class="chips"><span class="chip">وحدات الرعاية الأولية</span><span class="chip">${esc(unitChapName(u.ch))}</span><span class="chip">فيديو</span></div>
      ${ubtns}
      ${bp?`<div class="actions"><a class="btn" href="#/b/u/${bp}">افتح في الدليل — صفحة ${bps}</a></div>`:''}
      ${vids}
      ${(()=>{const ps=UPOL[u.key];
        if(!ps) return '<div class="note">السياسة الاسترشادية للمعيار ده لسه قيد الإعداد — المادة المتاحة حاليًا هي الفيديو التدريبي.</div>';
        return `<div class="actions"><button class="btn alt sbtn" onclick="printStd('u:${esc(u.key)}')">طباعة السياسة</button></div>
        <h2 class="sec">السياسة الاسترشادية — ${esc(u.key)}</h2>
        <div class="note">النص كامل هنا جوه التطبيق، من غير تحميل ومن غير أي إيميل أو تسجيل دخول. مبني على معيار جهار ${esc(u.key)}${bp?' — صفحة '+bps+' في دليل معايير وحدات الرعاية الأولية':''}.</div>
        ${policyBody(ps)}
        <div class="note">سياسة استرشادية مبنية على معيار جهار ${esc(u.key)}، ولكل مركز الحق في تعديلها بما لا يخالف المعايير.</div>`;})()}
      ${u.num===null?'':pagerNav(stds,i,x=>`#/u/s/${x.key}`)}
    </section>`;
}

function stat(){
  const p=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF').length;
  const f=DATA.standards.filter(s=>s.frm).length;
  return `<div class="stats">
    <div class="stat"><b>${p}</b><span>سياسة استرشادية</span></div>
    <div class="stat"><b>${DATA.chapters.length}</b><span>فصل</span></div>
    <div class="stat"><b>${f}</b><span>نموذج مرافق</span></div>
  </div>`;
}


const ICONS={
APP:`<rect x="9" y="7" width="24" height="32" rx="3" fill="#ffffff" stroke="#0e5566" stroke-width="2.8"/>
<path d="M17 7h8a2 2 0 0 1 2 2v2H15V9a2 2 0 0 1 2-2z" fill="#17909f" opacity=".25"/>
<path d="M15 19h11M15 25h11M15 31h7" stroke="#17909f" stroke-width="2.6" stroke-linecap="round"/>
<path d="M33.5 23.5l4 4-9.5 9.5-5 1.5 1.5-5z" fill="#dcae37" stroke="#0e5566" stroke-width="1.6" stroke-linejoin="round"/>`,
GSR:`<path d="M24 7.5l12.5 4.2v9.1c0 9.3-5.6 16-12.5 19.7-6.9-3.7-12.5-10.4-12.5-19.7v-9.1z" fill="none" stroke="#0e5566" stroke-width="3" stroke-linejoin="round"/><path d="M18 24.3l4.2 4.2 8-8.6" fill="none" stroke="#0e5566" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
IP:`<circle cx="24" cy="24" r="15" fill="none" stroke="#0e5566" stroke-width="3" stroke-dasharray="24 6"/>
<path d="M24 9a15 15 0 0 1 12.6 6.9" fill="none" stroke="#17909f" stroke-width="3.2"/>
<path d="M38.4 16.6 41 10.4l-6.6.8z" fill="#17909f"/>
<circle cx="24" cy="24" r="6.2" fill="#dcae37"/>
<path d="M21 24.2l2.3 2.3 4.1-4.8" stroke="#ffffff" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
MR:`<rect x="6" y="4" width="28" height="32" rx="3" fill="#ffffff" stroke="#0e5566" stroke-width="2.8"/>
<rect x="11" y="9" width="18" height="6" rx="2" fill="#17909f" opacity=".22"/>
<path d="M11 20h18M11 25h18M11 30h11" stroke="#17909f" stroke-width="2.6" stroke-linecap="round"/>`,
APC:`<rect x="7" y="5" width="26" height="30" rx="3" fill="#ffffff" stroke="#0e5566" stroke-width="2.8"/>
<rect x="12" y="12" width="15" height="2.8" rx="1.4" fill="#17909f"/>
<rect x="12" y="18" width="11" height="2.8" rx="1.4" fill="#17909f"/>
<rect x="12" y="24" width="13" height="2.8" rx="1.4" fill="#17909f"/>
<path d="M30 34 l-2.5 9 4.5-2.6 2.4 3.2 1.6-9z" fill="#0e5566"/>
<circle cx="34" cy="30" r="7.2" fill="#dcae37"/>
<circle cx="34" cy="30" r="3.2" fill="#ffffff"/>`,
PCC:`<circle cx="11" cy="12" r="4.6" fill="#0e5566"/>
<path d="M3.5 33c0-6 3.4-10 7.5-10s7.5 4 7.5 10z" fill="#17909f"/>
<path d="M17.5 24.5 l7 3" stroke="#17909f" stroke-width="3.6" stroke-linecap="round"/>
<rect x="19" y="23" width="25" height="7" rx="3.5" fill="#ffffff" stroke="#0e5566" stroke-width="2.4"/>
<rect x="36" y="17.5" width="8" height="6" rx="3" fill="#dcae37"/>
<circle cx="36" cy="15.4" r="3.6" fill="#17909f"/>
<rect x="18" y="30" width="27" height="4" rx="2" fill="#0e5566"/>
<rect x="20" y="34" width="3.4" height="7" rx="1.7" fill="#0e5566"/>
<rect x="39.5" y="34" width="3.4" height="7" rx="1.7" fill="#0e5566"/>`,
ACT:`<path d="M36 33 H19 a8.5 8.5 0 0 1 0-17 h9" stroke="#0e5566" stroke-width="4.2" fill="none" stroke-linecap="round"/>
<path d="M24 9.5 l9 6.5 -9 6.5z" fill="#dcae37"/>
<path d="M36 33 v5" stroke="#17909f" stroke-width="4" stroke-linecap="round"/>`,
ICD:`<path d="M4 15 h9 l3 4 h11 v20 H4z" fill="#0e5566"/>
<path d="M14 10 h9 l3 4 h14 v20 H14z" fill="#17909f"/>
<rect x="19" y="20" width="13" height="2.6" rx="1.3" fill="#ffffff"/>
<rect x="19" y="25" width="9" height="2.6" rx="1.3" fill="#ffffff"/>
<rect x="30" y="6.5" width="8" height="3.4" rx="1.7" fill="#dcae37"/>`,
CSS:`<rect x="5" y="13" width="3.6" height="20" rx="1.8" fill="#0e5566"/>
<rect x="8" y="25" width="34" height="5" rx="2.5" fill="#0e5566"/>
<rect x="9" y="19" width="31" height="7" rx="3.5" fill="#ffffff" stroke="#0e5566" stroke-width="2.4"/>
<rect x="31" y="15.5" width="9" height="5.6" rx="2.8" fill="#dcae37"/>
<circle cx="33" cy="13.2" r="3.8" fill="#17909f"/>
<rect x="9" y="30" width="3.4" height="9" rx="1.7" fill="#0e5566"/>
<rect x="37" y="30" width="3.4" height="9" rx="1.7" fill="#0e5566"/>
<rect x="38" y="13" width="3.6" height="14" rx="1.8" fill="#0e5566"/>`,
DAS:`<path d="M12 5 v10 a10.5 10.5 0 0 0 21 0 V5" stroke="#0e5566" stroke-width="3.6" fill="none" stroke-linecap="round"/>
<circle cx="12" cy="5.5" r="2.8" fill="#17909f"/>
<circle cx="33" cy="5.5" r="2.8" fill="#17909f"/>
<path d="M22.5 25.5 v3" stroke="#0e5566" stroke-width="3.6" stroke-linecap="round"/>
<circle cx="22.5" cy="35" r="7.4" fill="#17909f"/>
<circle cx="22.5" cy="35" r="3.2" fill="#ffffff"/>
`,
SAS:`<g transform="rotate(-42 24 24)">
<rect x="3" y="20.5" width="3.4" height="7" rx="1.7" fill="#dcae37"/>
<rect x="6" y="22" width="8" height="4" rx="1" fill="#0e5566"/>
<rect x="13" y="17.5" width="4" height="13" rx="1.6" fill="#dcae37"/>
<rect x="16" y="19" width="18" height="10" rx="2.2" fill="#17909f"/>
<rect x="16" y="19" width="8" height="10" rx="2.2" fill="#0e5566"/>
<rect x="34" y="22.6" width="11" height="2.8" fill="#0e5566"/>
</g>`,
MMS:`<rect x="5" y="20" width="19" height="19" rx="3" fill="#ffffff" stroke="#0e5566" stroke-width="2.8"/>
<rect x="5" y="20" width="19" height="6.4" rx="3" fill="#dcae37"/>
<rect x="12" y="29" width="5" height="2.8" rx="1.4" fill="#17909f"/>
<rect x="13.1" y="27.9" width="2.8" height="5" fill="#17909f"/>
<g transform="rotate(-38 33 19)">
<rect x="24" y="14.5" width="19" height="9" rx="4.5" fill="#17909f"/>
<path d="M24 19a4.5 4.5 0 0 1 4.5-4.5h5v9h-5A4.5 4.5 0 0 1 24 19z" fill="#0e5566"/>
</g>`,
EFS:`<rect x="16" y="16" width="16" height="25" rx="7" fill="#0e5566"/>
<rect x="16" y="25" width="16" height="6" fill="#dcae37"/>
<rect x="18.5" y="8.5" width="11" height="4.6" rx="2.3" fill="#17909f"/>
<path d="M19 12.6 h12" stroke="#17909f" stroke-width="3.4" stroke-linecap="round"/>
<rect x="33" y="10.5" width="6" height="3.4" rx="1.7" fill="#17909f"/>
<path d="M36 14 q6 6 2 13 q-2 4-6 4" stroke="#17909f" stroke-width="3.2" fill="none" stroke-linecap="round"/>
<rect x="13" y="39" width="22" height="4" rx="2" fill="#0e5566"/>
<path d="M8 34 q5-4 2.5-9.5 q5.5 3 5.5 8 q0 3.5-8 1.5z" fill="#dcae37"/>`,
IPC:`<path d="M27 4 h9 v4.6 h-4.4 v7" stroke="#0e5566" stroke-width="3.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M31.4 15.6 v2.6" stroke="#0e5566" stroke-width="3.8" stroke-linecap="round"/>
<path d="M31.4 21 q3.4 4.2 0 7 q-3.4-2.8 0-7z" fill="#17909f"/>
<path d="M36 24 q2.8 3.6 0 6 q-2.8-2.4 0-6z" fill="#17909f"/>
<circle cx="24" cy="27" r="2.6" fill="#ffffff"/>
<circle cx="19" cy="23" r="2" fill="#ffffff"/>
<circle cx="27" cy="33" r="1.5" fill="#ffffff"/>
<rect x="8" y="21" width="3.6" height="8" rx="1.8" fill="#dcae37"/>
<rect x="11.6" y="19" width="3.6" height="8.4" rx="1.8" fill="#dcae37"/>
<rect x="15.2" y="19.4" width="3.6" height="8.4" rx="1.8" fill="#dcae37"/>
<rect x="18.8" y="21" width="3.6" height="8" rx="1.8" fill="#dcae37"/>
<path d="M8 28 q10-3 18 2 q2 4-2 6 q-4 3-9 1 q-5-2-7-9z" fill="#dcae37"/>
<rect x="5" y="37" width="23" height="3.4" rx="1.7" fill="#0e5566"/>`,
OGM:`<rect x="23" y="3" width="2.6" height="11" fill="#0e5566"/>
<path d="M25.6 3.5 h8.4 l-2.6 3.4 2.6 3.4 h-8.4z" fill="#dcae37"/>
<rect x="8" y="13" width="32" height="30" rx="3" fill="#0e5566"/>
<rect x="20.5" y="17" width="7" height="3.4" fill="#ffffff"/>
<rect x="22.7" y="14.8" width="2.6" height="7.8" fill="#ffffff"/>
<rect x="12.5" y="24" width="5" height="4.4" rx="1" fill="#17909f"/>
<rect x="21.5" y="24" width="5" height="4.4" rx="1" fill="#17909f"/>
<rect x="30.5" y="24" width="5" height="4.4" rx="1" fill="#17909f"/>
<rect x="12.5" y="31" width="5" height="4.4" rx="1" fill="#17909f"/>
<rect x="30.5" y="31" width="5" height="4.4" rx="1" fill="#17909f"/>
<rect x="20" y="30" width="8" height="13" rx="1.6" fill="#17909f"/>`,
CAI:`<rect x="10" y="9" width="28" height="34" rx="2.5" fill="#17909f"/>
<rect x="8" y="5" width="32" height="5" rx="2.5" fill="#0e5566"/>
<rect x="14" y="13" width="6" height="6" rx="1.2" fill="#ffffff"/>
<rect x="28" y="13" width="6" height="6" rx="1.2" fill="#ffffff"/>
<rect x="14" y="23" width="6" height="6" rx="1.2" fill="#ffffff"/>
<rect x="28" y="23" width="6" height="6" rx="1.2" fill="#ffffff"/>
<rect x="18" y="32" width="12" height="11" rx="1.6" fill="#0e5566"/>
<rect x="16" y="30" width="16" height="3.4" rx="1.7" fill="#dcae37"/>
<circle cx="26.6" cy="38" r="1.3" fill="#dcae37"/>`,
WFM:`<circle cx="13" cy="12" r="4.8" fill="#0e5566"/>
<path d="M5 31c0-6.5 3.6-11 8-11s8 4.5 8 11z" fill="#17909f"/>
<rect x="6" y="31" width="36" height="4.4" rx="2.2" fill="#dcae37"/>
<rect x="9" y="35.4" width="3.4" height="7" rx="1.7" fill="#0e5566"/>
<rect x="35.6" y="35.4" width="3.4" height="7" rx="1.7" fill="#0e5566"/>
<rect x="24" y="17" width="17" height="12" rx="2" fill="#0e5566"/>
<rect x="26.5" y="19.5" width="12" height="7" rx="1" fill="#17909f"/>
<rect x="30.5" y="29" width="4" height="2.2" fill="#0e5566"/>`,
IMT:`<rect x="5" y="8" width="21" height="32" rx="3" fill="#0e5566"/>
<rect x="9" y="13" width="13" height="5" rx="2.5" fill="#17909f"/>
<rect x="9" y="21.5" width="13" height="5" rx="2.5" fill="#17909f"/>
<rect x="9" y="30" width="13" height="5" rx="2.5" fill="#dcae37"/>
<path d="M26 15 h7 M26 24 h7 M26 33 h7" stroke="#dcae37" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="38" cy="15" r="4" fill="#17909f"/>
<circle cx="38" cy="24" r="4" fill="#0e5566"/>
<circle cx="38" cy="33" r="4" fill="#dcae37"/>`,
QPI:`<rect x="4" y="39" width="40" height="3.6" rx="1.8" fill="#0e5566"/>
<rect x="7" y="28" width="8" height="11" rx="2" fill="#17909f"/>
<rect x="19" y="21" width="8" height="18" rx="2" fill="#0e5566"/>
<rect x="31" y="13" width="8" height="26" rx="2" fill="#dcae37"/>
<path d="M10 22 L21 15 L30 17 L38 8" stroke="#17909f" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M33 7 h7 v6.6z" fill="#17909f"/>`,
REF:`<path d="M24 15 C20 11 14 10 6 11 v24 c8-1 14 0 18 3z" fill="#17909f"/>
<path d="M24 15 c4-4 10-5 18-4 v24 c-8-1-14 0-18 3z" fill="#0e5566"/>
<path d="M24 15 v23" stroke="#ffffff" stroke-width="2.2"/>
<rect x="10" y="17" width="9" height="2.2" rx="1.1" fill="#ffffff" opacity=".85"/>
<rect x="10" y="22" width="7" height="2.2" rx="1.1" fill="#ffffff" opacity=".85"/>
<rect x="29" y="17" width="9" height="2.2" rx="1.1" fill="#ffffff" opacity=".7"/>
<rect x="29" y="22" width="7" height="2.2" rx="1.1" fill="#ffffff" opacity=".7"/>
<path d="M24 13 v11 l-3-2.2 -3 2.2 v-11z" fill="#dcae37"/>`,
ATH:`<path d="M24 9 L43 18 L24 27 L5 18 Z" fill="#0e5566"/>
<path d="M13 22.5 v8.5 c0 4.2 5 7.5 11 7.5 s11-3.3 11-7.5 v-8.5" fill="none" stroke="#17909f" stroke-width="3.4" stroke-linecap="round"/>
<path d="M39 20 v9" stroke="#dcae37" stroke-width="2.6" stroke-linecap="round"/>`,
SIP:`<path d="M7 41 l9.5-9.5 4 4 L11 45 Z" fill="#0e5566"/>
<path d="M20.5 29.5 L37 13 l4 4 -16.5 16.5 Z" fill="#17909f"/>
<path d="M37 13 l4-4 4 4 -4 4 Z" fill="#dcae37"/>`,
SER:`<rect x="5" y="10" width="38" height="26" rx="4" fill="#0e5566"/>
<path d="M21 17.5 L31.5 23 L21 28.5 Z" fill="#ffffff"/>
<rect x="14" y="39" width="20" height="3.4" rx="1.7" fill="#17909f"/>`,
RSK:`<path d="M24 6 L40 12 v11 c0 9-7 15-16 19 -9-4-16-10-16-19 V12 Z" fill="#0e5566"/>
<path d="M24 16 v9" stroke="#dcae37" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="24" cy="31" r="2.2" fill="#dcae37"/>`,

  S2A:`<path d="M24 9 l5.5 9.5 h-3.6 l4.6 8.5 h-13 l4.6 -8.5 h-3.6 z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 34 h20 M17 39 h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`,
  LEC:`<rect x="4.5" y="8" width="39" height="24" rx="4.5" fill="#0e5566"/>
<rect x="8.5" y="11.5" width="31" height="17" rx="2.2" fill="#ffffff"/>
<path d="M12 16.5h13M12 21h8" stroke="#17909f" stroke-width="2.6" stroke-linecap="round"/>
<path d="M28 15.8l5 3.1-5 3.1z" fill="#dcae37"/>
<path d="M24 32v5.5" stroke="#0e5566" stroke-width="3.4" stroke-linecap="round"/>
<path d="M14.5 40.5h19" stroke="#17909f" stroke-width="3.4" stroke-linecap="round"/>`,
  S2B:`<circle cx="24" cy="17" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 40 a12 12 0 0 1 24 0" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M24 29 v9" stroke="#dcae37" stroke-width="3" stroke-linecap="round"/>`,
};
const nAr=(n,one,many)=> (n>=3 && n<=10) ? (n+' '+many) : (n+' '+one);
function thumbEp(ep,part){ return ep?('thumbs/ep'+ep+(part?('-p'+part):'')+'.webp'):''; }
function thumbUk(key){ return key?('thumbs/u-'+String(key).replace(/\./g,'')+'.webp'):''; }
const IMGICONS={MR:'icons/mr.svg',RSK:'icons/rsk.svg',OVR:'icons/ovr.svg'};
if(!ICONS.INT) ICONS.INT=ICONS.S2A||ICONS.LEC||'';
function chapIcon(code){ if(IMGICONS[code]) return `<img class="icimg" src="${IMGICONS[code]}" alt="" aria-hidden="true">`; const p=ICONS[code]; return p?`<svg viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`:''; }

const EXTRA_CH=['GSR','APP','RSK','OVR'];
const GROUPS=[
  {t:'الحكم والقيادة', chs:['APC','OGM','QPI']},
  {t:'التعليم والبحث', chs:['ATH']},
  {t:'رعاية المريض', chs:['PCC','ACT','ICD','CSS','SAS']},
  {t:'الخدمات المساندة والأدوية', chs:['DAS','MMS']},
  {t:'السلامة ومكافحة العدوى', chs:['EFS','IPC']},
  {t:'القوى العاملة والمجتمع والمعلومات', chs:['WFM','CAI','IMT']},
  {t:'أقسام إضافية', chs:['GSR','APP','RSK','OVR']},
  {t:'مراجع', chs:['REF']}
];

const SERCH={S2A:1,S2B:1,INT:1};
function isSer(s){ return !!(s&&SERCH[s.ch]); }
function vidTotal(){ return Object.keys(VIDS).filter(c=>{const s=BY[c]; return !isSer(s);}).length; }
function vidCount(ch){ let n=0; for(const c in VIDS){ const s=BY[c]; if(s?s.ch===ch:c.slice(0,3)===ch) n++; } return n; }
function secVidCount(c){ return (c.codes||[]).filter(k=>VIDS[k]).length; }
function chapPoster(x){
  const ch=String(x||'').toUpperCase().split(/[.-]/)[0];
  if(!ch) return '';
  const keys=Object.keys(VIDS).filter(k=>k.split('.')[0]===ch && VIDS[k] && VIDS[k].thumb);
  keys.sort((a,b)=>String(a).localeCompare(String(b)));
  return keys.length?VIDS[keys[0]].thumb:'';
}
function formVid(code){ return (code&&(FVIDS[code]||VIDS[code]))||null; }
function vidOK(code){ const v=VIDS[code]; return (v&&!v.soon)?v:null; }
function vidSoon(code){ const v=VIDS[code]; return !!(v&&v.soon); }
function vparts(v){ return (v&&Array.isArray(v.parts)&&v.parts.length)?v.parts:[v]; }
function epLbl(code,withCh){ const b=BY[code]; if(!(b&&typeof b.n==='number'&&b.n>0)) return ''; const tot=DATA.standards.filter(x=>x.ch===b.ch&&!x.frm&&vidOK(x.code)).length; return (withCh?b.ch+' · ':'')+'حلقة '+arNum(b.n)+(tot>=b.n?' من '+arNum(tot):''); }
function arNum(n){ return String(n).replace(/\d/g,d=>'\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+d]); }
function unitCount(ch){ return UNITS.filter(u=>u.ch===ch).length; }

function lastRoutes(){ try{ return JSON.parse(localStorage.getItem('glast')||'{}')||{}; }catch(e){ return {}; } }
function placeLabel(hash){
  const p=String(hash||'').replace(/^#\//,'').split('/');
  if(p[0]==='c'&&p[1]) return 'فصل '+p[1]+(CH[p[1]]?' — '+CH[p[1]].ar:'');
  if(p[0]==='s'&&p[1]) return (p[1].indexOf('INT.')===0?'حلقة ':'معيار ')+p[1].replace('-frm','');
  if(p[0]==='lec') return p[1]?('محاضرات '+(p[1]==='u'?'الوحدات':'المستشفيات')):'المحاضرات';
  if(p[0]==='map') return 'خريطة الكتاب';
  if(p[0]==='v') return 'مكتبة الفيديوهات';
  if(p[0]==='cov') return 'خريطة التغطية';
  if(p[0]==='frm') return 'مكتبة النماذج';
  if(p[0]==='f'&&p[1]) return 'معاينة '+p[1];
  if(p[0]==='mr') return 'الملف الطبي';
  if(p[0]==='ip') return 'مشاريع التحسين';
  if(p[0]==='rm') return 'إدارة المخاطر — النسخة المعدلة';
  if(p[0]==='mr'&&p[1]==='pdf') return 'عارض الملف الطبي';
  if(p[0]==='frm'&&p[1]&&MRPAGES[p[1]]) return MRPAGES[p[1]].t;
  if(p[0]==='p'&&p[1]) return 'ورقة معيار '+String(p[1]).replace('u:','');
  if(p[0]==='u'&&p[1]==='s'&&p[2]) return 'معيار وحدات '+p[2];
  if(p[0]==='u'&&p[1]==='c'&&p[2]) return 'فصل '+p[2];
  if(p[0]==='u'&&p[1]) return 'معيار وحدات '+p[1];
  if(p[0]==='u') return 'معايير الوحدات';
  return 'الرئيسية';
}
function routeSection(h){ const a=String(h||'').replace(/^#\/?/,'').split('/')[0]; return (window.ROUTE_SECTION||{})[a]||null; }
function hospRoute(h){ return routeSection(h)==='h'; }
function remember(a,h){ const href='#/'+h; const side=routeSection(href); if(!side) return; try{ const o=lastRoutes(); o[side]=href; localStorage.setItem('glast',JSON.stringify(o)); }catch(e){} }

/* ---------- عارض PDF داخل التطبيق (شغال على أندرويد وآيفون) ---------- */
const PDFJS_URL='vendor/pdf.min.js', PDFJS_WORKER='vendor/pdf.worker.min.js';
let pdfLibP=null, pdfDocCache={}, pdfDocKeys=[];
function pdfLib(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(pdfLibP) return pdfLibP;
  pdfLibP=new Promise(function(res,rej){
    const s=document.createElement('script');
    s.src=PDFJS_URL; s.async=true;
    s.onload=function(){ try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS_WORKER; res(window.pdfjsLib); }catch(e){ rej(e); } };
    s.onerror=function(){ pdfLibP=null; rej(new Error('pdfjs-load')); };
    document.head.appendChild(s);
  });
  return pdfLibP;
}
function pdfDoc(src){
  if(pdfDocCache[src]) return pdfDocCache[src];
  const p=pdfLib().then(function(lib){ return lib.getDocument({url:src,isEvalSupported:false,useSystemFonts:false,standardFontDataUrl:'vendor/standard_fonts/'}).promise; });
  pdfDocCache[src]=p; pdfDocKeys.push(src);
  if(pdfDocKeys.length>4){
    const old=pdfDocKeys.shift(), d=pdfDocCache[old]; delete pdfDocCache[old];
    if(d&&d.then) d.then(function(x){ try{ x.destroy(); }catch(e){} }).catch(function(){});
  }
  return p;
}
function pdfReader(src,page,label,nav){
  const n=+page||1;
  const navHtml=nav?'<div class="pdfnav"><button type="button" class="vbtn" onclick="pdfPage(this,-1)">\u2039</button>'
    +'<span class="pdfnum">صفحة '+arNum(n)+'</span>'
    +'<button type="button" class="vbtn" onclick="pdfPage(this,1)">\u203a</button></div>':'';
  return '<div class="pdfbox" data-pdf="'+esc(src)+'" data-page="'+n+'" data-zoom="1" data-label="'+esc(label||'الصفحة')+'">'
    +'<div class="pdfsc"><div class="pdfmsg">بحمّل '+esc(label||'الصفحة')+'\u2026</div><canvas></canvas></div>'
    +'<div class="pdfbar">'+navHtml
    +'<button type="button" class="vbtn" onclick="pdfZoom(this,-1)">\u062a\u0635\u063a\u064a\u0631 \u2212</button>'
    +'<span class="pdfpc">100%</span>'
    +'<button type="button" class="vbtn" onclick="pdfZoom(this,1)">\u062a\u0643\u0628\u064a\u0631 +</button></div></div>';
}
function paintPdf(box){
  const src=box.getAttribute('data-pdf'), page=+box.getAttribute('data-page')||1, zoom=+box.getAttribute('data-zoom')||1;
  const sc=box.querySelector('.pdfsc'), cv=box.querySelector('canvas'), msg=box.querySelector('.pdfmsg');
  if(!sc||!cv) return;
  const w=Math.max(220,sc.clientWidth||300)*zoom;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  let settled=false;
  const slow=setTimeout(function(){
    if(settled) return;
    if(msg) msg.innerHTML='الصفحة بتاخد وقت أطول من المعتاد — يمكن النت بطيء. <button type="button" class="vbtn" onclick="pdfRetry(this)">جرّب تاني</button>';
  },12000);
  pdfDoc(src).then(function(doc){
    box.setAttribute('data-pages',doc.numPages); paintPdfNum(box);
    return doc.getPage(Math.min(Math.max(1,page),doc.numPages)).then(function(pg){
      const v1=pg.getViewport({scale:1});
      const vp=pg.getViewport({scale:(w/v1.width)*dpr});
      cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
      cv.style.width=Math.round(w)+'px'; cv.style.height='auto';
      const ctx=cv.getContext('2d');
      try{ ctx.direction='ltr'; }catch(e){}
      return pg.render({canvasContext:ctx,viewport:vp}).promise;
    });
  }).then(function(){
    settled=true; clearTimeout(slow);
    if(msg&&msg.parentNode) msg.parentNode.removeChild(msg);
    box.classList.add('ok'); box.classList.remove('fail');
  }).catch(function(){
    settled=true; clearTimeout(slow);
    box.classList.add('fail');
    if(msg) msg.innerHTML='مش قادر أعرض الصفحة جوه التطبيق. اضغط الزرار اللي فوق عشان تفتحها في عارض الملفات.';
  });
}
function pdfRetry(btn){
  const box=btn&&btn.closest?btn.closest('.pdfbox'):null; if(!box) return;
  const src=box.getAttribute('data-pdf');
  if(pdfDocCache[src]){
    const d=pdfDocCache[src]; delete pdfDocCache[src];
    try{ d.then(function(x){ try{ x.destroy(); }catch(e){} }).catch(function(){}); }catch(e){}
  }
  const i=pdfDocKeys.indexOf(src); if(i>=0) pdfDocKeys.splice(i,1);
  const msg=box.querySelector('.pdfmsg');
  if(msg) msg.textContent='بحمّل '+(box.getAttribute('data-label')||'الصفحة')+'\u2026';
  paintPdf(box);
}
function fillPdfViews(){
  const list=document.querySelectorAll('.pdfbox[data-pdf]');
  for(let i=0;i<list.length;i++){
    const b=list[i];
    if(b.getAttribute('data-painted')==='1') continue;
    b.setAttribute('data-painted','1');
    paintPdf(b);
  }
}
function pdfZoom(btn,d){
  const box=btn.closest('.pdfbox'); if(!box) return;
  const steps=[1,1.5,2,2.5,3,4];
  let z=+box.getAttribute('data-zoom')||1, i=steps.indexOf(z); if(i<0) i=0;
  i=Math.min(steps.length-1,Math.max(0,i+d)); z=steps[i];
  box.setAttribute('data-zoom',z);
  const pc=box.querySelector('.pdfpc'); if(pc) pc.textContent=Math.round(z*100)+'%';
  paintPdf(box);
}
function paintPdfNum(box){
  const el=box.querySelector('.pdfnum'); if(!el) return;
  const p=+box.getAttribute('data-page')||1, t=+box.getAttribute('data-pages')||0;
  el.textContent=t?('صفحة '+arNum(p)+' من '+arNum(t)):('صفحة '+arNum(p));
}
function pdfPage(btn,d){
  const box=btn.closest('.pdfbox'); if(!box) return;
  const t=+box.getAttribute('data-pages')||1;
  let p=(+box.getAttribute('data-page')||1)+d;
  p=Math.min(Math.max(1,p),t);
  box.setAttribute('data-page',p);
  paintPdfNum(box);
  const sc=box.querySelector('.pdfsc'); if(sc) sc.scrollTop=0;
  paintPdf(box);
}

const BOOKS=[
 {key:'h',file:'handbook2025.pdf',ready:true,title:'دليل معايير جهار — المستشفيات',sub:'الكتاب الكامل · افتحه واقرأ منه أو روح لصفحة معينة'},
 {key:'u',file:'handbook-phc.pdf',ready:true,title:'دليل معايير جهار — وحدات الرعاية الأولية',sub:'الكتاب الكامل · دليل معايير اعتماد مراكز الرعاية الأولية 2025'},
 {key:'ph',file:'prov-hospitals.pdf',ready:true,entry:1,title:'دليل الاعتماد المبدئي — المستشفيات',sub:'معايير الاعتماد المبدئي للمستشفيات 2025 · النسخة العربية الرسمية'},
 {key:'pu',file:'prov-phc.pdf',ready:true,entry:5,title:'دليل الاعتماد المبدئي — الرعاية الأولية',sub:'معايير الاعتماد المبدئي لوحدات الرعاية الأولية 2025 · النسخة العربية الرسمية'}
];
const BOOK_OFF=(PAGES.OFF||{h:2,u:1});
/* 2026-12-25: الدليل الكامل للمستشفيات مقسّم ملفات ١٠ صفحات — الصفحة تفتح ملفها على نفس الرقم */
const BOOK_SPLIT={h:{chunk:10,pages:406,dir:'book-h/'}};
function splitFor(side,page){
  const sp=BOOK_SPLIT[side]; if(!sp) return null;
  const p=Math.min(Math.max(1,+page||1),sp.pages);
  const start=Math.floor((p-1)/sp.chunk)*sp.chunk+1, end=Math.min(start+sp.chunk-1,sp.pages);
  const pad=function(x){ let t=String(x); while(t.length<3) t='0'+t; return t; };
  return {file:sp.dir+'p'+pad(start)+'-'+pad(end)+'.pdf', local:p-start+1};
}
function printedPage(side,pdf){
  const off=(side==='ph'||side==='pu')?0:((side==='u')?BOOK_OFF.u:BOOK_OFF.h);
  return Math.max(1,(+pdf||1)-off);
}
function bookFor(s){
  const h=(PAGES.H||{})[s.code];
  if(h) return {side:'h',page:h,shown:printedPage('h',h)};
  const u=(PAGES.U||{})[s.code];
  if(u) return {side:'u',page:u,shown:printedPage('u',u)};
  return null;
}
function reqCount(code){ return DATA.standards.filter(s=>s.ch===code&&s.req).length; }
const ATH_NOTE='تنويه: معايير فصل ATH تنطبق على المستشفيات الأكاديمية والتعليمية، وده نص الدليل ص٣٦٤. والدليل بيذكر الفصل في المقدمة ص٥ بوصفه «when applicable»، ولو المستشفى مش تعليمي فالمعيار اللي خارج نطاق المنشأة بيتسجّل «Not applicable» وبيتشال من البسط والمقام في حساب الدرجة (دليل التقييم ص١٥).';
function athNote(){ return `<div class="note ath-note">${esc(ATH_NOTE)}</div>`; }
function pageTag(code){ const b=bookFor({code:code}); return b?`<span class="tag pg">\u0635 ${b.shown}</span>`:''; }
function bookPage(side,page){
  const b=BOOKS.find(x=>x.key===side)||BOOKS[0];
  const n=+page||1;
  const sp=printedPage(side,n);
  const spx=splitFor(side,n);
  const rsrc=spx?spx.file:b.file, rpage=spx?spx.local:n;
  return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 الدليل الكامل</div>
    <section class="detail">
      <div class="kicker">${esc(b.title)} · صفحة ${sp}</div>
      <div class="actions">
        <a class="btn" href="${esc(b.file)}#page=${n}" target="_blank" rel="noopener">افتح الصفحة في عارض الملفات</a>
        <a class="btn alt" href="${esc(b.file)}" download>نزّل الدليل كامل</a>
      </div>
      <div class="reader">${pdfReader(rsrc,rpage,'صفحة '+sp)}</div>
      <div class="actions">
        ${n>1?`<a class="btn alt" href="#/b/${side}/${n-1}">\u2039 الصفحة السابقة</a>`:''}
        <a class="btn alt" href="#/b/${side}/${n+1}">الصفحة التالية \u203a</a>
      </div>
      <div class="note">صفحة ${sp} من ${esc(b.title)} — رقم الصفحة المطبوع في الدليل. لو الصفحة مش ظاهرة جوه التطبيق، اضغط «افتح الصفحة في عارض الملفات».</div>
    </section>`;
}

function bookCard(key){
  const b=BOOKS.find(x=>x.key===key);
  if(!b) return '';
  const iconMap={h:'REF',u:'WFM',ph:'OGM',pu:'WFM'};
  const icon=chapIcon(iconMap[key]||'REF');
  const inner=`<span class="ich">${icon}</span><span class="bx"><b>${esc(b.title)}</b><span>${esc(b.sub)}</span></span>${b.ready?'<span class="uch">\u2039</span>':''}`;
  const href=(b.entry?'#/b/'+b.key+'/'+b.entry:b.file);
  return b.ready
    ? `<a class="bookcard" href="${esc(href)}"${b.entry?'':' target="_blank" rel="noopener"'}>${inner}</a>`
    : `<div class="bookcard off">${inner}</div>`;
}

function chapCount(){
  const used=new Set();
  GROUPS.forEach(g=>g.chs.forEach(c=>{ if(CH[c]&&!CH[c].hide&&EXTRA_CH.indexOf(c)<0) used.add(c); }));
  DATA.chapters.forEach(c=>{ if(!used.has(c.code)&&!(CH[c.code]&&CH[c.code].hide)&&!SERCH[c.code]&&EXTRA_CH.indexOf(c.code)<0) used.add(c.code); });
  return used.size;
}

function quizEntryCard(){
  return `<div class="booksec"><a class="bookcard" href="#/qz"><span class="ich">${chapIcon('QPI')}</span><span class="bx"><b>الكويزات</b><span>كويزات المستشفى والوحدات والتدريب · لكل كويز زرار فتح وزرار نسخ لينك</span></span><span class="uch">\u2039</span></a></div>`;
}
function newEntryCard(){
  return `<div class="booksec"><a class="bookcard" href="#/new"><span class="ich">${chapIcon('REF')}</span><span class="bx"><b>الجديد في التطبيق</b><span>آخر الحلقات والتحديثات — مرتبة بالأحدث</span></span><span class="uch">\u2039</span></a></div>`;
}

function newPage(){
  const items=((NEW&&NEW.items)||[]).filter(x=>x&&x.code);
  const days=[], seen={};
  items.forEach(x=>{ const d=x.d||''; if(!seen[d]){ seen[d]=[]; days.push(d); } if(seen[d].length<8) seen[d].push(x); });
  const blocks=days.slice(0,5).map(d=>{
    const rows=seen[d].map(x=>{
      const v=VIDS[x.code]||{}, s=BY[x.code]||{};
      const t=v.title||(s&&s.ar)||x.code, dur=v.dur||'';
      return `<a class="vrow" href="#/s/${esc(x.code)}"><span class="vcode">${esc(x.code)}</span><span class="vtt">${ltr(t)}</span><span class="vdur">${esc(dur)}</span></a>`;
    }).join('');
    const n=items.filter(y=>(y.d||'')===d).length;
    return `<h2 class="sec">${esc(arDate(d))} — ${nAr(n,'تحديث','تحديث')}</h2><div class="vlist">${rows}</div>`;
  }).join('');
  const when=(typeof APPMETA!=='undefined'&&APPMETA&&APPMETA.updated)?arDate(APPMETA.updated):'';
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 الجديد في التطبيق</div>
    <div class="note">آخر التحديثات على المحتوى، من سجل النشر نفسه — الأحدث الأول${when?' · آخر تحديث للمحتوى: '+esc(when):''}.</div>
    ${blocks||'<div class="empty">مفيش تحديثات مسجّلة لسه.</div>'}`;
}

function start(){
  const pols=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&(s.text||s.sum)&&!s.expl).length;
  const expl=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&s.expl).length;
  const epsN=vidEps().length;
  const units=UNITS.length;
  const uchs=unitChapters().length;
  const hk=epKeys(), uk=unitKeysOf(), hst=hospStdStat(hk);
  const last=lastRoutes();
  const card=(key,root,icon,title,stats,extra)=>{
    const back=(last[key]&&last[key]!==root&&(key!=='h'||hospRoute(last[key])))?last[key]:null;
    return `<div class="stilewrap sw-${key}">
      <a class="stile" href="${esc(back||root)}">
        <span class="ticon">${icon}</span>
        <b>${title}</b>
        <span class="tn">${stats}</span>
        ${extra||''}
        ${back?`<span class="tlast">آخر مكان: ${esc(placeLabel(back))}</span>`:''}
      </a>
      ${back?`<a class="cfresh" href="${root}">ارجع للرئيسية</a>`:''}
    </div>`;
  };
  return `<section class="hero hstart">
      <h1>جهار في جيبك</h1>
      <p>معايير جهار GAHAR 2025 — اختار القسم اللي عايز تبدأ منه</p>
    </section>
    ${quizEntryCard()}
    ${newEntryCard()}
    <div class="stiles">
      ${card('h','#/h',chapIcon('OGM'),'المستشفيات',`${nAr(pols,'سياسة استرشادية','سياسة استرشادية')} · ${nAr(expl,'نص شرح','نص شرح')} · ${nAr(epsN,'فيديو','فيديو')}`,`<span class="tc">شاهدت ${hst.seen} من ${nAr(hst.total,'معيار بفيديو','معيار بفيديو')}</span>`)}
      ${card('u','#/u',chapIcon('WFM'),'وحدات الرعاية الأولية',`${nAr(units,'فيديو','فيديوهات')} · ${nAr(uchs,'فصل','فصول')}`,`<span class="tc">شاهدت ${watchedIn(uk)} من ${uk.length}</span>`)}
      ${lecCard()}
      ${card('mr','#/mr',chapIcon('MR'),'الملف الطبي','٩ ملفات · 465 صفحة','<span class="tc">نماذج الملف الطبي ومقارنتها بمعايير جهار</span>')}
      ${card('ip','#/ip',chapIcon('IP'),'مشاريع التحسين','تحسين مستمر · دورات PDSA','<span class="tc">١٢ حلقة شرح · ومشاريع من الميدان</span>')}
      ${card('rm','#/rm',chapIcon('RSK'),'إدارة المخاطر — النسخة المعدلة','١٢ حلقة تدريبية','<span class="tc">دينا عادل، مسؤول التدريب بإدارة سلامة المرضى</span>')}
      ${card('quiz','#/qz',chapIcon('QPI'),'الكويز','كويز المستشفى وكويز الوحدات · تصحيح فوري وسبب من المعيار','<span class="tc">يفتح جوه التطبيق</span>')}
    </div>
    <section class="s2sec">
      <h2 class="sec">سلاسل تدريبية مستقلة</h2>
      <div class="s2note">سلاسل لوحدها، بره كتاب المستشفيات وكتاب الوحدات — على مجالات وحدات الرعاية الأولية.</div>
      <a class="sercard" href="#/c/S2A"><span class="sercard-i">${chapIcon('S2A')}</span><span class="sercard-t"><b>إزاي تعدّي المعيار</b><span>${nAr((CH.S2A||{}).n||14,'حلقة','حلقات')} · من مكافحة العدوى لحد ثقافة الرعاية المتمركزة حول المريض</span></span><span class="sercard-g">\u2039</span></a>
      <a class="sercard" href="#/c/S2B"><span class="sercard-i">${chapIcon('S2B')}</span><span class="sercard-t"><b>مؤشرات الأداء</b><span>${nAr((CH.S2B||{}).n||8,'حلقة','حلقات')} · من تحديد المؤشر لحد استدامة التحسين</span></span><span class="sercard-g">\u2039</span></a>
    </section>
    <div class="booksec"><h2 class="sec">الكتب الكاملة</h2><a class="bookcard" href="#/lib"><span class="ich">${chapIcon('REF')}</span><span class="bx"><b>مكتبة معايير GAHAR</b><span>٤ كتب · دليل المعايير ودليل الاعتماد المبدئي</span></span><span class="uch">\u2039</span></a></div>
    ${isStandalone()?'':'<div class="instlink"><button class="vbtn alt" onclick="paintInstall()">تثبيت التطبيق على الموبايل</button><span>يفتح من الأيقونة، ويشتغل من غير نت</span></div>'}`;
}

function hospVidBlock(){
  if(!VIDS_READY||!Object.keys(VIDS).length) return '';
  const eps=vidEps().filter(x=>x.codes[0]!=='MAP');
  const rows=eps.map(x=>{
    const c=x.codes[0], s=BY[c], t=s?s.ar:c, d=(VIDS[c]||{}).dur||'';
    return `<a class="vrow" href="#/s/${esc(c)}${(s&&s.frm)?'-frm':''}"><span class="vcode">${esc(c)}</span><span class="vtt">${ltr(t)}</span><span class="vdur">${esc(d)}</span></a>`;
  }).join('');
  const _stdN=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&!SERCH[s.ch]&&EXTRA_CH.indexOf(s.ch)<0&&VIDS[s.code]).length;
  const _extN=DATA.standards.filter(s=>!s.frm&&(s.ch==='GSR'||s.ch==='APP')&&VIDS[s.code]).length;
  return `<details class="vblock"><summary>فيديوهات المستشفيات <span class="vn">${nAr(eps.length,'فيديو','فيديو')} — ${nAr(_stdN,'معيار','معايير')} + ${nAr(_extN,'بند سلامة وملحق','بند سلامة وملحق')} + باقي السلاسل</span></summary><div class="vlist">${rows}</div></details>`;
}
function unitVidBlock(){
  if(!UNITS.length) return '';
  const rows=UNITS.map(u=>`<a class="vrow" href="#/u/${esc(u.key)}"><span class="vcode">${esc(u.key)}</span><span class="vtt">${esc(unitTitle(u))}</span></a>`).join('');
  return `<details class="vblock"><summary>فيديوهات الوحدات <span class="vn">${nAr(UNITS.length,'فيديو','فيديوهات')}</span></summary><div class="vlist">${rows}</div></details>`;
}

function home(){
  const pols=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&(s.text||s.sum)).length;
  const vids=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&!SERCH[s.ch]&&EXTRA_CH.indexOf(s.ch)<0&&VIDS[s.code]).length;
  const extVids=DATA.standards.filter(s=>!s.frm&&(s.ch==='GSR'||s.ch==='APP')&&VIDS[s.code]).length;
  const units=UNITS.length;
  const missN=VIDS_READY?DATA.standards.filter(s=>!s.frm&&s.ch!=='REF'&&!SERCH[s.ch]&&EXTRA_CH.indexOf(s.ch)<0&&!VIDS[s.code]).length:'—';
  const used=new Set();
  const groups=GROUPS.map(g=>({t:g.t,chs:g.chs.filter(c=>CH[c]&&!CH[c].hide)})).filter(g=>g.chs.length);
  groups.forEach(g=>g.chs.forEach(c=>used.add(c)));
  const rest=DATA.chapters.map(c=>c.code).filter(c=>!used.has(c)&&!(CH[c]&&CH[c].hide)&&!SERCH[c]);
  if(rest.length) groups.push({t:'فصول أخرى',chs:rest});
  const gcards=g=>g.chs.map(code=>{
      const c=CH[code], cw=epKeys(code);
      const pn=c.codes?'سياسة':(code==='APP'?'ملحق':(DATA.standards.some(s=>s.ch===code && !s.frm && (s.pid||s.text||s.sum))?'سياسة':(code==='GSR'?'بند سلامة':'معيار')));
      const bits=[(c.n?nAr(c.n,pn,pn==='سياسة'?'سياسات':(pn==='بند سلامة'?'بنود سلامة':(pn==='ملحق'?'ملاحق':'معايير'))):(cw.length?'فيديو الشرح':'قريبًا'))];
      if(cw.length && c.n) bits.push(nAr(cw.length,'حلقة','حلقات'));
      return `<a class="tch" href="#/c/${code}"><span class="ticon">${chapIcon(code)}</span><b>${esc(c.ar)}</b><span class="tn">${(c.n?nAr(c.n,pn,pn==='سياسة'?'سياسات':(pn==='بند سلامة'?'بنود سلامة':(pn==='ملحق'?'ملاحق':'معايير'))):(cw.length?'فيديو الشرح':'قريبًا'))}${reqCount(code)?` · ${nAr(reqCount(code),'مستند مطلوب','مستندات مطلوبة')}`:''}${(cw.length&&c.n)?' · '+nAr(cw.length,'حلقة','حلقات'):''}</span>${cw.length&&watchedIn(cw)?`<span class="tc">شوهد ${watchedIn(cw)} من ${nAr(cw.length,'حلقة','حلقات')}</span>`:''}</a>`;
  }).join('');
  const mainGroups=groups.filter(g=>g.t!=='أقسام إضافية');
  const extraGroups=groups.filter(g=>g.t==='أقسام إضافية');
  const blocks=mainGroups.map(g=>`<div class="grp"><h3>${esc(g.t)}</h3><div class="tgrid">${gcards(g)}</div></div>`).join('');
  const extrasBlock=extraGroups.length?`<h2 class="sec">أقسام إضافية</h2><div class="tgrid">${extraGroups.map(g=>gcards(g)).join('')}</div>`:'';
  return `<div class="stiles">${lecCard()}</div>
    <div class="tiles">
      <div class="tile"><b>${pols}</b><span>سياسة استرشادية</span></div>
      <a class="tile" href="#/v"><b>${vids}</b><span>معيار بفيديو</span></a>
      <a class="tile" href="#/v"><b>${extVids}</b><span>بند سلامة وملحق بفيديو</span></a>
      <a class="tile" href="#/u"><b>${units}</b><span>فيديو وحدة</span></a>
      <a class="tile" href="#/cov"><b>${missN}</b><span>معيار بدون فيديو</span></a>
    </div>
    ${quizEntryCard()}
    ${bookCard('h')}
    <div class="booksec"><h2 class="sec">مدخل السلسلة</h2><a class="bookcard" href="#/map"><span class="ich">${chapIcon('REF')}</span><span class="bx"><b>خريطة الكتاب</b><span>دليل جهار كله في دقيقتين · ٤ أقسام · ١٦ فصل · ٢٥٢ معيار</span></span><span class="uch">\u2039</span></a></div>
    <h2 class="sec">الفصول — ${nAr(chapCount(),'فصل','فصول')} في ${nAr(mainGroups.length,'مجموعة','مجموعات')}</h2>
    ${blocks}
    ${extrasBlock}
    ${hospVidBlock()}
    <h2 class="sec">من قناة يوتيوب</h2>
    <div class="strip">${CHANNEL.map(id=>`<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" class="yt"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy"><span>فيديو</span></a>`).join('')}</div>
    <div class="count"><a href="https://www.youtube.com/@sarahadel918/videos" target="_blank" rel="noopener" style="color:var(--brand);font-weight:700">كل فيديوهات القناة ←</a></div>
    ${athNote()}`;
}

function mapPage(){
  const v=VIDS['MAP']||{};
  if(!v.url) return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 خريطة الكتاب</div><div class="empty">الفيديو مش متاح لحد الآن.</div>`;
  const src=v.url+(v.v?(v.url.indexOf('?')>-1?'&':'?')+'v='+v.v:'');
  return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 خريطة الكتاب</div>
    <section class="hero"><h1>خريطة الكتاب</h1><p>دليل جهار كله في دقيقتين \u00b7 \u0664 أقسام \u00b7 \u0661\u0666 فصل \u00b7 \u0662\u0665\u0662 معيار</p></section>
    <div class="vid"><video controls playsinline preload="metadata" poster="${esc(v.thumb||thumbEp(v.ep))}" src="${esc(src)}"></video></div>
    <div class="chvid"><b>${esc(v.title||'خريطة الكتاب')}</b><span>${[v.ep?epLbl(v.code||'MAP'):'',v.dur||''].filter(Boolean).join(' \u00b7 ')}</span></div>
    <div class="psec"><div class="ptxt">حلقة ختام السلسلة — خريطة دليل جهار كله: ٤ أقسام، ١٦ فصل، ٢٥٢ معيار (منهم ٢٩ معيار عليهم بنود سلامة GSR)، وأهم ١٠ معايير تبدأ بيها في مستشفاك (ص 23-375).</div></div>
    <div class="psec"><div class="ptxt">توزيع المعايير على الأقسام: القسم الأول ٣ معايير (فصل واحد) · القسم التاني ١٣٩ معيار (٧ فصول) · القسم التالت ١٠١ معيار (٧ فصول) · القسم الرابع ٩ معايير (فصل واحد).</div></div>
    <div class="count"><a href="#/h" style="color:var(--brand);font-weight:700">الفصول \u2190</a></div>`;
}

function markAllKeys(keys){
  if(!keys||!keys.length) return;
  const allOn=keys.every(k=>WATCH[k]);
  keys.forEach(k=>{ if(allOn) delete WATCH[k]; else WATCH[k]=1; });
  saveWatch(); route();
}
function markAllCh(ch){ markAllKeys(epKeys(ch)); }
function unitMarkKeys(ch){
  const g=unitStdList(ch), keys=[];
  g.intros.forEach(u=>keys.push('u'+u.key+':0'));
  g.stds.forEach(s=>(s.vids||[]).forEach((vv,ix)=>keys.push('u'+s.key+':'+ix)));
  return keys;
}
function unitMarkAll(ch){ markAllKeys(unitMarkKeys(ch)); }
function markAllBtn(keys,fn,arg){
  if(!keys||!keys.length) return '';
  const allOn=keys.every(k=>WATCH[k]);
  return `<div class="actions"><button class="vbtn${allOn?' on':''}" onclick="${fn}('${esc(arg)}')">${allOn?'شيل علامة «شوهد» عن الكل':'علّم الكل كمشاهَد'}</button></div>`;
}

function chapter(code){
  const c=CH[code]; if(!c) return `<div class="empty">الفصل غير موجود</div>`;
  const all=(c.codes?c.codes.map(k=>BY[k]).filter(Boolean):DATA.standards.filter(s=>s.ch===code)).filter(s=>!s.frm);
  const dups=all.filter(s=>s.dup);
  const list=all.filter(s=>!s.dup);
  const cnt=code==='GSR'?(c.n||list.length):c.n;
  const rows=list.map(s=>{
    const v=vidOK(s.code), vs=vidSoon(s.code);
    const ptag=SERCH[s.ch]?'حلقة':s.ch==='APP'?'ملحق':(s.frm?'نموذج':(s.ch==='REF'?'مرجع':(s.req?'مستند مطلوب':((s.pid||s.text||s.sum)?'سياسة':(s.ch==='GSR'?'بند':'معيار')))));
    return `<a class="row" href="${s.ch==='APP'?'#/m/'+s.n:'#/s/'+s.code+(s.frm?'-frm':'')}">
      <span class="code">${esc(s.lbl||s.code)}</span>
      <span class="tt">${ltr(s.ar)}
        <span class="tags"><span class="tag p">${ptag}</span>${s.gsr&&s.parent?`<span class="tag">الأصل ${esc(s.parent)}${(BY[s.parent]||s).page?' · ص'+(BY[s.parent]||s).page:''}</span>`:''}${v?`<span class="tag v">فيديو ${esc(v.dur||'')}</span>`:''}${(v||vs)&&!s.gsr?pageTag(s.code):''}${vs?'<span class="tag soon">الفيديو بيتراجع</span>':''}${v&&isWatched('e'+(v.ep||v.code))?'<span class="tag w">\u2713 شوهد</span>':''}${v&&!v.yt&&isDownloaded(v.url)?'<span class="tag dl">أوفلاين</span>':''}</span>
      </span></a>`;
  }).join('');
  return `<div class="crumb"><a href="#/h">الرئيسية</a> ‹ ${code}</div>
    <section class="hero"><h1><span class="hich">${chapIcon(code)}</span>${esc(c.ar)}</h1><p>${code==='GSR'?'':(c.codes?'قسم':(SERCH[code]?'سلسلة':'فصل'))+' '+code+' — '}${cnt?(SERCH[code]?nAr(cnt,'حلقة','حلقات'):code==='APP'?nAr(cnt,'ملحق','ملاحق'):((c.codes||DATA.standards.some(s=>s.ch===code&&!s.frm&&(s.pid||s.text||s.sum)))?nAr(cnt,'سياسة استرشادية','سياسات استرشادية'):nAr(cnt,code==='GSR'?'بند سلامة':'معيار',code==='GSR'?'بنود سلامة':'معايير'))):(()=>{const cv=vidOK(c.vid||code);return cv?('فيديو الشرح'+(cv.dur?' · '+cv.dur:'')):'قريبًا';})()}${reqCount(code)?` · ${nAr(reqCount(code),'مستند مطلوب','مستندات مطلوبة')}`:''}${(()=>{const ek=epKeys(code); if(!ek.length) return ''; if(code==='GSR') return ` · ${nAr(ek.length,'حلقة','حلقات')} معروضة هنا`; const gap=(!cnt)?` · ${nAr(ek.length,'حلقة','حلقات')}`:''; return gap+` · شوهد ${watchedIn(ek)} من ${nAr(ek.length,'حلقة','حلقات')}`;})()}</p></section>${markAllBtn(epKeys(code),'markAllCh',code)}${dups.length?`<div class="count">+ ${arNum(dups.length)} بند سلامة مكرر مش معروض في القائمة — كل واحد متاح من صفحة معياره الأصلي.</div>`:''}${code==='GSR'?(()=>{const ek=epKeys(code); return `<div class="count">شوهد ${arNum(watchedIn(ek))} من ${arNum(ek.length)} حلقات معروضة هنا.</div>`;})():''}
    ${code==='RSK'?rmBanner():''}
    <div id="qzch" data-ch="${esc(code)}"></div>
    ${c.intro?`<div class="psec">${c.intro.split('\n').filter(Boolean).map(l=>l[0]==='@'?`<h2 class="sh">${esc(l.slice(1))}</h2>`:`<div class="ptxt">${esc(l)}</div>`).join('')}</div>`:''}
    ${(()=>{const cv=vidOK(c.vid||code); if(!cv) return '';
      const src=cv.url+(cv.v?(cv.url.indexOf('?')>-1?'&':'?')+'v='+cv.v:'');
      return `<h2 class="sec">فيديو الشرح</h2>
        <div class="vid"><video controls playsinline preload="metadata" poster="${esc(cv.thumb||thumbEp(cv.ep))}" src="${esc(src)}"></video></div>
        <div class="chvid"><b>${esc(cv.title||c.ar)}</b><span>${[cv.ep?epLbl(c.vid||code):'',cv.dur||''].filter(Boolean).join(' · ')}</span></div>`;})()}
    <div class="list">${rows||(vidOK(c.vid||code)?'':'<div class="empty">مفيش معايير في الفصل ده لحد الآن.</div>')}</div>
    ${formsOf(code)}
    ${code==='ATH'?athNote():''}`;
}

const PSEC=['الغرض','النطاق','التعريفات','المسؤوليات','بنود السياسة','ما يتحقق منه مقيم جهار','إجراءات التنفيذ','التوثيق والسجلات','مؤشرات المتابعة','المراجع','سجل المراجعات','ما تقدمه المستشفى للهيئة ومتى','من يستخدمه ومتى','تعليمات الاستخدام','النموذج','التوثيق والحفظ','المعيار بيطلب','شكله في الشيفت','المراجع بيسأل على إيه','الأخطاء الشائعة'];
function policySections(s){
  const toks=String(s.text||'').split('|').map(t=>t.trim()).filter(Boolean);
  const out=[]; let cur=null;
  toks.forEach(t=>{
    const m=/^(\d{1,2})\.\s*(.+)$/.exec(t);
    if(m && PSEC.indexOf(m[2].trim())>=0){ cur={n:+m[1],t:m[2].trim(),items:[]}; out.push(cur); }
    else if(cur){ cur.items.push(t); }
  });
  return out;
}
function pairRows(items){
  const rows=[];
  for(let i=2;i<items.length;i+=2) rows.push([items[i],items[i+1]||'']);
  return rows;
}
function policyBody(s){
  const secs=policySections(s);
  if(!secs.length) return s.sum?`<div class="psec"><div class="ptxt">${esc(s.sum)}</div></div>`:'';
  return secs.map(sec=>{
    const it=sec.items;
    const head=`<h2 class="sh">${sec.n?sec.n+'. ':''}${esc(sec.t)}</h2>`;
    if(!it.length) return `<div class="psec">${head}</div>`;
    if(sec.t==='بنود السياسة'){
      return `<div class="psec">${head}<div class="binds">${it.map(t=>{
        const m=/^\[(.+?)\]\s*(.*)$/.exec(t);
        return m?`<div class="bind"><span class="bl">${esc(m[1])}</span><span class="pbt">${esc(m[2])}</span></div>`
                :`<div class="bind"><span class="pbt">${esc(t)}</span></div>`;
      }).join('')}</div></div>`;
    }
    if((sec.t==='التوثيق والسجلات'||sec.t==='التعريفات'||sec.t==='ما يتحقق منه مقيم جهار') && it.length>=4 && (it.length-2)%2===0){
      return `<div class="psec">${head}<div class="evh">${esc(it[0])} · ${esc(it[1])}</div><ul class="ev">${pairRows(it).map(r=>`<li><b>${esc(r[0])}</b><span>${esc(r[1])}</span></li>`).join('')}</ul></div>`;
    }
    if(sec.t==='إجراءات التنفيذ'||sec.t==='المراجع'){
      return `<div class="psec">${head}<ol class="pl">${it.map(t=>`<li>${esc(t.replace(/^\d+\.\s*/,''))}</li>`).join('')}</ol></div>`;
    }
    return `<div class="psec">${head}<div class="ptxt">${it.map(esc).join('<br>')}</div></div>`;
  }).join('');
}
function pagerNav(list,i,hrefFn){
  if(i<0||list.length<2) return '';
  const p=i>0?list[i-1]:null, n=i<list.length-1?list[i+1]:null;
  if(!p&&!n) return '';
  return `<div class="pager">
    ${p?`<a class="pg" href="${hrefFn(p)}"><span>\u2039 السابق</span><b>${esc(p.label)}</b></a>`:'<span class="pg ghost"></span>'}
    ${n?`<a class="pg nxt" href="${hrefFn(n)}"><span>التالي \u203a</span><b>${esc(n.label)}</b></a>`:'<span class="pg ghost"></span>'}
  </div>`;
}

function policyOf(s){ return (s.pol&&BY[s.pol]&&!(s.text||s.sum))?BY[s.pol]:s; }
function policyPage(code){
  const s=BY[code]; if(!s) return `<div class="empty">الصفحة غير موجودة</div>`;
  const ps=policyOf(s);
  const body=policyBody(ps);
  if(!body) return `<div class="empty">مفيش نص سياسة متاح للمعيار ده.</div>`;
  const bk=bookFor(ps);
  const ttl=ps.dt||s.dt||ps.ar;
  return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 <a href="#/c/${s.ch}">${s.ch}</a> \u2039 <a href="#/s/${code}${s.frm?'-frm':''}">${esc(s.code)}</a> \u2039 السياسة</div>
    <section class="detail">
      <div class="kicker">سياسة استرشادية \u00b7 معيار ${esc(ps.code)}${bk?' \u00b7 صفحة '+bk.shown+' في الدليل':''}</div>
      <h1>${ltr(ttl)}</h1>
      <div class="note">النص كامل هنا جوه التطبيق \u2014 من غير تحميل، ومن غير أي إيميل أو تسجيل دخول.</div>
      ${body}
      <div class="actions">
        <button class="btn alt sbtn" onclick="printStd('${esc(code)}')">طباعة</button>
        <a class="btn alt" href="#/s/${code}${s.frm?'-frm':''}">ارجع لصفحة المعيار</a>
      </div>
    </section>`;
}
function standard(key){
  const s=BY[key]; if(!s) return `<div class="empty">المعيار غير موجود</div>`;
  const ps=policyOf(s);
  const v=vidOK(s.code), vsoon=vidSoon(s.code);
  const bk=bookFor(s);
  const hasPol=!!(policyBody(ps));
  const vps=v?vparts(v):[];
  const pp=(PAGES&&PAGES.PP)?(PAGES.PP[s.code]||{}):{};
  const vkey=pt=>'e'+(pt.ep||s.code)+(pt.part?('p'+pt.part):'');
  const vblock=(pt,i)=>{
    const num=pt.part||(vps.length>1?i+1:0);
    const pnum=num?(pp[num]||null):null;
    return `${num&&pt.ep?`<img class="vthumb vthumb-full" src="${thumbEp(pt.ep,pt.part)}" alt="" width="640" height="360">`:''}<div class="vid">${pt.yt
      ? `<iframe src="https://www.youtube.com/embed/${esc(pt.yt)}" title="${esc(s.ar)}" allowfullscreen loading="lazy"></iframe>`
      : `<video controls playsinline preload="metadata" src="${esc(vsrcOf(pt))}"></video>`}</div>
      <div class="count">${num?`<b class="partlbl">${esc(s.code)} — جزء ${arNum(num)}</b>${pnum?' · صفحة '+pnum:''} · `:''}فيديو ${esc(pt.dur||'')}${pt.ep&&epLbl(s.code)?' · '+epLbl(s.code):''}${v.title?' · '+esc(v.title):''}</div>
      ${pt.yt?'':vrow(vkey(pt),vsrcOf(pt),pt.size)}`;
  };
  const video=v? vps.map(vblock).join('')
    : (vsoon? `<div class="vid soonbox">الفيديو ده بنراجعه دلوقتي — فيه عيب في النسخة الحالية، والنسخة المصححة جاية قريب وهنحطها مكانه علطول</div>` : `<div class="vid">الفيديو قيد الرفع</div>`);
  const sibs=DATA.standards.filter(x=>x.ch===s.ch).map(x=>({code:x.code,frm:x.frm,label:x.code+' — '+x.ar}));
  const i=sibs.findIndex(x=>x.code===s.code && !!x.frm===!!s.frm);
  const crumbMid=s.ch==='APP'?`<a href="#/c/APP">${esc((CH.APP&&CH.APP.ar)||'الملاحق')}</a>`:`<a href="#/c/${s.ch}">${s.ch}</a>`;
  const crumbTail=s.ch==='APP'?esc(s.lbl||'ملحق'):esc(s.code);
  return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 ${crumbMid} \u2039 ${crumbTail}</div>
    <section class="detail">
      <div class="kicker">${isSer(s)?`حلقة ${arNum(+s.n)} من ${arNum(CH[s.ch]?CH[s.ch].n:s.n)} · ${esc(CH[s.ch]?CH[s.ch].ar:'')}`:`${s.ch==='APP'?esc(s.lbl||'ملحق'):(s.ch==='GSR'?'بند ':'معيار ')+esc(s.code)}`}${bk?' · صفحة '+bk.shown+' في الدليل':''}</div>
      <h1>${ltr(s.ar)}</h1>
      ${s.dt?`<div class="docname">مستند السياسة: ${esc(s.dt)}</div>`:""}
      <div class="chips"><span class="chip">${esc(s.ch==='APP'?(s.lbl||'ملحق'):s.ch)}</span>${s.gsr?'<span class="chip">جسر</span>':''}${s.frm?'<span class="chip">نموذج مرافق</span>':''}${s.req?'<span class="chip">مستند مطلوب</span>':''}${v?'<span class="chip">فيديو</span>':''}</div>
      ${hasPol?`<div class="actions">
        <a class="btn" href="#/pol/${s.code}">اقرأ ${s.frm?'النموذج':'السياسة'} — النص كامل جوه التطبيق</a>
      </div>`:''}
      ${(s.pol&&BY[s.pol]&&(s.text||s.sum))?`<div class="actions">
        <a class="btn alt" href="#/pol/${esc(s.pol)}">سياسة المعيار الأم — ${esc(s.pol)}</a>
      </div>`:''}
      ${bk?`<div class="actions"><a class="btn" href="#/b/${bk.side}/${bk.page}">افتح في الدليل — صفحة ${bk.shown}</a></div>`:''}
      ${(()=>{const fm=FORMS.find(f=>f.std===s.code); return fm?`<div class="actions"><a class="btn alt" href="#/f/${esc(fm.c)}">نموذج المعيار وشرحه</a>${formVid(fm.v)?`<a class="btn" href="#/f/${esc(fm.c)}">فيديو الشرح</a>`:'<span class="btn off" aria-disabled="true">فيديو الشرح — قريب</span>'}</div>`:''})()}
      <div class="actions">
        <button class="btn alt sbtn" onclick="shareStd(this,'${s.ch==='APP'?'m/'+s.n:'s/'+esc(s.code)+(s.frm?'-frm':'')}')">انسخ اللينك</button>
        <button class="btn alt sbtn" onclick="shareWa('${s.ch==='APP'?'m/'+s.n:'s/'+esc(s.code)+(s.frm?'-frm':'')}','${esc(s.ar||s.code)}')">شارك على واتساب</button>
        <button class="btn alt sbtn" onclick="printStd('${esc(s.code)}${s.frm?'-frm':''}')">طباعة</button>
      </div>
      ${v&&(v.thumb||(v.ep&&vps.length===1))?`<img class="vthumb vthumb-full" src="${v.thumb?v.thumb:thumbEp(v.ep,v.part)}" alt="" width="640" height="360">`:''}
      ${video}
      ${(()=>{const kids=DATA.standards.filter(x=>x.gsr&&x.dup&&x.parent===s.code); if(!kids.length) return '';
        return `<h2 class="sec">بنود السلامة المرتبطة (GSR)</h2><div class="list">`+kids.map(k=>{const kv=vidOK(k.code); return `<a class="row" href="#/s/${esc(k.code)}"><span class="code">${esc(k.code)}</span><span class="tt">${ltr(k.ar)}<span class="tags"><span class="tag p">بند سلامة</span>${kv?`<span class="tag v">فيديو ${esc(kv.dur||'')}</span>`:''}</span></span></a>`;}).join('')+`</div><div class="count">البند ده بيغطي نفس المعيار — الفيديو ونص المعيار الإنجليزي على صفحته.</div>`;})()}
      ${isSer(s)?'<div class="credit">إعداد وتقديم: دينا عادل</div>':''}
      ${policyBody(ps)}
      ${s.gsr&&s.en?`<div class="psec"><h2 class="sh">نص المعيار في الكتاب — حرفيًا</h2><div class="entxt" dir="ltr">${esc(s.en)}</div></div>`:''}
      ${s.gsr?`<div class="note">${ps!==s?`السياسة العربية أعلاه هي نفس مستند السياسة الاسترشادية لمعيار ${esc(ps.code)} الأم (${esc(ps.pname||'')}). `:''}النص الإنجليزي منقول حرفيًا من «GAHAR Handbook for Hospital Accreditation Standards»${bk?' — صفحة '+bk.shown:''}.</div>`:(s.pid||s.text||s.sum)?`<div class="note">${(isSer(s)||s.ch==='APP'||s.ch==='INT')?'النص ملخص من شرح الحلقة نفسها، وهو استرشادي؛ ولكل مستشفى الحق في تعديل ما يطبقه بما لا يخالف المعايير.':`السياسة استرشادية مبنية على معيار جهار ${esc(s.code)}، ولكل مستشفى الحق في تعديلها بما لا يخالف المعايير.`}</div>`:`<div class="note">${s.ch==='INT'?'الجزء الافتتاحي — حلقة من مقدمة الدليل، بتتفرج قبل الفصول.':(isSer(s)?'سلسلة تدريبية مستقلة — حلقات على وحدات الرعاية الأولية، مش جزء من كتاب المستشفيات وملهاش أكواد حلقاته.':'ملحق تدريبي — الفيديو بيشرح الملحق زي ما هو في الدليل.')}</div>`}
      ${pagerNav(sibs,i,x=>{const st=BY[x.code];return (st&&st.ch==='APP')?('#/m/'+st.n):('#/s/'+x.code+(x.frm?'-frm':''));})}
    </section>`;
}

/* ---------- بحث نص كامل ---------- */
let SX=null, STEXT={en:{}};
const S_TERM_MIN=1;
function normS(s){
  return String(s==null?'':s).toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g,'')
    .replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627')
    .replace(/[\u0626\u0624\u0621]/g,'')
    .replace(/\u0649/g,'\u064A')
    .replace(/\u0629/g,'\u0647')
    .replace(/[\u060C\u061B\u061F\u066B\u066C\u00AB\u00BB]/g,' ')
    .replace(/[!-\/:-@\[-`{-~]/g,' ')
    .replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-1632))
    .replace(/\s+/g,' ').trim();
}
function stem(w){
  if(w.length>5 && (w.indexOf('\u0648\u0627\u0644')===0)) return w.slice(3);
  if(w.length>4 && (w.indexOf('\u0627\u0644')===0)) return w.slice(2);
  return w;
}
function nz(s){
  const t=normS(s);
  if(!t) return '';
  return ' '+t.split(' ').map(stem).join(' ')+' ';
}
function arDigits(s){ return String(s==null?'':s).replace(/[\u0660-\u0669\u06F0-\u06F9]/g,d=>String(d.charCodeAt(0)-(d.charCodeAt(0)>=0x06F0?0x06F0:0x0660))); }
function nq(s){ return normS(arDigits(s)).split(' ').map(stem).filter(Boolean); }
function buildSearch(){
  const sig=((DATA&&DATA.standards)||[]).length+'/'+UNITS.length+'/'+Object.keys(VIDS).length+'/'+FORMS.length;
  if(SX && SX.sig===sig) return SX;
  const docs=[], seen={};
  (DATA.standards||[]).forEach(s=>{
    if(s.frm) return;
    docs.push({side:'h',code:s.code,title:s.ar,frm:!!s.frm,
      f:{code:s.lbl?'':normS(s.code).replace(/ /g,''), ar:nz(s.ar), pn:nz(s.pname||''), sum:nz(s.sum||''), txt:nz(s.text||''), en:nz((STEXT.en||{})[s.code]||''), pg:' '+String(s.page||'')+' '},
      raw:{sum:s.sum||'', txt:s.text||'', en:(STEXT.en||{})[s.code]||'', ar:s.ar||''}});
  });
  UNITS.forEach(u=>{
    if(seen[u.key]) return; seen[u.key]=1;
    const t=unitTitle(u), ch=unitChapName(u.ch);
    docs.push({side:'u',code:u.key,title:t,frm:false,
      f:{code:normS(u.key).replace(/ /g,''), ar:nz(t+' '+ch), pn:'', sum:'', txt:'', en:''},
      raw:{sum:'', txt:'', en:'', ar:t+' — '+ch}});
  });
  FORMS.forEach(f=>{
    if(seen['f'+f.c]) return; seen['f'+f.c]=1;
    docs.push({side:'f',code:f.c,title:f.ar,frm:false,
      f:{code:normS(f.c).replace(/ /g,''), ar:nz(f.ar), pn:nz(f.std||'OVR'), sum:nz(f.keep||''), txt:'', en:'', pg:' '+String(f.pg||'')+' '},
      raw:{sum:'', txt:'', en:'', ar:f.ar}});
  });
  SX={docs:docs,sig:sig};
  return SX;
}
const S_FIELDS=[['code',600],['pg',300],['ar',150],['pn',80],['sum',45],['en',40],['txt',18]];
function codeKey(x){ return String(x==null?'':x).replace(/[^a-z0-9]/g,'').replace(/(\d+)/g,m=>String(parseInt(m,10))); }
function scoreDoc(d,terms,whole){
  const flat=d.f.code||'';
  let codeHit=0;
  if(whole && flat){
    if(flat===whole) codeHit=1500;
    else if(codeKey(flat)===codeKey(whole)) codeHit=1400;
    else if(flat.indexOf(whole)===0) codeHit=560;
  }
  let total=0, matched=0;
  for(let i=0;i<terms.length;i++){
    const t=terms[i]; let best=0;
    for(let k=0;k<S_FIELDS.length;k++){
      const f=d.f[S_FIELDS[k][0]]; if(!f) continue;
      const w=S_FIELDS[k][1];
      if(f.indexOf(' '+t)>=0){ if(w>best) best=w; }
      else if(t.length>2 && f.indexOf(t)>0){ if(w*0.5>best) best=w*0.5; }
    }
    if(best>0){ total+=best; matched++; }
  }
  if(!matched && !codeHit) return {s:0,c:0};
  if(matched<terms.length && !codeHit) return {s:0,c:0};
  return {s:codeHit+total, c:codeHit};
}
function snippetFor(d,terms){
  const order=[['sum',d.raw.sum],['txt',d.raw.txt],['en',d.raw.en],['ar',d.raw.ar]];
  for(let i=0;i<order.length;i++){
    const raw=String(order[i][1]).replace(/\s*\|\s*/g,' \u00b7 '); if(!raw) continue;
    const words=raw.split(/\s+/).filter(Boolean);
    let at=-1;
    for(let j=0;j<words.length;j++){
      const w=stem(normS(words[j]));
      if(!w) continue;
      for(let k=0;k<terms.length;k++){ if(w===terms[k]||w.indexOf(terms[k])===0){ at=j; break; } }
      if(at>=0) break;
    }
    if(at<0) continue;
    const from=Math.max(0,at-7), to=Math.min(words.length,at+13);
    const html=words.slice(from,to).map(w=>{
      const nw=stem(normS(w));
      const hit=terms.some(t=>nw===t||nw.indexOf(t)===0);
      return hit?'<mark>'+esc(w)+'</mark>':esc(w);
    }).join(' ');
    return (from>0?'… ':'')+html+(to<words.length?' …':'');
  }
  return '';
}
function renderSearch(q){
  let q2=q;
  const pm=/^(ص|صفحه|صفحه)?\s*(\d+)$/.exec(normS(arDigits(q)).trim());
  if(pm) q2=pm[2];
  const terms=nq(q2);
  if(!terms.length){ $('#app').innerHTML='<div class="empty">اكتب كلمة أو كود معيار.</div>'; return; }
  const whole=normS(q).replace(/ /g,'');
  const idx=buildSearch();
  const scored=[];
  const codeLike=/^[a-z]{2,4}\d{0,2}$/.test(whole);
  idx.docs.forEach(d=>{ const r=scoreDoc(d,terms,whole); if(r.s>0 && (!codeLike||r.c>0)) scored.push({d:d,sc:r.s}); });
  scored.sort((a,b)=>b.sc-a.sc);
  const hs=[], us=[], fs=[];
  scored.forEach(x=>{ (x.d.side==='h'?hs:(x.d.side==='f'?fs:us)).push(x); });
  const CAP=30;
  const row=x=>{
    const d=x.d, _ap=(d.side==='h'&&BY[d.code]&&BY[d.code].ch==='APP')?('#/m/'+BY[d.code].n):null, href=(d.side==='f')?('#/f/'+d.code):(_ap||(d.side==='h'?('#/s/'+d.code+(d.frm?'-frm':'')):('#/u/'+d.code)));
    const snip=d.side==='h'?snippetFor(d,terms):'';
    return `<a class="row" href="${esc(href)}">
      <span class="code">${esc(d.code)}${d.frm?' ن':''}</span>
      <span class="tt">${ltr(d.title)}
        <span class="tags"><span class="tag ${d.side==='h'?'h':'u'}">${d.side==='h'?'مستشفيات':(d.side==='f'?'نماذج':'وحدات')}</span>${d.frm?'<span class="tag p">نموذج</span>':''}</span>
        ${snip?`<span class="snip">${snip}</span>`:''}
      </span></a>`;
  };
  const sec=(t,list)=>list.length?`<h3 class="sec">${t} (${list.length})</h3><div class="list">${list.slice(0,CAP).map(row).join('')}</div>${list.length>CAP?`<div class="count">أول ${CAP} من ${list.length}</div>`:''}`:'';
  const total=hs.length+us.length+fs.length;
  $('#app').innerHTML=`<div class="count">${total} نتيجة عن «${esc(q)}» — ${hs.length} في المستشفيات · ${us.length} في الوحدات${fs.length?' · '+fs.length+' في النماذج':''}</div>`+
    (total?(sec('المستشفيات',hs)+sec('وحدات الرعاية الأولية',us)+sec('مكتبة النماذج',fs))
          :`<div class="empty">مفيش نتائج. جرّب كود المعيار (مثال ACT.08) أو كلمة أقصر.</div>`);
  window.scrollTo({top:0});
}

function vidEps(){
  const byEp={};
  Object.entries(VIDS).forEach(([code,v])=>{
    const ps=vparts(v);
    ps.forEach((pt,i)=>{
      const e=pt.ep||0;
      const num=pt.part||(ps.length>1?i+1:0);
      const k=e?('e'+e+(num?'#'+num:'')):code+(ps.length>1?'#'+i:'');
      const o=(byEp[k]=byEp[k]||{ep:e,codes:[],url:pt.url,part:num,nparts:ps.length});
      if(o.codes.indexOf(code)<0) o.codes.push(code);
    });
  });
  return Object.values(byEp).sort((a,b)=>a.ep-b.ep);
}
function epChapters(x){
  const out=[];
  x.codes.forEach(c=>{ const s=BY[c]; if(s&&s.ch&&out.indexOf(s.ch)<0) out.push(s.ch); });
  return out;
}
function epChapter(x){ const a=epChapters(x); return a.length?a[0]:null; }
function natCmpCode(a,b){
  const ax=String(a||'').split(/(\d+)/), bx=String(b||'').split(/(\d+)/);
  const n=Math.max(ax.length,bx.length);
  for(let i=0;i<n;i++){
    const A=ax[i]===undefined?'':ax[i], B=bx[i]===undefined?'':bx[i];
    if(A===B) continue;
    const na=/^\d+$/.test(A), nb=/^\d+$/.test(B);
    if(na&&nb){ const d=(+A)-(+B); if(d) return d; continue; }
    if(na!==nb) return na?-1:1;
    return A<B?-1:1;
  }
  return 0;
}
function epSortCode(x,ch){
  const cs=(x.codes||[]).filter(c=>{ const st=BY[c]; return st&&st.ch===ch; });
  return cs.slice().sort(natCmpCode)[0]||'';
}
function sortChapterEps(ch,list){
  return list.slice().sort((a,b)=>{
    const pa=epSortCode(a,ch), pb=epSortCode(b,ch);
    if(pa&&!pb) return -1;
    if(!pa&&pb) return 1;
    if(pa&&pb){ const d=natCmpCode(pa,pb); if(d) return d; }
    return (a.ep||0)-(b.ep||0);
  });
}
let IVD=null, IVP=null;
function introVidData(){
  if(!IVP) IVP=fetch('data/intro-videos.json?v=1&t='+Date.now()).then(r=>r.json()).then(j=>{ IVD=(j&&j.items)||[]; return IVD; }).catch(()=>{ IVD=[]; return IVD; });
  return IVP;
}
function introVidHtml(){
  if(!IVD) return '<div class="empty">بجيب مقدمة الفيديوهات…</div>';
  if(!IVD.length) return '';
  return IVD.map(v=>`<div class="ipcard"><div class="ipplay"><video controls playsinline preload="metadata" poster="${esc(v.thumb||'')}" src="${esc(v.url)}"></video></div><h3>${ltr(v.t)}</h3></div>`).join('');
}
function fillIntroVids(){
  introVidData().then(()=>{ const b=document.getElementById('ivbox'); if(b) b.innerHTML=introVidHtml(); });
}
function videosPage(){
  const eps=vidEps();
  const groups={};
  eps.forEach(x=>{ epChapters(x).forEach(ch=>{ if(ch){ (groups[ch]=groups[ch]||[]).push(x); } }); });
  if(groups['GSR']) groups['GSR']=groups['GSR'].filter(x=>!x.codes.every(isDupStd));
  Object.keys(groups).forEach(ch=>{ groups[ch]=sortChapterEps(ch,groups[ch]); });
  const all=DATA.chapters.map(c=>c.code);
  const filled=all.filter(c=>groups[c]);
  const empty=all.filter(c=>!groups[c] && !(CH[c]&&CH[c].codes) && !SERCH[c] && c!=='REF' && !vidOK((CH[c]&&CH[c].vid)||c));
  const _order=(groups['INT']?['INT']:[]).concat(filled.filter(c=>c!=='INT'));
  const cards=_order.map(ch=>{
    const list=groups[ch];
    const stds=new Set();
    list.forEach(x=>x.codes.forEach(c=>{ const st=BY[c]; if(st&&st.ch===ch) stds.add(c); }));
    return `<a class="uchap" href="#/v/c/${ch}">
      <span class="uthumb">${thumbEp(list[0].ep,list[0].part)?`<img src="${thumbEp(list[0].ep,list[0].part)}" alt="" loading="lazy" width="108" height="66">`:''}</span>
      <span class="ut"><b><span class="ich sm">${chapIcon(ch)}</span>${esc(ch)} — ${esc(CH[ch]?CH[ch].ar:'')}</b>
        <span class="uk">${ch==='APP'?nAr(list.length,'ملحق','ملاحق'):(ch==='INT'?nAr(list.length,'حلقة','حلقات')+' · بتتفرج قبل الفصول':((list.every(x=>!x.ep)?nAr(list.length,'فيديو','فيديو'):nAr(list.length,'حلقة','حلقات'))+' · '+nAr(stds.size,ch==='GSR'?'بند':'معيار',ch==='GSR'?'بنود':'معايير')))}</span></span>
      <span class="uch">\u2039</span></a>`;
  }).join('');
  const total=new Set(filled.flatMap(c=>groups[c])).size;
  const note=empty.length?`<div class="count">فصول لسه ملهاش فيديو (${empty.length}): ${empty.map(c=>esc(c)).join(' · ')} — هتتضاف أول ما تتنزل.</div>`:'';
  return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 الفيديوهات</div>
    <section class="hero"><h1>مكتبة الفيديوهات</h1>
      <p>${nAr(eps.length,'فيديو','فيديو')} — منها ${nAr(eps.filter(x=>x.ep).length,'حلقة','حلقة')} مرقّمة، مرتبة على ${nAr(filled.length,'قسم','أقسام')} فيها فيديوهات — منهم ${nAr(chapCount(),'فصل','فصل')} من الكتاب، والباقي الجزء الافتتاحي وأقسام إضافية. اختار الفصل تشوف فيديوهاته بالترتيب.</p></section>
    <h2 class="sec">مقدمة الفيديوهات</h2>
    <div id="ivbox">${introVidHtml()}</div>
    ${groups['INT']?`<h2 class="sec">الجزء الافتتاحي — ${nAr(groups['INT'].length,'حلقة','حلقات')} من ص٦ لص١٦، بتتفرج قبل الفصول</h2>`:''}
    <div class="ulist">${cards||'<div class="empty">الفيديوهات بتترفع دلوقتي، استنى شوية.</div>'}</div>${note}`;
}
function videoChapter(ch){
  const list=sortChapterEps(ch,vidEps().filter(x=>epChapters(x).indexOf(ch)>=0));
  if(!list.length) return `<div class="empty">مفيش فيديوهات في الفصل ده.</div>`;
  const rows=list.map(x=>{
    const codes=x.codes.slice().sort();
    const title=codes.map(c=>(BY[c]||{}).ar).filter(Boolean)[0]||codes[0];
    return `<a class="row" href="#/s/${codes[0]}">
      ${thumbEp(x.ep,x.part)?`<img class="rthumb" src="${thumbEp(x.ep,x.part)}" alt="" loading="lazy">`:''}
      <span class="code">${x.ep&&epLbl(codes[0],1)?epLbl(codes[0],1):'فيديو'}${x.nparts>1?' · جزء '+arNum(x.part):''}</span>
      <span class="tt">${ltr(title)}
        <span class="tags">${codes.map(c=>`<span class="tag p">${esc(c)}</span>`).join('')}${isWatched('e'+(x.ep||codes[0]))?'<span class="tag w">\u2713 شوهد</span>':''}${isDownloaded(x.url)?'<span class="tag dl">أوفلاين</span>':''}</span>
      </span></a>`;
  }).join('');
  return `<div class="crumb"><a href="#/h">الرئيسية</a> \u2039 <a href="#/v">الفيديوهات</a> \u2039 ${esc(ch)}</div>
    <section class="hero"><h1><span class="hich">${chapIcon(ch)}</span>${esc(ch)} — ${esc(unitChapName(ch))}</h1>
      <p>${list.length} فيديو · دينا عادل مسؤول التدريب بإدارة سلامة المرضى</p></section>
    <div class="list">${rows}</div>`;
}

/* ===== share, printable handout, coverage map ===== */
function absUrl(path){ return location.origin+location.pathname+'#'+path; }

function copyUrl(url){
  try{
    const ta=document.createElement('textarea');
    ta.value=url; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.top='-100px'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0,url.length);
    const ok=document.execCommand('copy'); ta.remove();
    if(ok) return Promise.resolve(true);
  }catch(e){}
  try{ return navigator.clipboard.writeText(url).then(()=>true).catch(()=>false); }catch(e){ return Promise.resolve(false); }
}
function showLinkBox(btn,url){
  const host=btn.closest('.actions')||btn.parentNode;
  let box=host.querySelector('.linkbox');
  if(!box){ box=document.createElement('input'); box.className='linkbox'; box.readOnly=true; host.appendChild(box); }
  box.value=url; try{ box.focus(); box.select(); }catch(e){}
}
function shareWa(path,title){
  try{
    const url=absUrl(path);
    const txt=(title?title+' — ':'')+'معايير جهار في جيبك\n'+url;
    window.open('https://wa.me/?text='+encodeURIComponent(txt),'_blank','noopener');
  }catch(e){}
}
async function shareStd(btn,path){
  const url=absUrl(path);
  if(!btn.getAttribute('data-l')) btn.setAttribute('data-l',btn.textContent);
  const old=btn.getAttribute('data-l');
  if(navigator.share){
    try{ await navigator.share({title:'جهار في جيبك', text:'معيار من معايير جهار', url:url}); return; }
    catch(e){ if(e&&e.name==='AbortError') return; }
  }
  const ok=await copyUrl(url);
  if(!ok){ showLinkBox(btn,url); return; }
  btn.textContent='اتنسخ ✓'; btn.classList.add('ok');
  setTimeout(()=>{ btn.textContent=old; btn.classList.remove('ok'); },1800);
}

function phSecs(s){
  const secs=policySections(s);
  if(!secs.length) return s.sum?`<div class="ph-b">${esc(s.sum)}</div>`:'';
  return secs.map(sec=>{
    const it=sec.items||[];
    let body='';
    if(it.length && sec.t==='بنود السياسة'){
      body=it.map(t=>{ const m=/^\[(.+?)\]\s*(.*)$/.exec(t);
        return m?`<div class="ph-b"><b>${esc(m[1])}</b> ${esc(m[2])}</div>`:`<div class="ph-b">${esc(t)}</div>`; }).join('');
    } else if(it.length){
      body=it.map(t=>`<div class="ph-b">${esc(String(t).replace(/^\d+\.\s*/,''))}</div>`).join('');
    }
    return `<h2 class="ph-h">${sec.n?sec.n+'. ':''}${esc(sec.t)}</h2>${body}`;
  }).join('');
}

function handout(key){
  const isU=String(key).indexOf('u:')===0;
  let code,title,chName,stmt='',body='',page='',vurl='',path,hasDoc=false;
  if(isU){
    const k=String(key).slice(2), u=UNITS.find(x=>x.key===k);
    if(!u) return '';
    code=k; title=unitTitle(u);
    chName='وحدات الرعاية الأولية · فصل '+u.ch+' — '+unitChapName(u.ch);
    const pg=(PAGES.U||{})[k]; page=pg?('دليل معايير وحدات الرعاية الأولية — صفحة '+printedPage('u',pg)):'';
    if(UPOL[k]){ body=phSecs(UPOL[k]); hasDoc=true; }
    vurl=(UNITS.find(x=>x.key===k)||{}).url||'';
    path='u/s/'+k;
  } else {
    const s=BY[key]; if(!s) return '';
    const ps=policyOf(s);
    code=s.code+(s.frm?' (نموذج)':''); title=s.ar;
    chName=(CH[s.ch]?CH[s.ch].ar:s.ch)+(s.frm?' · نموذج مرافق':'');
    stmt=((STEXT.en||{})[s.code])||'';
    body=phSecs(ps);
    const bk=bookFor(s);
    page=bk?((bk.side==='h'?'دليل معايير المستشفيات':'دليل معايير وحدات الرعاية الأولية')+' — صفحة '+bk.shown):'';
    const v=vidOK(s.code); vurl=v?(v.url||''):'';
    hasDoc=!!(ps.pid||ps.text||ps.sum);
    path='s/'+key;
  }
  return `<div class="ph-head"><span class="ph-brand">جهار في جيبك · إدارة سلامة المرضى</span><span class="ph-sub">${isU?'وحدات الرعاية الأولية':'المستشفيات'} · معايير جهار GAHAR 2025</span></div>
    <div class="ph-code">${esc(code)}</div>
    <h1 class="ph-t">${ltr(title)}</h1>
    <div class="ph-ch">${esc(chName)}</div>
    <div class="ph-meta">
      <span class="ph-pg">${esc(page)}</span>
      <span class="ph-vid">${vurl?'الفيديو:':'مفيش فيديو للمعيار ده'}<span class="ph-url">${esc(vurl||'')}</span><span class="ph-url">${esc(absUrl(path))}</span><span class="ph-lnks noprint">${vurl?`<a class="btn alt" href="${esc(vurl)}" target="_blank" rel="noopener">افتح الفيديو</a>`:''}<a class="btn alt" href="${esc(absUrl(path))}">لينك الورقة</a></span></span>
    </div>
    ${stmt?`<h2 class="ph-h">نص المعيار</h2><div class="ph-stmt" dir="ltr">${esc(stmt)}</div>`:''}
    ${body?`<h2 class="ph-h">السياسة الاسترشادية</h2><div class="ph-body">${body}</div>`:''}
    ${hasDoc?`<div class="ph-note ph-end">سياسة استرشادية مبنية على معيار جهار ${esc(code)}، ولكل مستشفى الحق في تعديلها بما لا يخالف المعايير.</div>`:`<div class="ph-note ph-end">لا يوجد مستند استرشادي لهذا المعيار.</div>`}`;
}

function handoutPage(key){
  const k=decodeURIComponent(key||'');
  const h=handout(k);
  if(!h) return `<div class="empty">المعيار غير موجود</div>`;
  const back=k.indexOf('u:')===0?('#/u/s/'+k.slice(2)):('#/s/'+k);
  return `<div class="handout">${h}
    <div class="ph-actions noprint">
      <button class="btn" onclick="window.print()">طباعة / حفظ PDF</button>
      <button class="btn alt sbtn" onclick="shareStd(this,'p/${esc(k)}')">انسخ اللينك</button>
      <a class="btn alt" href="${esc(back)}">رجوع للمعيار</a>
    </div></div>`;
}

function printStd(key){
  const html=handout(key); if(!html) return;
  let root=document.getElementById('printroot');
  if(!root){ root=document.createElement('div'); root.id='printroot'; document.body.appendChild(root); }
  root.innerHTML=html;
  document.body.classList.add('printing');
  try{ window.print(); }catch(e){}
  setTimeout(()=>{ document.body.classList.remove('printing'); },800);
}
window.addEventListener('afterprint',()=>{
  document.body.classList.remove('printing');
  const r=document.getElementById('printroot'); if(r) r.innerHTML='';
});

function coverage(){
  if(!VIDS_READY) return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/h">الرئيسية</a> \u2039 خريطة التغطية</div>
    <section class="hero"><h1>خريطة التغطية</h1><p>بجيب قائمة الفيديوهات… ثانية واحدة.</p></section>
    <div class="count">لو فضلت كده، اضغط <a href="javascript:location.reload()">تحديث</a>.</div>`;
  if(VIDS_FAIL) return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/h">الرئيسية</a> \u2039 خريطة التغطية</div>
    <section class="hero"><h1>خريطة التغطية</h1><p>مقدرتش أجيب قائمة الفيديوهات دلوقتي، والأرقام هتبقى غلط من غيرها.</p></section>
    <div class="count"><a href="javascript:location.reload()" class="covlink">حدّث الصفحة وجرّب تاني ←</a></div>`;
  const hrows=[]; let ht=0,hv=0;
  DATA.chapters.forEach(c=>{
    const stds=DATA.standards.filter(s=>s.ch===c.code&&!s.frm&&!s.dup&&c.code!=='REF'&&!SERCH[c.code]&&EXTRA_CH.indexOf(c.code)<0);
    if(!stds.length) return;
    const miss=stds.filter(s=>!VIDS[s.code]).map(s=>s.code);
    ht+=stds.length; hv+=stds.length-miss.length;
    hrows.push({code:c.code,name:c.ar,n:stds.length,v:stds.length-miss.length,miss:miss});
  });
  const byCh={};
  Object.keys(PAGES.U||{}).forEach(k=>{ if(k.indexOf('GSR.')===0) return; const ch=k.slice(0,3); (byCh[ch]=byCh[ch]||[]).push(k); });
  const have=new Set(UNITS.filter(u=>u.num!==null).map(u=>u.key));
  const urows=[]; let ut=0,uv=0;
  const uorder=(UT.order&&UT.order.length)?UT.order:[];
  const chKeys=Object.keys(byCh).sort((a,b)=>{
    const ia=uorder.indexOf(a), ib=uorder.indexOf(b);
    return ((ia<0?90:ia)-(ib<0?90:ib)) || a.localeCompare(b);
  });
  chKeys.forEach(ch=>{
    const keys=byCh[ch].sort();
    const miss=keys.filter(k=>!have.has(k));
    ut+=keys.length; uv+=keys.length-miss.length;
    urows.push({code:ch,name:unitChapName(ch),n:keys.length,v:keys.length-miss.length,miss:miss});
  });
  const pct=(a,b)=>b?(Math.round(a*1000/b)/10)+'٪':'—';
  const blk=(r,href,chip)=>`<div class="covblk">
      <a class="covr" href="#/${href}/${esc(r.code)}"><span class="cvc">${esc(r.code)} — ${esc(r.name)}</span><span>${r.n}</span><span>${r.v}</span><span class="${r.miss.length?'miss':'zero'}">${r.miss.length}</span></a>
      ${r.miss.length?`<div class="covmiss">${r.miss.map(m=>`<a class="mchip" href="#/${chip}/${esc(m)}">${esc(m)}</a>`).join('')}</div>`:''}
    </div>`;
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/h">الرئيسية</a> \u2039 خريطة التغطية</div>
    <section class="hero"><h1>خريطة التغطية</h1>
      <p>المستشفيات: ${hv} من ${ht} معيار معاهم فيديو (${pct(hv,ht)}) · الوحدات: ${uv} من ${ut} (${pct(uv,ut)}). الأكواد اللي تحت كل فصل هي اللي لسه ملهاش فيديو — دوس عليها تفتح المعيار.</p></section>
    <h2 class="sec">المستشفيات — ${nAr(ht,'معيار','معايير')}، كلهم معاهم فيديو</h2>
    ${(()=>{const gs=DATA.standards.filter(s=>s.ch==='GSR'&&!s.frm),ap=DATA.standards.filter(s=>s.ch==='APP'&&!s.frm);
      const gv=gs.filter(s=>VIDS[s.code]).length,av=ap.filter(s=>VIDS[s.code]).length;
      return `<div class="count">إضافات (مش معايير): ${nAr(gs.length,'بند سلامة','بنود سلامة')} — ${nAr(gv,'فيديو','فيديو')}، ناقص ${gs.length-gv} · ${nAr(ap.length,'ملحق','ملاحق')} — ${nAr(av,'فيديو','فيديو')}، ناقص ${ap.length-av}</div>`;})()}
    <div class="cov"><div class="covr covhead"><span>الفصل</span><span>معايير</span><span>فيديو</span><span>ناقص</span></div>
      ${hrows.map(r=>blk(r,'c','s')).join('')}</div>
    ${UNITS.length?`<h2 class="sec">وحدات الرعاية الأولية — ${nAr(ut,'معيار','معايير')} في ${nAr(urows.length,'فصل','فصول')}</h2>
    <div class="cov"><div class="covr covhead"><span>الفصل</span><span>معايير</span><span>فيديو</span><span>ناقص</span></div>
      ${urows.map(r=>blk(r,'u/c','u/s')).join('')}</div>`
    :`<h2 class="sec">وحدات الرعاية الأولية — 161 معيار</h2><div class="count">قائمة فيديوهات الوحدات لسه بتوصل… افتح الصفحة تاني بعد شوية.</div>`}
    <div class="count">الأرقام بتتحدث لوحدها كل ما فيديو جديد يتنزل.</div>`;
}

let lastHash=null;
const FORMS_INDEX='00-فهرس-النماذج.docx';
const FORMS=[
 {c:"ACT-01-01", v:"FRM-ACT-01-01", ar:"سجل قرارات رفض الخدمة والحواجز", std:"ACT.01", pg:56, keep:"خدمة المرضى", ret:"5 سنوات", f:"GAHAR-FRM-ACT-01-01-Access-Refusal-and-Barriers-Log.docx", x:"شرح-FRM-ACT-01-01.docx"},
 {c:"ACT-02-01", v:"FRM-ACT-02-01", ar:"سجل عملية تسجيل المرضى والتدريب عليها", std:"ACT.02", pg:57, keep:"إدارة الدخول", ret:"5 سنوات", f:"GAHAR-FRM-ACT-02-01-Registration-Compliance-Log.docx", x:"شرح-FRM-ACT-02-01.docx"},
 {c:"ACT-03-01", v:"FRM-ACT-03-01", ar:"قائمة مراجعة الالتزام بالتعريف بالمريض", std:"ACT.03", pg:58, keep:"إدارة الجودة", ret:"3 سنوات", f:"GAHAR-FRM-ACT-03-01-Patient-Identification-Audit.docx", x:"شرح-FRM-ACT-03-01.docx"},
 {c:"ACT-04-01", v:"FRM-ACT-04-01", ar:"سجل قائمة الانتظار ودخول المرضى", std:"ACT.04", pg:59, keep:"إدارة الدخول", ret:"5 سنوات", f:"GAHAR-FRM-ACT-04-01-Hospitalization-Waitlist-Log.docx", x:"شرح-FRM-ACT-04-01.docx"},
 {c:"ACT-05-01", v:"FRM-ACT-05-01", ar:"سجل صيانة لافتات الإرشاد", std:"ACT.05", pg:60, keep:"الصيانة", ret:"5 سنوات", f:"GAHAR-FRM-ACT-05-01-Signage-Maintenance-Log.docx", x:"شرح-FRM-ACT-05-01.docx"},
 {c:"ACT-06-01", v:"FRM-ACT-06-01", ar:"سجل إدارة حركة المرضى", std:"ACT.06", pg:60, keep:"إدارة العمليات", ret:"5 سنوات", f:"GAHAR-FRM-ACT-06-01-Patient-Flow-Log.docx", x:"شرح-FRM-ACT-06-01.docx"},
 {c:"ACT-07-01", v:"FRM-ACT-07-01", ar:"سجل الطبيب المسؤول عن رعاية المريض", std:"ACT.07", pg:61, keep:"إدارة السجلات الطبية", ret:"10 سنوات", f:"GAHAR-FRM-ACT-07-01-Responsible-Physician-Log.docx", x:"شرح-FRM-ACT-07-01.docx"},
 {c:"ACT-08-01", v:"FRM-ACT-08-01", ar:"سجل التسليم والتسلم بين الورديات (SBAR)", std:"ACT.08", pg:62, keep:"القسم / مكتب الوردية", ret:"سنة واحدة (لا يُدرج في الملف الطبي)", f:"GAHAR-FRM-ACT-08-01-Handover-Log.docx", x:"شرح-FRM-ACT-08-01.docx"},
 {c:"ACT-09-01", v:"FRM-ACT-09-01", ar:"نموذج طلب رأي طبي ثانٍ", std:"ACT.09", pg:63, keep:"السجل الطبي", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-ACT-09-01-Second-Opinion-Request.docx", x:"شرح-FRM-ACT-09-01.docx"},
 {c:"ACT-10-01", v:"FRM-ACT-10-01", ar:"نموذج طلب استشارة طبية", std:"ACT.10", pg:64, keep:"السجل الطبي", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-ACT-10-01-Consultation-Request.docx", x:"شرح-FRM-ACT-10-01.docx"},
 {c:"ACT-11-01", v:"FRM-ACT-11-01", ar:"سجل الرأي متعدد التخصصات ومحضر الاجتماع", std:"ACT.11", pg:65, keep:"السجل الطبي للمريض + سجل اللجنة الطبية", ret:"مدة حفظ الملف الطبي وفق سياسة المستشفى", f:"GAHAR-FRM-ACT-11-01-MDT-Meeting-Minutes.docx", x:"شرح-FRM-ACT-11-01.docx"},
 {c:"ACT-12-01", v:"FRM-ACT-12-01", ar:"سجل النقل الداخلي للمرضى وإصابات المناولة", std:"ACT.12", pg:66, keep:"سجل القسم + إدارة السلامة والصحة المهنية", ret:"3 سنوات من تاريخ النقل، وإصابات المناولة 5 سنوات أو حسب سياسة المستشفى", f:"GAHAR-FRM-ACT-12-01-Internal-Transport-Handling-Log.docx", x:"شرح-FRM-ACT-12-01.docx"},
 {c:"ACT-12-02", v:"FRM-ACT-12-02", ar:"نموذج تقييم ملاءمة النقل الداخلي", std:"ACT.12", pg:66, keep:"السجل الطبي للمريض + سجل القسم", ret:"مدة حفظ الملف الطبي وفق سياسة المستشفى", f:"GAHAR-FRM-ACT-12-02-Transport-Appropriateness-Assessment.docx", x:"شرح-FRM-ACT-12-02.docx"},
 {c:"ACT-13-01", v:"FRM-ACT-13-01", ar:"سجل قبول وخروج المرضى في وحدات الرعاية الحرجة والمتخصصة", std:"ACT.13", pg:67, keep:"السجل الطبي للمريض + سجل الوحدة", ret:"مدة حفظ الملف الطبي وفق سياسة المستشفى", f:"GAHAR-FRM-ACT-13-01-Critical-Care-Admission-Discharge.docx", x:"شرح-FRM-ACT-13-01.docx"},
 {c:"ACT-14-01", v:"FRM-ACT-14-01", ar:"نموذج التحويل والإحالة بين المستشفيات", std:"ACT.14", pg:68, keep:"السجل الطبي للمريض + نسخة تُسلَّم للجهة المستقبِلة مع المريض", ret:"مدة حفظ الملف الطبي وفق سياسة المستشفى", f:"GAHAR-FRM-ACT-14-01-Inter-Hospital-Transfer.docx", x:"شرح-FRM-ACT-14-01.docx"},
 {c:"ACT-15-01", v:"FRM-ACT-15-01", ar:"نموذج ملخص الخروج", std:"ACT.15", pg:69, keep:"السجل الطبي + نسخة للمريض", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-ACT-15-01-Discharge-Summary.docx", x:"شرح-FRM-ACT-15-01.docx"},
 {c:"ACT-16-01", v:"FRM-ACT-16-01", ar:"سجل لقاءات التطبيب عن بُعد", std:"ACT.16", pg:70, keep:"السجل الطبي للمريض + سجل برنامج التطبيب عن بُعد", ret:"مدة حفظ الملف الطبي وفق سياسة المستشفى", f:"GAHAR-FRM-ACT-16-01-Telemedicine-Encounter-Log.docx", x:"شرح-FRM-ACT-16-01.docx"},
 {c:"APC-01-01", v:"FRM-APC-01-01", ar:"سجل تقديم معلومات دقيقة لهيئة الاعتماد", std:"APC.01", pg:24, keep:"إدارة الجودة", ret:"دائم", f:"GAHAR-FRM-APC-01-01-Accreditation-Information-Correspondence-Log.docx", x:"شرح-FRM-APC-01-01.docx"},
 {c:"APC-02-01", v:"FRM-APC-02-01", ar:"سجل المعايير المهنية أثناء زيارة الاعتماد", std:"APC.02", pg:25, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APC-02-01-Survey-Professional-Standards-Log.docx", x:"شرح-FRM-APC-02-01.docx"},
 {c:"APC-03-01", v:"FRM-APC-03-01", ar:"سجل الاستجابة لتقارير الهيئة واستمرار الالتزام", std:"APC.03", pg:26, keep:"إدارة الجودة", ret:"دائم", f:"GAHAR-FRM-APC-03-01-Sustaining-Compliance-Response-Log.docx", x:"شرح-FRM-APC-03-01.docx"},
 {c:"APP-01-01", v:"FRM-APP-01-01", ar:"قائمة تحقق جاهزية الزيارة — المقدمة ونصايح الجاهزية", std:"APP.01", pg:376, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APP-01-01-Visit-Readiness-Checklist.docx", x:"شرح-FRM-APP-01-01.docx"},
 {c:"APP-02-01", v:"FRM-APP-02-01", ar:"قائمة تحقق أجندة الزيارة العشرين نشاطًا", std:"APP.02", pg:376, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APP-02-01-Visit-Agenda-Readiness-Checklist.docx", x:"شرح-FRM-APP-02-01.docx"},
 {c:"APP-03-01", v:"FRM-APP-03-01", ar:"قائمة تحقق أول يوم الزيارة", std:"APP.03", pg:377, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APP-03-01-Visit-First-Day-Checklist.docx", x:"شرح-FRM-APP-03-01.docx"},
 {c:"APP-04-01", v:"FRM-APP-04-01", ar:"قائمة تحقق جلسة مراجعة المستندات", std:"APP.04", pg:378, keep:"إدارة الجودة + إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-APP-04-01-Visit-Documents-Review-Checklist.docx", x:"شرح-FRM-APP-04-01.docx"},
 {c:"APP-05-01", v:"FRM-APP-05-01", ar:"قائمة تحقق تتبع رحلة المريض وموجز اليوم", std:"APP.05", pg:379, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APP-05-01-Patient-Tracer-Day-Summary-Checklist.docx", x:"شرح-FRM-APP-05-01.docx"},
 {c:"APP-06-01", v:"FRM-APP-06-01", ar:"قائمة تحقق ملفات الموظفين وخطط سلامة البيئة", std:"APP.06", pg:381, keep:"الموارد البشرية + إدارة المرافق", ret:"5 سنوات", f:"GAHAR-FRM-APP-06-01-Staff-Files-Facility-Safety-Plans-Checklist.docx", x:"شرح-FRM-APP-06-01.docx"},
 {c:"APP-07-01", v:"FRM-APP-07-01", ar:"قائمة تحقق جولة بيئة الرعاية ومقابلة القيادة", std:"APP.07", pg:382, keep:"إدارة الجودة + المرافق", ret:"5 سنوات", f:"GAHAR-FRM-APP-07-01-Care-Environment-Tour-Checklist.docx", x:"شرح-FRM-APP-07-01.docx"},
 {c:"APP-08-01", v:"FRM-APP-08-01", ar:"قائمة تحقق مراجعة السجل الطبي في الزيارة", std:"APP.08", pg:383, keep:"إدارة المعلومات + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APP-08-01-Medical-Record-Review-Visit-Checklist.docx", x:"شرح-FRM-APP-08-01.docx"},
 {c:"APP-09-01", v:"FRM-APP-09-01", ar:"قائمة تحقق مراجعة الأدوية ومكافحة العدوى", std:"APP.09", pg:384, keep:"الصيدلة + مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-APP-09-01-Medication-Infection-Control-Review-Checklist.docx", x:"شرح-FRM-APP-09-01.docx"},
 {c:"APP-10-01", v:"FRM-APP-10-01", ar:"قائمة تحقق جلسات نهاية الزيارة الأربعة", std:"APP.10", pg:385, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-APP-10-01-Visit-Closing-Sessions-Checklist.docx", x:"شرح-FRM-APP-10-01.docx"},
 {c:"ATH-01-01", v:"FRM-ATH-01-01", ar:"سجل دعم رسالة المستشفى للتعليم الطبي", std:"ATH.01", pg:367, keep:"الشؤون الأكاديمية", ret:"دائم", f:"GAHAR-FRM-ATH-01-01-Mission-Supports-Medical-Education-Log.docx", x:"شرح-FRM-ATH-01-01.docx"},
 {c:"ATH-02-01", v:"FRM-ATH-02-01", ar:"سجل حوكمة التعليم الطبي", std:"ATH.02", pg:367, keep:"الشؤون الأكاديمية", ret:"5 سنوات", f:"GAHAR-FRM-ATH-02-01-Medical-Education-Governance-Log.docx", x:"شرح-FRM-ATH-02-01.docx"},
 {c:"ATH-03-01", v:"FRM-ATH-03-01", ar:"سجل تطوير المنهج ومراجعته", std:"ATH.03", pg:368, keep:"الشؤون الأكاديمية", ret:"5 سنوات", f:"GAHAR-FRM-ATH-03-01-Curriculum-Development-Review-Log.docx", x:"شرح-FRM-ATH-03-01.docx"},
 {c:"ATH-04-01", v:"FRM-ATH-04-01", ar:"سجل موافقة المريض على التعليم على السرير", std:"ATH.04", pg:369, keep:"الفريق المعالج + الشؤون الأكاديمية", ret:"5 سنوات", f:"GAHAR-FRM-ATH-04-01-Patient-Consent-Bedside-Teaching-Log.docx", x:"شرح-FRM-ATH-04-01.docx"},
 {c:"ATH-05-01", v:"FRM-ATH-05-01", ar:"سجل سلامة المريض أثناء التعليم الإكلينيكي", std:"ATH.05", pg:370, keep:"الشؤون الأكاديمية + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-ATH-05-01-Patient-Safety-Clinical-Teaching-Log.docx", x:"شرح-FRM-ATH-05-01.docx"},
 {c:"ATH-06-01", v:"FRM-ATH-06-01", ar:"سجل تهيئة أطباء الامتياز والمقيمين ونطاق عملهم", std:"ATH.06", pg:371, keep:"الشؤون الأكاديمية", ret:"5 سنوات", f:"GAHAR-FRM-ATH-06-01-Interns-Residents-Orientation-Scope-Log.docx", x:"شرح-FRM-ATH-06-01.docx"},
 {c:"ATH-07-01", v:"FRM-ATH-07-01", ar:"سجل المشاركة في برامج التعليم المهني بعد التخرج", std:"ATH.07", pg:372, keep:"الشؤون الأكاديمية", ret:"5 سنوات", f:"GAHAR-FRM-ATH-07-01-Postgraduate-Programs-Participation-Log.docx", x:"شرح-FRM-ATH-07-01.docx"},
 {c:"ATH-08-01", v:"FRM-ATH-08-01", ar:"سجل الإطار الأخلاقي والموافقات البحثية", std:"ATH.08", pg:373, keep:"لجنة أخلاقيات البحث", ret:"10 سنوات", f:"GAHAR-FRM-ATH-08-01-Research-Ethics-Approval-Log.docx", x:"شرح-FRM-ATH-08-01.docx"},
 {c:"ATH-09-01", v:"FRM-ATH-09-01", ar:"سجل حماية حقوق المريض أثناء أنشطة البحث", std:"ATH.09", pg:374, keep:"لجنة أخلاقيات البحث + الفريق البحثي", ret:"10 سنوات", f:"GAHAR-FRM-ATH-09-01-Research-Participant-Rights-Log.docx", x:"شرح-FRM-ATH-09-01.docx"},
 {c:"CAI-01-01", v:"FRM-CAI-01-01", ar:"سجل برنامج المشاركة المجتمعية", std:"CAI.01", pg:297, keep:"إدارة المشاركة المجتمعية", ret:"5 سنوات", f:"GAHAR-FRM-CAI-01-01-Community-Involvement-Program-Log.docx", x:"شرح-FRM-CAI-01-01.docx"},
 {c:"CAI-02-01", v:"FRM-CAI-02-01", ar:"سجل شركاء المجتمع وقنوات التواصل والشكاوى", std:"CAI.02", pg:298, keep:"إدارة المشاركة المجتمعية", ret:"5 سنوات", f:"GAHAR-FRM-CAI-02-01-Community-Partners-Communication-Log.docx", x:"شرح-FRM-CAI-02-01.docx"},
 {c:"CAI-03-01", v:"FRM-CAI-03-01", ar:"سجل تقييم احتياجات المجتمع", std:"CAI.03", pg:298, keep:"إدارة المشاركة المجتمعية", ret:"5 سنوات", f:"GAHAR-FRM-CAI-03-01-Community-Needs-Assessment-Log.docx", x:"شرح-FRM-CAI-03-01.docx"},
 {c:"CAI-04-01", v:"FRM-CAI-04-01", ar:"سجل أنشطة المشاركة والحالات المحولة", std:"CAI.04", pg:300, keep:"إدارة المشاركة المجتمعية", ret:"5 سنوات", f:"GAHAR-FRM-CAI-04-01-Community-Activities-Referral-Log.docx", x:"شرح-FRM-CAI-04-01.docx"},
 {c:"CAI-05-01", v:"FRM-CAI-05-01", ar:"سجل المبادرات الصحية الوطنية والإقليمية", std:"CAI.05", pg:300, keep:"إدارة المشاركة المجتمعية", ret:"5 سنوات", f:"GAHAR-FRM-CAI-05-01-Health-Initiatives-Monitoring-Log.docx", x:"شرح-FRM-CAI-05-01.docx"},
 {c:"CAI-06-01", v:"FRM-CAI-06-01", ar:"سجل تقييم نتائج برنامج المشاركة المجتمعية", std:"CAI.06", pg:301, keep:"إدارة المشاركة المجتمعية + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-CAI-06-01-Community-Program-Evaluation-Log.docx", x:"شرح-FRM-CAI-06-01.docx"},
 {c:"CAI-07-01", v:"FRM-CAI-07-01", ar:"سجل مراجعة المحتوى الإعلاني والترويجي", std:"CAI.07", pg:303, keep:"إدارة المستشفى + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-CAI-07-01-Hospital-Advertising-Content-Review-Log.docx", x:"شرح-FRM-CAI-07-01.docx"},
 {c:"CAI-08-01", v:"FRM-CAI-08-01", ar:"سجل الترويج للاعتماد ومشاركة الخبرة", std:"CAI.08", pg:304, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-CAI-08-01-Promoting-Accreditation-Experience-Log.docx", x:"شرح-FRM-CAI-08-01.docx"},
 {c:"CSS-01-01", v:"FRM-CSS-01-01", ar:"سجل قبول وخروج مرضى الرعاية الحرجة", std:"CSS.01", pg:106, keep:"وحدة الرعاية الحرجة", ret:"10 سنوات", f:"GAHAR-FRM-CSS-01-01-Critical-Care-Admission-Discharge-Log.docx", x:"شرح-FRM-CSS-01-01.docx"},
 {c:"CSS-02-01", v:"FRM-CSS-02-01", ar:"سجل ضبط حدود الإنذار والاستجابة له", std:"CSS.02", pg:107, keep:"الوحدات الحرجة + الهندسة الطبية", ret:"5 سنوات", f:"GAHAR-FRM-CSS-02-01-Critical-Alarm-Settings-Log.docx", x:"شرح-FRM-CSS-02-01.docx"},
 {c:"CSS-03-01", v:"FRM-CSS-03-01", ar:"سجل وسم الخطوط ومراجعتها عند التسليم", std:"CSS.03", pg:108, keep:"الوحدات الحرجة + التمريض", ret:"3 سنوات", f:"GAHAR-FRM-CSS-03-01-Tubing-Labelling-Check-Log.docx", x:"شرح-FRM-CSS-03-01.docx"},
 {c:"CSS-04-01", v:"FRM-CSS-04-01", ar:"سجل الرعاية التلطيفية وإعادة تقييم الألم", std:"CSS.04", pg:109, keep:"الفريق المعالج + التمريض", ret:"10 سنوات", f:"GAHAR-FRM-CSS-04-01-End-of-Life-Care-Log.docx", x:"شرح-FRM-CSS-04-01.docx"},
 {c:"CSS-05-01", v:"FRM-CSS-05-01", ar:"سجل الإنعاش وقائمة تحقق عربة الإنعاش", std:"CSS.05", pg:110, keep:"فريق الإنعاش + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-CSS-05-01-Resuscitation-Cart-Check-Log.docx", x:"شرح-FRM-CSS-05-01.docx"},
 {c:"CSS-06-01", v:"FRM-CSS-06-01", ar:"سجل جلسة الغسيل الكلوي", std:"CSS.06", pg:111, keep:"وحدة الغسيل الكلوي", ret:"10 سنوات", f:"GAHAR-FRM-CSS-06-01-Dialysis-Session-Log.docx", x:"شرح-FRM-CSS-06-01.docx"},
 {c:"CSS-07-01", v:"FRM-CSS-07-01", ar:"سجل التحقق من جرعة العلاج الكيميائي وتحضيرها", std:"CSS.07", pg:112, keep:"وحدة الأورام + الصيدلة", ret:"10 سنوات", f:"GAHAR-FRM-CSS-07-01-Chemotherapy-Preparation-Check-Log.docx", x:"شرح-FRM-CSS-07-01.docx"},
 {c:"CSS-08-01", v:"FRM-CSS-08-01", ar:"سجل التحقق من جرعة العلاج الإشعاعي والجلسات", std:"CSS.08", pg:113, keep:"وحدة العلاج الإشعاعي + الفيزياء الطبية", ret:"10 سنوات", f:"GAHAR-FRM-CSS-08-01-Radiotherapy-Dose-Verification-Log.docx", x:"شرح-FRM-CSS-08-01.docx"},
 {c:"CSS-09-01", v:"FRM-CSS-09-01", ar:"سجل الولادة ومراقبة الجنين", std:"CSS.09", pg:115, keep:"قسم الولادة", ret:"10 سنوات", f:"GAHAR-FRM-CSS-09-01-Childbirth-Fetal-Monitoring-Log.docx", x:"شرح-FRM-CSS-09-01.docx"},
 {c:"CSS-10-01", v:"FRM-CSS-10-01", ar:"سجل جلسات التأهيل وخطة التقدم", std:"CSS.10", pg:116, keep:"قسم التأهيل", ret:"5 سنوات", f:"GAHAR-FRM-CSS-10-01-Rehabilitation-Session-Log.docx", x:"شرح-FRM-CSS-10-01.docx"},
 {c:"CSS-11-01", v:"FRM-CSS-11-01", ar:"سجل مراقبة مريض الصحة النفسية والجلسات", std:"CSS.11", pg:117, keep:"قسم الصحة النفسية", ret:"10 سنوات", f:"GAHAR-FRM-CSS-11-01-Mental-Health-Shift-Monitoring-Log.docx", x:"شرح-FRM-CSS-11-01.docx"},
 {c:"CSS-12-01", v:"FRM-CSS-12-01", ar:"سجل القيود والعزل والمراقبة كل 15 دقيقة", std:"CSS.12", pg:119, keep:"الفريق المعالج + التمريض + الجودة", ret:"10 سنوات", f:"GAHAR-FRM-CSS-12-01-Restraint-Seclusion-Monitoring-Log.docx", x:"شرح-FRM-CSS-12-01.docx"},
 {c:"CSS-13-01", v:"FRM-CSS-13-01", ar:"سجل مراقبة أعراض الانسحاب والخطة العلاجية", std:"CSS.13", pg:120, keep:"قسم علاج الإدمان", ret:"10 سنوات", f:"GAHAR-FRM-CSS-13-01-Substance-Use-Withdrawal-Monitoring-Log.docx", x:"شرح-FRM-CSS-13-01.docx"},
 {c:"CSS-14-01", v:"FRM-CSS-14-01", ar:"سجل قائمة الانتظار والموافقة والمتابعة", std:"CSS.14", pg:121, keep:"برنامج نقل الأعضاء", ret:"دائم", f:"GAHAR-FRM-CSS-14-01-Organ-Transplant-Listing-Followup-Log.docx", x:"شرح-FRM-CSS-14-01.docx"},
 {c:"DAS-01-01", v:"FRM-DAS-01-01", ar:"سجل تشغيل خدمات الأشعة والطاقة الاستيعابية", std:"DAS.01", pg:131, keep:"إدارة الأشعة", ret:"3 سنوات", f:"GAHAR-FRM-DAS-01-01-Radiology-Service-Capacity-Log.docx", x:"شرح-FRM-DAS-01-01.docx"},
 {c:"DAS-02-01", v:"FRM-DAS-02-01", ar:"ملف كفاءة العامل في الأشعة", std:"DAS.02", pg:132, keep:"إدارة الأشعة", ret:"مدة العمل + 3 سنوات", f:"GAHAR-FRM-DAS-02-01-Radiology-Staff-Competency-File.docx", x:"شرح-FRM-DAS-02-01.docx"},
 {c:"DAS-03-01", v:"FRM-DAS-03-01", ar:"سجل الصبغة والتهدئة والتحقق من الهوية", std:"DAS.03", pg:132, keep:"إدارة الأشعة", ret:"5 سنوات", f:"GAHAR-FRM-DAS-03-01-Radiology-Contrast-Sedation-Log.docx", x:"شرح-FRM-DAS-03-01.docx"},
 {c:"DAS-04-01", v:"FRM-DAS-04-01", ar:"سجل مراجعة طلبات الفحص وتعليمات التحضير", std:"DAS.04", pg:134, keep:"إدارة الأشعة", ret:"3 سنوات", f:"GAHAR-FRM-DAS-04-01-Radiology-Request-Review-Log.docx", x:"شرح-FRM-DAS-04-01.docx"},
 {c:"DAS-05-01", v:"FRM-DAS-05-01", ar:"سجل ضبط جودة أجهزة الأشعة", std:"DAS.05", pg:135, keep:"إدارة الأشعة + الفيزياء الطبية", ret:"5 سنوات", f:"GAHAR-FRM-DAS-05-01-Radiology-Quality-Control-Log.docx", x:"شرح-FRM-DAS-05-01.docx"},
 {c:"DAS-06-01", v:"FRM-DAS-06-01", ar:"سجل اعتماد ومراجعة بروتوكولات الفحص", std:"DAS.06", pg:136, keep:"إدارة الأشعة", ret:"5 سنوات", f:"GAHAR-FRM-DAS-06-01-Radiology-Protocol-Review-Log.docx", x:"شرح-FRM-DAS-06-01.docx"},
 {c:"DAS-07-01", v:"FRM-DAS-07-01", ar:"سجل أزمنة الإبلاغ عن نتائج الأشعة", std:"DAS.07", pg:137, keep:"إدارة الأشعة", ret:"3 سنوات", f:"GAHAR-FRM-DAS-07-01-Radiology-Reporting-Time-Log.docx", x:"شرح-FRM-DAS-07-01.docx"},
 {c:"DAS-08-01", v:"FRM-DAS-08-01", ar:"سجل تسليم تقارير الأشعة في الملف الطبي", std:"DAS.08", pg:138, keep:"إدارة الأشعة + السجل الطبي", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-DAS-08-01-Radiology-Report-Delivery-Log.docx", x:"شرح-FRM-DAS-08-01.docx"},
 {c:"DAS-09-01", v:"FRM-DAS-09-01", ar:"سجل السلامة الإشعاعية والشارات والمعايرة", std:"DAS.09", pg:139, keep:"الفيزياء الطبية + السلامة", ret:"5 سنوات", f:"GAHAR-FRM-DAS-09-01-Radiation-Safety-Log.docx", x:"شرح-FRM-DAS-09-01.docx"},
 {c:"DAS-10-01", v:"FRM-DAS-10-01", ar:"سجل تشغيل المعمل وأزمنة الفحوص", std:"DAS.10", pg:140, keep:"مدير المعمل", ret:"3 سنوات", f:"GAHAR-FRM-DAS-10-01-Lab-Service-Capacity-Log.docx", x:"شرح-FRM-DAS-10-01.docx"},
 {c:"DAS-11-01", v:"FRM-DAS-11-01", ar:"ملف كفاءة العامل في المعمل", std:"DAS.11", pg:141, keep:"مدير المعمل", ret:"مدة العمل + 3 سنوات", f:"GAHAR-FRM-DAS-11-01-Lab-Staff-Competency-File.docx", x:"شرح-FRM-DAS-11-01.docx"},
 {c:"DAS-12-01", v:"FRM-DAS-12-01", ar:"سجل استلام الكواشف وتخزينها وإتلافها", std:"DAS.12", pg:142, keep:"مدير المعمل + المخازن", ret:"3 سنوات", f:"GAHAR-FRM-DAS-12-01-Lab-Reagents-Storage-Log.docx", x:"شرح-FRM-DAS-12-01.docx"},
 {c:"DAS-13-01", v:"FRM-DAS-13-01", ar:"سجل التعامل مع المعامل الخارجية وتقييمها", std:"DAS.13", pg:143, keep:"مدير المعمل", ret:"5 سنوات", f:"GAHAR-FRM-DAS-13-01-External-Lab-Referral-Log.docx", x:"شرح-FRM-DAS-13-01.docx"},
 {c:"DAS-14-01", v:"FRM-DAS-14-01", ar:"سجل ما قبل التحليل: الطلب والسحب", std:"DAS.14", pg:144, keep:"مدير المعمل + التمريض", ret:"3 سنوات", f:"GAHAR-FRM-DAS-14-01-Lab-Preanalytical-Log.docx", x:"شرح-FRM-DAS-14-01.docx"},
 {c:"DAS-15-01", v:"FRM-DAS-15-01", ar:"سجل استلام ورفض العينات وتتبعها", std:"DAS.15", pg:145, keep:"مدير المعمل", ret:"3 سنوات", f:"GAHAR-FRM-DAS-15-01-Lab-Sample-Receipt-Log.docx", x:"شرح-FRM-DAS-15-01.docx"},
 {c:"DAS-16-01", v:"FRM-DAS-16-01", ar:"ملف التحقق من طريقة فحص", std:"DAS.16", pg:146, keep:"مدير المعمل", ret:"5 سنوات", f:"GAHAR-FRM-DAS-16-01-Lab-Method-Verification-File.docx", x:"شرح-FRM-DAS-16-01.docx"},
 {c:"DAS-17-01", v:"FRM-DAS-17-01", ar:"سجل اعتماد تعليمات الفحص والانحرافات", std:"DAS.17", pg:147, keep:"مدير المعمل", ret:"5 سنوات", f:"GAHAR-FRM-DAS-17-01-Lab-SOP-Control-Log.docx", x:"شرح-FRM-DAS-17-01.docx"},
 {c:"DAS-18-01", v:"FRM-DAS-18-01", ar:"سجل ضبط الجودة الداخلي ومخططاته", std:"DAS.18", pg:148, keep:"مدير المعمل", ret:"5 سنوات", f:"GAHAR-FRM-DAS-18-01-Lab-Internal-QC-Log.docx", x:"شرح-FRM-DAS-18-01.docx"},
 {c:"DAS-19-01", v:"FRM-DAS-19-01", ar:"سجل التقييم الخارجي لجودة المعمل", std:"DAS.19", pg:149, keep:"مدير المعمل", ret:"5 سنوات", f:"GAHAR-FRM-DAS-19-01-Lab-External-Quality-Log.docx", x:"شرح-FRM-DAS-19-01.docx"},
 {c:"DAS-20-01", v:"FRM-DAS-20-01", ar:"سجل اعتماد وإصدار نتائج المعمل", std:"DAS.20", pg:150, keep:"مدير المعمل", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-DAS-20-01-Lab-Result-Release-Log.docx", x:"شرح-FRM-DAS-20-01.docx"},
 {c:"DAS-21-01", v:"FRM-DAS-21-01", ar:"سجل أزمنة إبلاغ نتائج المعمل", std:"DAS.21", pg:151, keep:"مدير المعمل", ret:"3 سنوات", f:"GAHAR-FRM-DAS-21-01-Lab-Turnaround-Report.docx", x:"شرح-FRM-DAS-21-01.docx"},
 {c:"DAS-22-01", v:"FRM-DAS-22-01", ar:"سجل الفحوص العاجلة وإبلاغ نتائجها", std:"DAS.22", pg:152, keep:"مدير المعمل", ret:"3 سنوات", f:"GAHAR-FRM-DAS-22-01-Lab-Urgent-Results-Log.docx", x:"شرح-FRM-DAS-22-01.docx"},
 {c:"DAS-23-01", v:"FRM-DAS-23-01", ar:"سجل سلامة المعمل والمواد الخطرة", std:"DAS.23", pg:153, keep:"مدير المعمل + السلامة", ret:"5 سنوات", f:"GAHAR-FRM-DAS-23-01-Lab-Safety-Log.docx", x:"شرح-FRM-DAS-23-01.docx"},
 {c:"DAS-24-01", v:"FRM-DAS-24-01", ar:"سجل اعتماد أجهزة الفحص بجانب المريض ومعايرتها", std:"DAS.24", pg:154, keep:"مدير المعمل", ret:"5 سنوات", f:"GAHAR-FRM-DAS-24-01-Point-of-Care-Testing-Log.docx", x:"شرح-FRM-DAS-24-01.docx"},
 {c:"DAS-25-01", v:"FRM-DAS-25-01", ar:"سجل وحدات الدم والانحرافات والمؤشرات", std:"DAS.25", pg:155, keep:"بنك الدم", ret:"5 سنوات", f:"GAHAR-FRM-DAS-25-01-Blood-Bank-Units-Log.docx", x:"شرح-FRM-DAS-25-01.docx"},
 {c:"DAS-26-01", v:"FRM-DAS-26-01", ar:"سجل قبول واستبعاد المتبرعين", std:"DAS.26", pg:156, keep:"بنك الدم", ret:"5 سنوات", f:"GAHAR-FRM-DAS-26-01-Blood-Donor-Screening-Log.docx", x:"شرح-FRM-DAS-26-01.docx"},
 {c:"DAS-27-01", v:"FRM-DAS-27-01", ar:"سجل تجهيز وفحص مكونات الدم", std:"DAS.27", pg:157, keep:"بنك الدم", ret:"5 سنوات", f:"GAHAR-FRM-DAS-27-01-Blood-Component-Processing-Log.docx", x:"شرح-FRM-DAS-27-01.docx"},
 {c:"DAS-28-01", v:"FRM-DAS-28-01", ar:"سجل وسم وحدات الدم وحرارة التخزين", std:"DAS.28", pg:158, keep:"بنك الدم", ret:"5 سنوات", f:"GAHAR-FRM-DAS-28-01-Blood-Storage-Temperature-Log.docx", x:"شرح-FRM-DAS-28-01.docx"},
 {c:"DAS-29-01", v:"FRM-DAS-29-01", ar:"سجل فحص وحدات الدم من بنك متعاقد", std:"DAS.29", pg:300, keep:"بنك الدم", ret:"5 سنوات", f:"GAHAR-FRM-DAS-29-01-Contract-Blood-Bank-Log.docx", x:"شرح-FRM-DAS-29-01.docx"},
 {c:"DAS-30-01", v:"FRM-DAS-30-01", ar:"سجل صرف وحدات الدم والفحص البصري", std:"DAS.30", pg:302, keep:"بنك الدم + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-DAS-30-01-Blood-Issue-Transfusion-Log.docx", x:"شرح-FRM-DAS-30-01.docx"},
 {c:"EFS-01-01", v:"FRM-EFS-01-01", ar:"سجل ملاحظات الجهات الخارجية وخطط تصحيحها", std:"EFS.01", pg:223, keep:"إدارة السلامة والصحة المهنية", ret:"5 سنوات", f:"GAHAR-FRM-EFS-01-01-External-Agency-Findings-Log.docx", x:"شرح-FRM-EFS-01-01.docx"},
 {c:"EFS-02-01", v:"FRM-EFS-02-01", ar:"قائمة تحقق المرور على سلامة البيئة وسجل الجولات", std:"EFS.02", pg:224, keep:"لجنة الإشراف على سلامة البيئة", ret:"3 سنوات", f:"GAHAR-FRM-EFS-02-01-Environment-Safety-Round.docx", x:"شرح-FRM-EFS-02-01.docx"},
 {c:"EFS-03-01", v:"FRM-EFS-03-01", ar:"سجل صيانة واختبار أنظمة الإنذار والإطفاء", std:"EFS.03", pg:225, keep:"إدارة السلامة + الصيانة", ret:"5 سنوات", f:"GAHAR-FRM-EFS-03-01-Fire-Systems-Test-Log.docx", x:"شرح-FRM-EFS-03-01.docx"},
 {c:"EFS-04-01", v:"FRM-EFS-04-01", ar:"سجل تدريب الحريق والإخلاء وتقييمه", std:"EFS.04", pg:227, keep:"إدارة السلامة", ret:"5 سنوات", f:"GAHAR-FRM-EFS-04-01-Fire-Drills-Record.docx", x:"شرح-FRM-EFS-04-01.docx"},
 {c:"EFS-05-01", v:"FRM-EFS-05-01", ar:"سجل الجولات الرقابية على بيئة خالية من التدخين", std:"EFS.05", pg:227, keep:"إدارة السلامة + لجنة مكافحة التدخين", ret:"3 سنوات", f:"GAHAR-FRM-EFS-05-01-Smoke-Free-Rounds.docx", x:"شرح-FRM-EFS-05-01.docx"},
 {c:"EFS-06-01", v:"FRM-EFS-06-01", ar:"جرد المواد الخطرة وسجل الانسكابات والتعرضات", std:"EFS.06", pg:228, keep:"إدارة السلامة + الصيدلية + مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-EFS-06-01-Hazardous-Materials-Inventory.docx", x:"شرح-FRM-EFS-06-01.docx"},
 {c:"EFS-07-01", v:"FRM-EFS-07-01", ar:"سجل تقييم مخاطر بيئة العمل وتسليم مهمات الوقاية", std:"EFS.07", pg:230, keep:"إدارة السلامة والصحة المهنية", ret:"5 سنوات", f:"GAHAR-FRM-EFS-07-01-Workplace-Safety-Assessment.docx", x:"شرح-FRM-EFS-07-01.docx"},
 {c:"EFS-08-01", v:"FRM-EFS-08-01", ar:"تقييم المخاطر قبل الإنشاء وتصريح العمل", std:"EFS.08", pg:231, keep:"إدارة المشروعات + السلامة", ret:"مدة المشروع + 5 سنوات", f:"GAHAR-FRM-EFS-08-01-Pre-Construction-Risk-Assessment.docx", x:"شرح-FRM-EFS-08-01.docx"},
 {c:"EFS-09-01", v:"FRM-EFS-09-01", ar:"سجل الزوار والوقائع الأمنية", std:"EFS.09", pg:232, keep:"إدارة الأمن", ret:"3 سنوات (الوقائع الجسيمة 5 سنوات)", f:"GAHAR-FRM-EFS-09-01-Security-Visitors-Incidents.docx", x:"شرح-FRM-EFS-09-01.docx"},
 {c:"EFS-10-01", v:"FRM-EFS-10-01", ar:"بطاقة جهاز طبي وسجل الصيانة والمعايرة", std:"EFS.10", pg:233, keep:"إدارة الهندسة الطبية", ret:"عمر الجهاز + 5 سنوات", f:"GAHAR-FRM-EFS-10-01-Medical-Equipment-Card.docx", x:"شرح-FRM-EFS-10-01.docx"},
 {c:"EFS-11-01", v:"FRM-EFS-11-01", ar:"سجل اختبار الأنظمة الأساسية والأعطال", std:"EFS.11", pg:235, keep:"إدارة الصيانة", ret:"5 سنوات", f:"GAHAR-FRM-EFS-11-01-Critical-Systems-Test-Log.docx", x:"شرح-FRM-EFS-11-01.docx"},
 {c:"EFS-12-01", v:"FRM-EFS-12-01", ar:"سجل مراقبة جودة المياه ونتائج التحليل", std:"EFS.12", pg:236, keep:"إدارة الصيانة + مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-EFS-12-01-Water-Quality-Log.docx", x:"شرح-FRM-EFS-12-01.docx"},
 {c:"EFS-13-01", v:"FRM-EFS-13-01", ar:"سجل تدريب وتفعيل خطة الطوارئ والكوارث", std:"EFS.13", pg:237, keep:"إدارة الطوارئ والكوارث", ret:"5 سنوات", f:"GAHAR-FRM-EFS-13-01-Emergency-Preparedness-Drill.docx", x:"شرح-FRM-EFS-13-01.docx"},
 {c:"EFS-14-01", v:"FRM-EFS-14-01", ar:"سجل الأنشطة البيئية والاستهلاك", std:"EFS.14", pg:239, keep:"إدارة السلامة + الجودة", ret:"3 سنوات", f:"GAHAR-FRM-EFS-14-01-Environmental-Sustainability-Log.docx", x:"شرح-FRM-EFS-14-01.docx"},
 {c:"GSR-01-01", v:"FRM-GSR-01-01", ar:"سجل متابعة تحديد هوية المريض على مستوى المستشفى", std:"GSR.01", pg:58, keep:"الجودة + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-GSR-01-01-Patient-Identification-Monitoring-Log.docx", x:"شرح-FRM-GSR-01-01.docx"},
 {c:"GSR-02-01", v:"FRM-GSR-02-01", ar:"سجل الأوامر الشفهية والهاتفية وإعادة القراءة", std:"GSR.02", pg:96, keep:"التمريض + الأطباء", ret:"5 سنوات", f:"GAHAR-FRM-GSR-02-01-Verbal-Orders-Readback-Log.docx", x:"شرح-FRM-GSR-02-01.docx"},
 {c:"GSR-03-01", v:"FRM-GSR-03-01", ar:"سجل تبليغ النتائج الحرجة", std:"GSR.03", pg:97, keep:"المعمل + الأشعة + الأقسام", ret:"10 سنوات", f:"GAHAR-FRM-GSR-03-01-Critical-Results-Notification-Log.docx", x:"شرح-FRM-GSR-03-01.docx"},
 {c:"GSR-04-01", v:"FRM-GSR-04-01", ar:"سجل تسليم الرعاية بين الورديات", std:"GSR.04", pg:62, keep:"التمريض + الأطباء", ret:"5 سنوات", f:"GAHAR-FRM-GSR-04-01-Handover-Communication-Log.docx", x:"شرح-FRM-GSR-04-01.docx"},
 {c:"GSR-05-01", v:"FRM-GSR-05-01", ar:"سجل متابعة الوقاية من السقوط على مستوى المستشفى", std:"GSR.05", pg:88, keep:"الجودة + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-GSR-05-01-Fall-Prevention-Monitoring-Log.docx", x:"شرح-FRM-GSR-05-01.docx"},
 {c:"GSR-06-01", v:"FRM-GSR-06-01", ar:"سجل متابعة الوقاية من قرح الفراش", std:"GSR.06", pg:89, keep:"التمريض + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-06-01-Pressure-Ulcer-Prevention-Log.docx", x:"شرح-FRM-GSR-06-01.docx"},
 {c:"GSR-07-01", v:"FRM-GSR-07-01", ar:"سجل الوقاية من الجلطات الوريدية", std:"GSR.07", pg:90, keep:"الأطباء + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-07-01-VTE-Prevention-Log.docx", x:"شرح-FRM-GSR-07-01.docx"},
 {c:"GSR-08-01", v:"FRM-GSR-08-01", ar:"سجل متابعة الإنذارات الحرجة على مستوى المستشفى", std:"GSR.08", pg:107, keep:"الهندسة الطبية + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-GSR-08-01-Critical-Alarms-Hospital-Monitoring-Log.docx", x:"شرح-FRM-GSR-08-01.docx"},
 {c:"GSR-09-01", v:"FRM-GSR-09-01", ar:"سجل متابعة منع التوصيل الخاطئ على مستوى المستشفى", std:"GSR.09", pg:108, keep:"التمريض + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-09-01-Tubing-Misconnection-Hospital-Log.docx", x:"شرح-FRM-GSR-09-01.docx"},
 {c:"GSR-10-01", v:"FRM-GSR-10-01", ar:"سجل الاعتراف بالتدهور السريري والاستجابة", std:"GSR.10", pg:100, keep:"الأطباء + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-GSR-10-01-Clinical-Deterioration-Response-Log.docx", x:"شرح-FRM-GSR-10-01.docx"},
 {c:"GSR-11-01", v:"FRM-GSR-11-01", ar:"سجل الاستجابة لتوقف القلب والتنفس", std:"GSR.11", pg:110, keep:"فريق الإنعاش", ret:"5 سنوات", f:"GAHAR-FRM-GSR-11-01-Cardiac-Arrest-Response-Log.docx", x:"شرح-FRM-GSR-11-01.docx"},
 {c:"GSR-12-01", v:"FRM-GSR-12-01", ar:"سجل برنامج سلامة الإشعاع", std:"GSR.12", pg:139, keep:"مسؤول السلامة الإشعاعية", ret:"10 سنوات", f:"GAHAR-FRM-GSR-12-01-Radiation-Safety-Program-Log.docx", x:"شرح-FRM-GSR-12-01.docx"},
 {c:"GSR-13-01", v:"FRM-GSR-13-01", ar:"سجل برنامج سلامة المختبر", std:"GSR.13", pg:153, keep:"مسؤول سلامة المعمل", ret:"10 سنوات", f:"GAHAR-FRM-GSR-13-01-Laboratory-Safety-Program-Log.docx", x:"شرح-FRM-GSR-13-01.docx"},
 {c:"GSR-14-01", v:"FRM-GSR-14-01", ar:"سجل متابعة تعليم موضع الجراحة على مستوى المستشفى", std:"GSR.14", pg:172, keep:"الجراحة + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-14-01-Surgical-Site-Marking-Hospital-Log.docx", x:"شرح-FRM-GSR-14-01.docx"},
 {c:"GSR-15-01", v:"FRM-GSR-15-01", ar:"سجل الالتزام بقائمة التحقق قبل العملية", std:"GSR.15", pg:173, keep:"غرفة العمليات + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-15-01-Preop-Checklist-Compliance-Log.docx", x:"شرح-FRM-GSR-15-01.docx"},
 {c:"GSR-16-01", v:"FRM-GSR-16-01", ar:"سجل الالتزام بالتوقف قبل الشق وتسجيل الخروج", std:"GSR.16", pg:174, keep:"غرفة العمليات + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-16-01-Time-Out-Sign-Out-Compliance-Log.docx", x:"شرح-FRM-GSR-16-01.docx"},
 {c:"GSR-17-01", v:"FRM-GSR-17-01", ar:"سجل منع احتباس الأدوات والعد الجراحي", std:"GSR.17", pg:176, keep:"غرفة العمليات + الجودة", ret:"10 سنوات", f:"GAHAR-FRM-GSR-17-01-Retained-Items-Prevention-Log.docx", x:"شرح-FRM-GSR-17-01.docx"},
 {c:"GSR-18-01", v:"FRM-GSR-18-01", ar:"سجل المطابقة الدوائية", std:"GSR.18", pg:205, keep:"الصيدلة + الأطباء + التمريض", ret:"10 سنوات", f:"GAHAR-FRM-GSR-18-01-Medication-Reconciliation-Log.docx", x:"شرح-FRM-GSR-18-01.docx"},
 {c:"GSR-19-01", v:"FRM-GSR-19-01", ar:"سجل تخزين الأدوية ووضع الملصقات", std:"GSR.19", pg:199, keep:"الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-19-01-Medication-Storage-Labelling-Compliance-Log.docx", x:"شرح-FRM-GSR-19-01.docx"},
 {c:"GSR-20-01", v:"FRM-GSR-20-01", ar:"سجل الأدوية عالية الخطورة والإلكتروليتات المركزة", std:"GSR.20", pg:201, keep:"الصيدلة + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-GSR-20-01-High-Alert-Medications-Log.docx", x:"شرح-FRM-GSR-20-01.docx"},
 {c:"GSR-21-01", v:"FRM-GSR-21-01", ar:"سجل الأدوية المتشابهة في الشكل أو الاسم", std:"GSR.21", pg:202, keep:"الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-GSR-21-01-Look-Alike-Sound-Alike-Log.docx", x:"شرح-FRM-GSR-21-01.docx"},
 {c:"GSR-22-01", v:"FRM-GSR-22-01", ar:"سجل نظافة الأيدي ومتابعة الالتزام", std:"GSR.22", pg:250, keep:"مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-GSR-22-01-Hand-Hygiene-Compliance-Log.docx", x:"شرح-FRM-GSR-22-01.docx"},
 {c:"GSR-23-01", v:"FRM-GSR-23-01", ar:"سجل خطة سلامة الحريق والدخان", std:"GSR.23", pg:225, keep:"إدارة المرافق + السلامة", ret:"10 سنوات", f:"GAHAR-FRM-GSR-23-01-Fire-Smoke-Safety-Plan-Log.docx", x:"شرح-FRM-GSR-23-01.docx"},
 {c:"GSR-24-01", v:"FRM-GSR-24-01", ar:"سجل تمارين الحريق والإخلاء", std:"GSR.24", pg:227, keep:"إدارة السلامة", ret:"10 سنوات", f:"GAHAR-FRM-GSR-24-01-Fire-Drill-Log.docx", x:"شرح-FRM-GSR-24-01.docx"},
 {c:"GSR-25-01", v:"FRM-GSR-25-01", ar:"سجل إدارة المواد الخطرة والنفايات", std:"GSR.25", pg:228, keep:"إدارة السلامة + المرافق", ret:"10 سنوات", f:"GAHAR-FRM-GSR-25-01-Hazardous-Materials-Waste-Log.docx", x:"شرح-FRM-GSR-25-01.docx"},
 {c:"GSR-26-01", v:"FRM-GSR-26-01", ar:"سجل خطة السلامة والأمن", std:"GSR.26", pg:230, keep:"إدارة الأمن", ret:"10 سنوات", f:"GAHAR-FRM-GSR-26-01-Security-Safety-Plan-Log.docx", x:"شرح-FRM-GSR-26-01.docx"},
 {c:"GSR-27-01", v:"FRM-GSR-27-01", ar:"سجل خطة إدارة المعدات الطبية", std:"GSR.27", pg:233, keep:"الهندسة الطبية", ret:"10 سنوات", f:"GAHAR-FRM-GSR-27-01-Medical-Equipment-Plan-Log.docx", x:"شرح-FRM-GSR-27-01.docx"},
 {c:"GSR-28-01", v:"FRM-GSR-28-01", ar:"سجل خطة المرافق الأساسية", std:"GSR.28", pg:235, keep:"إدارة المرافق", ret:"10 سنوات", f:"GAHAR-FRM-GSR-28-01-Utilities-Plan-Log.docx", x:"شرح-FRM-GSR-28-01.docx"},
 {c:"GSR-29-01", v:"FRM-GSR-29-01", ar:"سجل متابعة الاختصارات الممنوعة على مستوى المستشفى", std:"GSR.29", pg:335, keep:"الجودة + إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-GSR-29-01-Abbreviations-Compliance-Hospital-Log.docx", x:"شرح-FRM-GSR-29-01.docx"},
 {c:"ICD-01-01", v:"FRM-ICD-01-01", ar:"سجل توحيد الرعاية ومراجعة الالتزام", std:"ICD.01", pg:79, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-ICD-01-01-Uniform-Care-Compliance-Log.docx", x:"شرح-FRM-ICD-01-01.docx"},
 {c:"ICD-02-01", v:"FRM-ICD-02-01", ar:"سجل بلاغات ما قبل المستشفى وأزمنة الاستجابة", std:"ICD.02", pg:80, keep:"إدارة الطوارئ", ret:"5 سنوات", f:"GAHAR-FRM-ICD-02-01-Prehospital-Response-Log.docx", x:"شرح-FRM-ICD-02-01.docx"},
 {c:"ICD-03-01", v:"FRM-ICD-03-01", ar:"سجل الفرز وسجل الطوارئ", std:"ICD.03", pg:81, keep:"قسم الطوارئ", ret:"10 سنوات", f:"GAHAR-FRM-ICD-03-01-Triage-and-Emergency-Register.docx", x:"شرح-FRM-ICD-03-01.docx"},
 {c:"ICD-04-01", v:"FRM-ICD-04-01", ar:"سجل تدريب ومحاكاة أدلة الطوارئ", std:"ICD.04", pg:82, keep:"التعليم الطبي", ret:"5 سنوات", f:"GAHAR-FRM-ICD-04-01-Emergency-Guidelines-Training-Log.docx", x:"شرح-FRM-ICD-04-01.docx"},
 {c:"ICD-05-01", v:"FRM-ICD-05-01", ar:"سجل المواعيد والانتظار في العيادات الخارجية", std:"ICD.05", pg:82, keep:"إدارة العيادات", ret:"5 سنوات", f:"GAHAR-FRM-ICD-05-01-Outpatient-Appointments-Waiting-Log.docx", x:"شرح-FRM-ICD-05-01.docx"},
 {c:"ICD-06-01", v:"FRM-ICD-06-01", ar:"سجل التقييم الطبي الأولي", std:"ICD.06", pg:83, keep:"الأطباء", ret:"10 سنوات", f:"GAHAR-FRM-ICD-06-01-Initial-Medical-Assessment-Log.docx", x:"شرح-FRM-ICD-06-01.docx"},
 {c:"ICD-07-01", v:"FRM-ICD-07-01", ar:"سجل التقييم التمريضي وإعادات التقييم", std:"ICD.07", pg:84, keep:"التمريض", ret:"10 سنوات", f:"GAHAR-FRM-ICD-07-01-Nursing-Assessment-Reassessment-Log.docx", x:"شرح-FRM-ICD-07-01.docx"},
 {c:"ICD-08-01", v:"FRM-ICD-08-01", ar:"سجل فحص الاحتياجات الإضافية", std:"ICD.08", pg:85, keep:"التمريض + الخدمة الاجتماعية", ret:"10 سنوات", f:"GAHAR-FRM-ICD-08-01-Additional-Needs-Screening-Log.docx", x:"شرح-FRM-ICD-08-01.docx"},
 {c:"ICD-09-01", v:"FRM-ICD-09-01", ar:"سجل تقييم الألم وإدارته", std:"ICD.09", pg:87, keep:"التمريض + الأطباء", ret:"10 سنوات", f:"GAHAR-FRM-ICD-09-01-Pain-Assessment-Management-Log.docx", x:"شرح-FRM-ICD-09-01.docx"},
 {c:"ICD-10-01", v:"FRM-ICD-10-01", ar:"سجل تقييم خطر السقوط والتدابير المطبقة", std:"ICD.10", pg:88, keep:"التمريض", ret:"5 سنوات", f:"GAHAR-FRM-ICD-10-01-Fall-Risk-Measures-Log.docx", x:"شرح-FRM-ICD-10-01.docx"},
 {c:"ICD-11-01", v:"FRM-ICD-11-01", ar:"سجل منع قرح الفراش", std:"ICD.11", pg:89, keep:"التمريض", ret:"5 سنوات", f:"GAHAR-FRM-ICD-11-01-Pressure-Ulcer-Prevention-Log.docx", x:"شرح-FRM-ICD-11-01.docx"},
 {c:"ICD-12-01", v:"FRM-ICD-12-01", ar:"سجل تقييم خطر الجلطات والوقاية منها", std:"ICD.12", pg:90, keep:"الأطباء + الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-ICD-12-01-VTE-Risk-Prophylaxis-Log.docx", x:"شرح-FRM-ICD-12-01.docx"},
 {c:"ICD-13-01", v:"FRM-ICD-13-01", ar:"سجل تقييم الاحتياجات الغذائية ومتابعتها", std:"ICD.13", pg:91, keep:"التغذية + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-ICD-13-01-Nutritional-Screening-Log.docx", x:"شرح-FRM-ICD-13-01.docx"},
 {c:"ICD-14-01", v:"FRM-ICD-14-01", ar:"سجل رعاية فئات المرضى ذوي الاحتياجات الخاصة", std:"ICD.14", pg:92, keep:"التمريض + الخدمة الاجتماعية", ret:"5 سنوات", f:"GAHAR-FRM-ICD-14-01-Special-Populations-Care-Log.docx", x:"شرح-FRM-ICD-14-01.docx"},
 {c:"ICD-15-01", v:"FRM-ICD-15-01", ar:"سجل خطة الرعاية الفردية وتحديثها", std:"ICD.15", pg:93, keep:"الفريق المعالج", ret:"10 سنوات", f:"GAHAR-FRM-ICD-15-01-Individual-Care-Plan-Log.docx", x:"شرح-FRM-ICD-15-01.docx"},
 {c:"ICD-16-01", v:"FRM-ICD-16-01", ar:"سجل تبني الأدلة الإكلينيكية وتكييفها", std:"ICD.16", pg:94, keep:"لجنة الأدلة", ret:"10 سنوات", f:"GAHAR-FRM-ICD-16-01-Clinical-Guidelines-Adoption-Log.docx", x:"شرح-FRM-ICD-16-01.docx"},
 {c:"ICD-17-01", v:"FRM-ICD-17-01", ar:"سجل الطلبات الطبية وإعادة الفحص", std:"ICD.17", pg:95, keep:"الأطباء + التمريض", ret:"10 سنوات", f:"GAHAR-FRM-ICD-17-01-Medical-Orders-Compliance-Log.docx", x:"شرح-FRM-ICD-17-01.docx"},
 {c:"ICD-18-01", v:"FRM-ICD-18-01", ar:"نموذج الأوامر الشفهية والتليفونية", std:"ICD.18", pg:96, keep:"السجل الطبي", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-ICD-18-01-Verbal-Order.docx", x:"شرح-FRM-ICD-18-01.docx"},
 {c:"ICD-19-01", v:"FRM-ICD-19-01", ar:"نموذج إبلاغ النتائج الحرجة", std:"ICD.19", pg:97, keep:"السجل الطبي + سجل النتائج الحرجة", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-ICD-19-01-Critical-Result.docx", x:"شرح-FRM-ICD-19-01.docx"},
 {c:"ICD-20-01", v:"FRM-ICD-20-01", ar:"سجل طلب الدم وتوثيق سببه", std:"ICD.20", pg:98, keep:"بنك الدم + الأطباء", ret:"10 سنوات", f:"GAHAR-FRM-ICD-20-01-Blood-Ordering-Documentation-Log.docx", x:"شرح-FRM-ICD-20-01.docx"},
 {c:"ICD-21-01", v:"FRM-ICD-21-01", ar:"سجل نقل الدم والمراقبة", std:"ICD.21", pg:99, keep:"بنك الدم + التمريض", ret:"10 سنوات", f:"GAHAR-FRM-ICD-21-01-Blood-Transfusion-Monitoring-Log.docx", x:"شرح-FRM-ICD-21-01.docx"},
 {c:"ICD-22-01", v:"FRM-ICD-22-01", ar:"سجل نداءات التدهور السريري والاستجابة", std:"ICD.22", pg:100, keep:"فريق الاستجابة السريعة", ret:"5 سنوات", f:"GAHAR-FRM-ICD-22-01-Clinical-Deterioration-Response-Log.docx", x:"شرح-FRM-ICD-22-01.docx"},
 {c:"IMT-01-01", v:"FRM-IMT-01-01", ar:"سجل القوانين المنطبقة على إدارة المعلومات والفجوات", std:"IMT.01", pg:332, keep:"إدارة المعلومات", ret:"دائم", f:"GAHAR-FRM-IMT-01-01-Information-Management-Laws-Compliance-Log.docx", x:"شرح-FRM-IMT-01-01.docx"},
 {c:"IMT-02-01", v:"FRM-IMT-02-01", ar:"سجل خطة إدارة المعلومات واحتياجات الأقسام", std:"IMT.02", pg:332, keep:"إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-IMT-02-01-Information-Management-Plan-Needs-Log.docx", x:"شرح-FRM-IMT-02-01.docx"},
 {c:"IMT-03-01", v:"FRM-IMT-03-01", ar:"سجل ضبط الوثائق وسحب النسخ وإبلاغ التعديلات", std:"IMT.03", pg:334, keep:"إدارة الجودة", ret:"دائم", f:"GAHAR-FRM-IMT-03-01-Document-Control-Master-Log.docx", x:"شرح-FRM-IMT-03-01.docx"},
 {c:"IMT-04-01", v:"FRM-IMT-04-01", ar:"سجل الاختصارات المعتمدة ورصد المخالفات", std:"IMT.04", pg:335, keep:"إدارة المعلومات + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-IMT-04-01-Approved-Abbreviations-Compliance-Log.docx", x:"شرح-FRM-IMT-04-01.docx"},
 {c:"IMT-05-01", v:"FRM-IMT-05-01", ar:"سجل سرية البيانات وصلاحيات الوصول والاختراقات", std:"IMT.05", pg:336, keep:"إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-IMT-05-01-Confidentiality-Security-Access-Log.docx", x:"شرح-FRM-IMT-05-01.docx"},
 {c:"IMT-06-01", v:"FRM-IMT-06-01", ar:"سجل حفظ السجلات وسلامتها وحوادث الفقد", std:"IMT.06", pg:337, keep:"إدارة المعلومات + المرافق", ret:"10 سنوات", f:"GAHAR-FRM-IMT-06-01-Data-Integrity-Storage-Incident-Log.docx", x:"شرح-FRM-IMT-06-01.docx"},
 {c:"IMT-07-01", v:"FRM-IMT-07-01", ar:"سجل مدة الاحتفاظ والأرشفة والإتلاف", std:"IMT.07", pg:338, keep:"إدارة المعلومات", ret:"دائم", f:"GAHAR-FRM-IMT-07-01-Records-Retention-Archive-Destruction-Log.docx", x:"شرح-FRM-IMT-07-01.docx"},
 {c:"IMT-08-01", v:"FRM-IMT-08-01", ar:"سجل إدارة الملف الطبي والإفراج عنه", std:"IMT.08", pg:339, keep:"إدارة المعلومات", ret:"10 سنوات", f:"GAHAR-FRM-IMT-08-01-Medical-Record-Management-Release-Log.docx", x:"شرح-FRM-IMT-08-01.docx"},
 {c:"IMT-09-01", v:"FRM-IMT-09-01", ar:"سجل مراجعة الملف الطبي بالعينة", std:"IMT.09", pg:340, keep:"لجنة السجلات", ret:"5 سنوات", f:"GAHAR-FRM-IMT-09-01-Medical-Record-Review-Sample-Log.docx", x:"شرح-FRM-IMT-09-01.docx"},
 {c:"IMT-10-01", v:"FRM-IMT-10-01", ar:"سجل تقييم واختبار أنظمة تكنولوجيا المعلومات", std:"IMT.10", pg:341, keep:"إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-IMT-10-01-Health-IT-System-Evaluation-Log.docx", x:"شرح-FRM-IMT-10-01.docx"},
 {c:"IMT-11-01", v:"FRM-IMT-11-01", ar:"سجل التوقف المخطط وغير المخطط للأنظمة", std:"IMT.11", pg:341, keep:"إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-IMT-11-01-System-Downtime-Event-Log.docx", x:"شرح-FRM-IMT-11-01.docx"},
 {c:"IMT-12-01", v:"FRM-IMT-12-01", ar:"سجل النسخ الاحتياطي واختبار الاستعادة", std:"IMT.12", pg:342, keep:"إدارة المعلومات", ret:"5 سنوات", f:"GAHAR-FRM-IMT-12-01-Data-Backup-Restore-Test-Log.docx", x:"شرح-FRM-IMT-12-01.docx"},
 {c:"IPC-01-01", v:"FRM-IPC-01-01", ar:"ملف عضو فريق مكافحة العدوى ومؤهلاته", std:"IPC.01", pg:247, keep:"إدارة مكافحة العدوى", ret:"مدة العمل + 5 سنوات", f:"GAHAR-FRM-IPC-01-01-Infection-Control-Team-Member-File.docx", x:"شرح-FRM-IPC-01-01.docx"},
 {c:"IPC-02-01", v:"FRM-IPC-02-01", ar:"سجل برنامج مكافحة العدوى السنوي وتقييمه", std:"IPC.02", pg:248, keep:"لجنة مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-IPC-02-01-Infection-Control-Program-Review.docx", x:"شرح-FRM-IPC-02-01.docx"},
 {c:"IPC-03-01", v:"FRM-IPC-03-01", ar:"محضر لجنة مكافحة العدوى ومتابعة قراراتها", std:"IPC.03", pg:249, keep:"لجنة مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-IPC-03-01-Infection-Control-Committee-Minutes.docx", x:"شرح-FRM-IPC-03-01.docx"},
 {c:"IPC-04-01", v:"FRM-IPC-04-01", ar:"سجل مراقبة نظافة الأيدي", std:"IPC.04", pg:250, keep:"إدارة مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-04-01-Hand-Hygiene-Monitoring.docx", x:"شرح-FRM-IPC-04-01.docx"},
 {c:"IPC-05-01", v:"FRM-IPC-05-01", ar:"سجل توافر مهمات الوقاية والتدريب عليها", std:"IPC.05", pg:251, keep:"إدارة مكافحة العدوى + المخازن", ret:"3 سنوات", f:"GAHAR-FRM-IPC-05-01-PPE-Availability-Training.docx", x:"شرح-FRM-IPC-05-01.docx"},
 {c:"IPC-06-01", v:"FRM-IPC-06-01", ar:"سجل تحضير المطهرات ومسحات البيئة", std:"IPC.06", pg:253, keep:"الصيدلية + مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-06-01-Disinfectants-Preparation-Log.docx", x:"شرح-FRM-IPC-06-01.docx"},
 {c:"IPC-07-01", v:"FRM-IPC-07-01", ar:"سجل رصد أعراض الدخول وآداب السعال", std:"IPC.07", pg:253, keep:"مكافحة العدوى + الاستقبال", ret:"3 سنوات", f:"GAHAR-FRM-IPC-07-01-Respiratory-Hygiene-Screening.docx", x:"شرح-FRM-IPC-07-01.docx"},
 {c:"IPC-08-01", v:"FRM-IPC-08-01", ar:"سجل القسطرة الوريدية والحقن الآمن", std:"IPC.08", pg:254, keep:"مكافحة العدوى + التمريض", ret:"3 سنوات", f:"GAHAR-FRM-IPC-08-01-IV-Catheter-Safe-Injection-Log.docx", x:"شرح-FRM-IPC-08-01.docx"},
 {c:"IPC-09-01", v:"FRM-IPC-09-01", ar:"سجل تنظيف وتطهير البيئة ومسحاتها", std:"IPC.09", pg:255, keep:"مكافحة العدوى + خدمات البيئة", ret:"3 سنوات", f:"GAHAR-FRM-IPC-09-01-Environmental-Cleaning-Log.docx", x:"شرح-FRM-IPC-09-01.docx"},
 {c:"IPC-10-01", v:"FRM-IPC-10-01", ar:"قائمة تحقق التقنية المعقمة والتقنية النظيفة", std:"IPC.10", pg:257, keep:"مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-10-01-Sterile-Technique-Checklist.docx", x:"شرح-FRM-IPC-10-01.docx"},
 {c:"IPC-11-01", v:"FRM-IPC-11-01", ar:"نموذج متابعة حزمة الرعاية الوقائية", std:"IPC.11", pg:259, keep:"مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-11-01-Care-Bundle-Compliance.docx", x:"شرح-FRM-IPC-11-01.docx"},
 {c:"IPC-12-01", v:"FRM-IPC-12-01", ar:"سجل حالات العزل والاحتياطات القائمة على الانتقال", std:"IPC.12", pg:260, keep:"مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-12-01-Isolation-Precautions-Log.docx", x:"شرح-FRM-IPC-12-01.docx"},
 {c:"IPC-13-01", v:"FRM-IPC-13-01", ar:"سجل المرضى في البيئة الوقائية وفحص الضغط", std:"IPC.13", pg:261, keep:"مكافحة العدوى + الهندسة", ret:"5 سنوات", f:"GAHAR-FRM-IPC-13-01-Protective-Environment-Log.docx", x:"شرح-FRM-IPC-13-01.docx"},
 {c:"IPC-14-01", v:"FRM-IPC-14-01", ar:"سجل دورة التطهير والتعقيم للمعدات", std:"IPC.14", pg:262, keep:"مكافحة العدوى + التعقيم المركزي", ret:"5 سنوات", f:"GAHAR-FRM-IPC-14-01-Equipment-Reprocessing-Log.docx", x:"شرح-FRM-IPC-14-01.docx"},
 {c:"IPC-15-01", v:"FRM-IPC-15-01", ar:"سجل مؤشرات ضبط جودة التعقيم", std:"IPC.15", pg:264, keep:"التعقيم المركزي + مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-IPC-15-01-Sterilization-Quality-Monitors.docx", x:"شرح-FRM-IPC-15-01.docx"},
 {c:"IPC-16-01", v:"FRM-IPC-16-01", ar:"سجل المغسلة وإدارة المنسوجات الطبية", std:"IPC.16", pg:265, keep:"المغسلة + مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-16-01-Laundry-Linen-Log.docx", x:"شرح-FRM-IPC-16-01.docx"},
 {c:"IPC-17-01", v:"FRM-IPC-17-01", ar:"سجل الترصد الشهري للعدوى المرتبطة بالرعاية", std:"IPC.17", pg:266, keep:"مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-IPC-17-01-HAI-Surveillance-Monthly.docx", x:"شرح-FRM-IPC-17-01.docx"},
 {c:"IPC-18-01", v:"FRM-IPC-18-01", ar:"تقرير التحقيق في تفشٍّ وإدارته", std:"IPC.18", pg:267, keep:"مكافحة العدوى + القيادة", ret:"5 سنوات", f:"GAHAR-FRM-IPC-18-01-Outbreak-Investigation-Report.docx", x:"شرح-FRM-IPC-18-01.docx"},
 {c:"IPC-19-01", v:"FRM-IPC-19-01", ar:"سجل الكائنات المقاومة للأدوية المتعددة", std:"IPC.19", pg:268, keep:"مكافحة العدوى + الميكروبيولوجي", ret:"5 سنوات", f:"GAHAR-FRM-IPC-19-01-MDRO-Surveillance-Log.docx", x:"شرح-FRM-IPC-19-01.docx"},
 {c:"IPC-20-01", v:"FRM-IPC-20-01", ar:"سجل سلامة الغذاء ودرجات الحرارة", std:"IPC.20", pg:269, keep:"التغذية + مكافحة العدوى", ret:"3 سنوات", f:"GAHAR-FRM-IPC-20-01-Food-Safety-Temperature-Log.docx", x:"شرح-FRM-IPC-20-01.docx"},
 {c:"IPC-21-01", v:"FRM-IPC-21-01", ar:"سجل رعاية ما بعد الوفاة", std:"IPC.21", pg:270, keep:"التمريض + مكافحة العدوى", ret:"5 سنوات", f:"GAHAR-FRM-IPC-21-01-Post-Mortem-Care-Log.docx", x:"شرح-FRM-IPC-21-01.docx"},
 {c:"MMS-01-01", v:"FRM-MMS-01-01", ar:"سجل الإشراف الصيدلي على مراحل الدواء", std:"MMS.01", pg:196, keep:"الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-MMS-01-01-Pharmacy-Oversight-Log.docx", x:"شرح-FRM-MMS-01-01.docx"},
 {c:"MMS-02-01", v:"FRM-MMS-02-01", ar:"سجل التفويض المسبق للمضادات الميكروبية", std:"MMS.02", pg:197, keep:"لجنة مقاومة الميكروبات", ret:"5 سنوات", f:"GAHAR-FRM-MMS-02-01-Antimicrobial-Preauthorization-Log.docx", x:"شرح-FRM-MMS-02-01.docx"},
 {c:"MMS-03-01", v:"FRM-MMS-03-01", ar:"سجل طلبات إضافة وحذف الأدوية من الدليل", std:"MMS.03", pg:198, keep:"لجنة الأدوية", ret:"5 سنوات", f:"GAHAR-FRM-MMS-03-01-Formulary-Changes-Log.docx", x:"شرح-FRM-MMS-03-01.docx"},
 {c:"MMS-04-01", v:"FRM-MMS-04-01", ar:"سجل حرارة ورطوبة المخزن وفحص الثلاجات", std:"MMS.04", pg:199, keep:"الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-MMS-04-01-Storage-Temperature-Log.docx", x:"شرح-FRM-MMS-04-01.docx"},
 {c:"MMS-05-01", v:"FRM-MMS-05-01", ar:"سجل فحص أدوية الطوارئ واستبدالها", std:"MMS.05", pg:200, keep:"التمريض + الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-MMS-05-01-Emergency-Medication-Check-Log.docx", x:"شرح-FRM-MMS-05-01.docx"},
 {c:"MMS-06-01", v:"FRM-MMS-06-01", ar:"سجل أدوية الخطورة العالية والإلكتروليتات المركزة", std:"MMS.06", pg:201, keep:"التمريض + الصيدلة", ret:"10 سنوات", f:"GAHAR-FRM-MMS-06-01-High-Alert-Medication-Log.docx", x:"شرح-FRM-MMS-06-01.docx"},
 {c:"MMS-07-01", v:"FRM-MMS-07-01", ar:"سجل التحقق من الأدوية المتشابهة في الشكل أو الاسم", std:"MMS.07", pg:202, keep:"الصيدلة + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-MMS-07-01-Look-Alike-Sound-Alike-Verification-Log.docx", x:"شرح-FRM-MMS-07-01.docx"},
 {c:"MMS-08-01", v:"FRM-MMS-08-01", ar:"سجل سحب الأدوية والإتلاف والجرد", std:"MMS.08", pg:203, keep:"الصيدلة", ret:"10 سنوات", f:"GAHAR-FRM-MMS-08-01-Medication-Recall-Log.docx", x:"شرح-FRM-MMS-08-01.docx"},
 {c:"MMS-09-01", v:"FRM-MMS-09-01", ar:"سجل الأدوية ذات المعاملة الخاصة", std:"MMS.09", pg:204, keep:"الصيدلة + التمريض", ret:"10 سنوات", f:"GAHAR-FRM-MMS-09-01-Special-Handling-Medications-Log.docx", x:"شرح-FRM-MMS-09-01.docx"},
 {c:"MMS-10-01", v:"FRM-MMS-10-01", ar:"نموذج مراجعة الأدوية (المطابقة عند الانتقال)", std:"MMS.10", pg:205, keep:"السجل الطبي + نسخة للمريض", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-MMS-10-01-Medication-Reconciliation.docx", x:"شرح-FRM-MMS-10-01.docx"},
 {c:"MMS-11-01", v:"FRM-MMS-11-01", ar:"سجل الطلب والوصف والاستفسارات", std:"MMS.11", pg:206, keep:"الصيدلة + الأطباء", ret:"5 سنوات", f:"GAHAR-FRM-MMS-11-01-Medication-Ordering-Clarification-Log.docx", x:"شرح-FRM-MMS-11-01.docx"},
 {c:"MMS-12-01", v:"FRM-MMS-12-01", ar:"سجل مراجعة الوصف قبل الصرف", std:"MMS.12", pg:207, keep:"الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-MMS-12-01-Prescription-Review-Log.docx", x:"شرح-FRM-MMS-12-01.docx"},
 {c:"MMS-13-01", v:"FRM-MMS-13-01", ar:"سجل التحضير الآمن للأدوية", std:"MMS.13", pg:209, keep:"الصيدلة + التمريض", ret:"5 سنوات", f:"GAHAR-FRM-MMS-13-01-Medication-Preparation-Log.docx", x:"شرح-FRM-MMS-13-01.docx"},
 {c:"MMS-14-01", v:"FRM-MMS-14-01", ar:"سجل تسليم الأدوية للأقسام", std:"MMS.14", pg:210, keep:"الصيدلة", ret:"5 سنوات", f:"GAHAR-FRM-MMS-14-01-Dispensing-Handover-Log.docx", x:"شرح-FRM-MMS-14-01.docx"},
 {c:"MMS-15-01", v:"FRM-MMS-15-01", ar:"سجل إعطاء الدواء", std:"MMS.15", pg:211, keep:"التمريض", ret:"10 سنوات", f:"GAHAR-FRM-MMS-15-01-Medication-Administration-Log.docx", x:"شرح-FRM-MMS-15-01.docx"},
 {c:"MMS-16-01", v:"FRM-MMS-16-01", ar:"سجل مراقبة الجرعة الأولى وتأثير الدواء", std:"MMS.16", pg:212, keep:"التمريض + الأطباء", ret:"10 سنوات", f:"GAHAR-FRM-MMS-16-01-First-Dose-Monitoring-Log.docx", x:"شرح-FRM-MMS-16-01.docx"},
 {c:"MMS-17-01", v:"FRM-MMS-17-01", ar:"سجل أخطاء الدواء والأحداث الوشيكة", std:"MMS.17", pg:213, keep:"الجودة + الصيدلة", ret:"10 سنوات", f:"GAHAR-FRM-MMS-17-01-Medication-Error-Reporting-Log.docx", x:"شرح-FRM-MMS-17-01.docx"},
 {c:"OGM-01-01", v:"FRM-OGM-01-01", ar:"سجل هيكل مجلس الإدارة واجتماعاته وقراراته", std:"OGM.01", pg:276, keep:"أمانة المجلس", ret:"دائم", f:"GAHAR-FRM-OGM-01-01-Governing-Body-Structure-Meetings-Log.docx", x:"شرح-FRM-OGM-01-01.docx"},
 {c:"OGM-02-01", v:"FRM-OGM-02-01", ar:"سجل مراجعة رسالة المستشفى وإعلانها", std:"OGM.02", pg:277, keep:"إدارة المستشفى + الجودة", ret:"دائم", f:"GAHAR-FRM-OGM-02-01-Mission-Statement-Review-Log.docx", x:"شرح-FRM-OGM-02-01.docx"},
 {c:"OGM-03-01", v:"FRM-OGM-03-01", ar:"سجل مراسلات مجلس الإدارة وتقرير الأداء", std:"OGM.03", pg:278, keep:"أمانة المجلس", ret:"5 سنوات", f:"GAHAR-FRM-OGM-03-01-Governing-Body-Communication-Log.docx", x:"شرح-FRM-OGM-03-01.docx"},
 {c:"OGM-04-01", v:"FRM-OGM-04-01", ar:"سجل صلاحيات مدير المستشفى وتفويضها", std:"OGM.04", pg:278, keep:"إدارة المستشفى", ret:"دائم", f:"GAHAR-FRM-OGM-04-01-Hospital-Director-Delegation-Log.docx", x:"شرح-FRM-OGM-04-01.docx"},
 {c:"OGM-05-01", v:"FRM-OGM-05-01", ar:"سجل لجان المستشفى ومحاضرها ومتابعة قراراتها", std:"OGM.05", pg:280, keep:"إدارة الجودة / أمانة اللجان", ret:"5 سنوات", f:"GAHAR-FRM-OGM-05-01-Committees-Minutes-Decisions-Log.docx", x:"شرح-FRM-OGM-05-01.docx"},
 {c:"OGM-06-01", v:"FRM-OGM-06-01", ar:"سجل الخطة الاستراتيجية وأهدافها ومؤشراتها", std:"OGM.06", pg:281, keep:"إدارة المستشفى", ret:"دائم", f:"GAHAR-FRM-OGM-06-01-Strategic-Plan-Objectives-Log.docx", x:"شرح-FRM-OGM-06-01.docx"},
 {c:"OGM-07-01", v:"FRM-OGM-07-01", ar:"سجل الخطط التشغيلية السنوية وتنفيذها", std:"OGM.07", pg:282, keep:"إدارة المستشفى + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-OGM-07-01-Operational-Plan-Execution-Log.docx", x:"شرح-FRM-OGM-07-01.docx"},
 {c:"OGM-08-01", v:"FRM-OGM-08-01", ar:"سجل نطاق مسؤوليات قيادات المستشفى وتقييمها", std:"OGM.08", pg:283, keep:"إدارة المستشفى", ret:"دائم", f:"GAHAR-FRM-OGM-08-01-Hospital-Leaders-Scope-Appraisal-Log.docx", x:"شرح-FRM-OGM-08-01.docx"},
 {c:"OGM-09-01", v:"FRM-OGM-09-01", ar:"سجل مشرف القسم والكفاءات والتوجيه", std:"OGM.09", pg:284, keep:"رؤساء الأقسام + الموارد البشرية", ret:"5 سنوات", f:"GAHAR-FRM-OGM-09-01-Departmental-Supervision-Competency-Log.docx", x:"شرح-FRM-OGM-09-01.docx"},
 {c:"OGM-10-01", v:"FRM-OGM-10-01", ar:"سجل الموردين المعتمدين واستلام الأصناف ورفضها", std:"OGM.10", pg:285, keep:"المشتريات والمخازن", ret:"5 سنوات", f:"GAHAR-FRM-OGM-10-01-Supply-Chain-Approved-Vendors-Log.docx", x:"شرح-FRM-OGM-10-01.docx"},
 {c:"OGM-11-01", v:"FRM-OGM-11-01", ar:"سجل بطاقات الأصناف والحد الأدنى والنقص", std:"OGM.11", pg:286, keep:"المخازن", ret:"5 سنوات", f:"GAHAR-FRM-OGM-11-01-Stock-Cards-Min-Max-Shortage-Log.docx", x:"شرح-FRM-OGM-11-01.docx"},
 {c:"OGM-12-01", v:"FRM-OGM-12-01", ar:"سجل قائمة الأسعار وإبلاغ التكلفة وشكاوى الفوترة", std:"OGM.12", pg:287, keep:"الشؤون المالية", ret:"5 سنوات", f:"GAHAR-FRM-OGM-12-01-Billing-Price-List-Complaints-Log.docx", x:"شرح-FRM-OGM-12-01.docx"},
 {c:"OGM-13-01", v:"FRM-OGM-13-01", ar:"سجل الخدمات المتعاقد عليها ومؤشراتها", std:"OGM.13", pg:288, keep:"إدارة المستشفى + رؤساء الأقسام", ret:"مدة العقد + 5 سنوات", f:"GAHAR-FRM-OGM-13-01-Contract-KPI-Monitoring-Log.docx", x:"شرح-FRM-OGM-13-01.docx"},
 {c:"OGM-14-01", v:"FRM-OGM-14-01", ar:"سجل جولات السلامة والرد على المبلغين والدروس المستفادة", std:"OGM.14", pg:289, keep:"إدارة الجودة", ret:"5 سنوات", f:"GAHAR-FRM-OGM-14-01-Safety-Culture-Rounds-Reporting-Log.docx", x:"شرح-FRM-OGM-14-01.docx"},
 {c:"OGM-15-01", v:"FRM-OGM-15-01", ar:"سجل الحالات الأخلاقية وقراراتها وزمن إنجازها", std:"OGM.15", pg:290, keep:"لجنة الأخلاقيات", ret:"10 سنوات", f:"GAHAR-FRM-OGM-15-01-Ethical-Cases-Resolution-Log.docx", x:"شرح-FRM-OGM-15-01.docx"},
 {c:"OGM-16-01", v:"FRM-OGM-16-01", ar:"سجل أماكن راحة العاملين ونظافتها وجولاتها", std:"OGM.16", pg:291, keep:"الإدارة + خدمات المساندة", ret:"3 سنوات", f:"GAHAR-FRM-OGM-16-01-Staff-Rest-Areas-Cleaning-Log.docx", x:"شرح-FRM-OGM-16-01.docx"},
 {c:"OGM-17-01", v:"FRM-OGM-17-01", ar:"سجل صحة العاملين والإصابات والتعرض", std:"OGM.17", pg:292, keep:"الصحة المهنية + مكافحة العدوى", ret:"30 سنة", f:"GAHAR-FRM-OGM-17-01-Staff-Health-Injury-Exposure-Log.docx", x:"شرح-FRM-OGM-17-01.docx"},
 {c:"PCC-01-01", v:"FRM-PCC-01-01", ar:"سجل المعوقات الثقافية وإجراءات إزالتها", std:"PCC.01", pg:37, keep:"لجنة الثقافة المحيطة بالمريض / إدارة الجودة", ret:"3 سنوات من تاريخ الاجتماع، أو دورة اعتماد كاملة أيهما أطول، حسب سياسة المستشفى", f:"GAHAR-FRM-PCC-01-01-Patient-Centered-Obstacles-Log.docx", x:"شرح-FRM-PCC-01-01.docx"},
 {c:"PCC-02-01", v:"FRM-PCC-02-01", ar:"إقرار استلام وشرح حقوق ومسؤوليات المريض", std:"PCC.02", pg:38, keep:"السجل الطبي للمريض", ret:"مدة حفظ الملف الطبي وفق سياسة المستشفى (لا تقل عن 3 سنوات)", f:"GAHAR-FRM-PCC-02-01-Rights-Acknowledgement.docx", x:"شرح-FRM-PCC-02-01.docx"},
 {c:"PCC-03-01", v:"FRM-PCC-03-01", ar:"سجل حالات الإخلال بمسؤوليات المرضى وإبلاغ التكلفة", std:"PCC.03", pg:39, keep:"خدمة المرضى", ret:"5 سنوات", f:"GAHAR-FRM-PCC-03-01-Patient-Responsibilities-Log.docx", x:"شرح-FRM-PCC-03-01.docx"},
 {c:"PCC-04-01", v:"FRM-PCC-04-01", ar:"نموذج موافقة المريض على الدخول", std:"PCC.04", pg:40, keep:"السجل الطبي", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-PCC-04-01-Admission-Consent.docx", x:"شرح-FRM-PCC-04-01.docx"},
 {c:"PCC-05-01", v:"FRM-PCC-05-01", ar:"سجل استفسارات المرضى والتواصل مع الفريق", std:"PCC.05", pg:40, keep:"خدمة المرضى", ret:"5 سنوات", f:"GAHAR-FRM-PCC-05-01-Patient-Communication-Log.docx", x:"شرح-FRM-PCC-05-01.docx"},
 {c:"PCC-06-01", v:"FRM-PCC-06-01", ar:"سجل مواد التثقيف الصحي وتوزيعها", std:"PCC.06", pg:41, keep:"التثقيف الصحي", ret:"5 سنوات", f:"GAHAR-FRM-PCC-06-01-Health-Education-Materials-Log.docx", x:"شرح-FRM-PCC-06-01.docx"},
 {c:"PCC-07-01", v:"FRM-PCC-07-01", ar:"سجل جلسات تثقيف المرضى والأسرة", std:"PCC.07", pg:42, keep:"التثقيف الصحي", ret:"5 سنوات", f:"GAHAR-FRM-PCC-07-01-Patient-Education-Sessions-Log.docx", x:"شرح-FRM-PCC-07-01.docx"},
 {c:"PCC-08-01", v:"FRM-PCC-08-01", ar:"نموذج الموافقة المستنيرة على إجراء", std:"PCC.08", pg:43, keep:"السجل الطبي + ملف الإجراء", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-PCC-08-01-Informed-Consent.docx", x:"شرح-FRM-PCC-08-01.docx"},
 {c:"PCC-09-01", v:"FRM-PCC-09-01", ar:"سجل صلاحية الموافقة المستنيرة وإبطالها", std:"PCC.09", pg:44, keep:"إدارة الجودة", ret:"10 سنوات", f:"GAHAR-FRM-PCC-09-01-Consent-Validity-Log.docx", x:"شرح-FRM-PCC-09-01.docx"},
 {c:"PCC-10-01", v:"FRM-PCC-10-01", ar:"نموذج الرفض الواعي للعلاج أو الإجراء", std:"PCC.10", pg:45, keep:"السجل الطبي", ret:"مدة حفظ الملف الطبي", f:"GAHAR-FRM-PCC-10-01-Informed-Refusal.docx", x:"شرح-FRM-PCC-10-01.docx"},
 {c:"PCC-11-01", v:"FRM-PCC-11-01", ar:"سجل الجولات الأسبوعية على راحة الإقامة وقياس الضوضاء", std:"PCC.11", pg:46, keep:"إدارة الجودة + إدارة الصيانة والخدمات المساندة", ret:"3 سنوات من تاريخ الجولة، حسب سياسة المستشفى", f:"GAHAR-FRM-PCC-11-01-Comfort-Rounds-Noise-Log.docx", x:"شرح-FRM-PCC-11-01.docx"},
 {c:"PCC-12-01", v:"FRM-PCC-12-01", ar:"سجل الاحتياجات النفسية والدينية والغذائية", std:"PCC.12", pg:47, keep:"خدمة المرضى", ret:"5 سنوات", f:"GAHAR-FRM-PCC-12-01-Emotional-Spiritual-Support-Log.docx", x:"شرح-FRM-PCC-12-01.docx"},
 {c:"PCC-13-01", v:"FRM-PCC-13-01", ar:"سجل الوصول إلى السجل الطبي", std:"PCC.13", pg:47, keep:"إدارة المعلومات الطبية", ret:"3 سنوات على الأقل", f:"GAHAR-FRM-PCC-13-01-Medical-Record-Access-Log.docx", x:"شرح-FRM-PCC-13-01.docx"},
 {c:"PCC-14-01", v:"FRM-PCC-14-01", ar:"سجل ممتلكات المريض المسلَّمة للمستشفى", std:"PCC.14", pg:48, keep:"قسم التمريض + نسخة في السجل الطبي", ret:"3 سنوات من تاريخ الخروج", f:"GAHAR-FRM-PCC-14-01-Patient-Belongings-Record.docx", x:"شرح-FRM-PCC-14-01.docx"},
 {c:"PCC-15-01", v:"FRM-PCC-15-01", ar:"سجل وقياس رضا المرضى والأسرة (داخلي / عيادات / طوارئ)", std:"PCC.15", pg:50, keep:"إدارة الجودة + مكتب خدمة المرضى", ret:"3 سنوات من تاريخ تحليل نتائج الدورة، حسب سياسة المستشفى", f:"GAHAR-FRM-PCC-15-01-Patient-Feedback-Survey.docx", x:"شرح-FRM-PCC-15-01.docx"},
 {c:"PCC-16-01", v:"FRM-PCC-16-01", ar:"نموذج تقديم شكوى أو مقترح", std:"PCC.16", pg:51, keep:"مكتب خدمة المرضى / إدارة الجودة", ret:"3 سنوات من تاريخ إغلاق الشكوى", f:"GAHAR-FRM-PCC-16-01-Complaint-Form.docx", x:"شرح-FRM-PCC-16-01.docx"},
 {c:"QPI-01-01", v:"FRM-QPI-01-01", ar:"سجل متابعة قرارات لجنة تحسين الأداء وسلامة المريض", std:"QPI.01", pg:349, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-01-01-Quality-Committee-Decisions-Log.docx", x:"شرح-FRM-QPI-01-01.docx"},
 {c:"QPI-02-01", v:"FRM-QPI-02-01", ar:"سجل خطة تحسين الجودة وسلامة المريض", std:"QPI.02", pg:350, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-02-01-Quality-Improvement-Plan-Log.docx", x:"شرح-FRM-QPI-02-01.docx"},
 {c:"QPI-03-01", v:"FRM-QPI-03-01", ar:"سجل فريق الجودة وجرد أجهزته", std:"QPI.03", pg:351, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-03-01-Quality-Team-Inventory-Log.docx", x:"شرح-FRM-QPI-03-01.docx"},
 {c:"QPI-04-01", v:"FRM-QPI-04-01", ar:"سجل مشاركة العاملين في أنشطة الجودة", std:"QPI.04", pg:352, keep:"الجودة + التعليم", ret:"5 سنوات", f:"GAHAR-FRM-QPI-04-01-Staff-Quality-Participation-Log.docx", x:"شرح-FRM-QPI-04-01.docx"},
 {c:"QPI-05-01", v:"FRM-QPI-05-01", ar:"سجل اختيار المقاييس وتوزيع نتائجها", std:"QPI.05", pg:353, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-05-01-Performance-Measures-Distribution-Log.docx", x:"شرح-FRM-QPI-05-01.docx"},
 {c:"QPI-06-01", v:"FRM-QPI-06-01", ar:"سجل مقاييس الأداء السريرية", std:"QPI.06", pg:354, keep:"الجودة + الأقسام", ret:"5 سنوات", f:"GAHAR-FRM-QPI-06-01-Clinical-Measures-Log.docx", x:"شرح-FRM-QPI-06-01.docx"},
 {c:"QPI-07-01", v:"FRM-QPI-07-01", ar:"سجل مقاييس الأداء الإدارية", std:"QPI.07", pg:355, keep:"الجودة + الإدارة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-07-01-Managerial-Measures-Log.docx", x:"شرح-FRM-QPI-07-01.docx"},
 {c:"QPI-08-01", v:"FRM-QPI-08-01", ar:"سجل تجميع وتحليل والتحقق من البيانات", std:"QPI.08", pg:356, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-08-01-Data-Validation-Log.docx", x:"شرح-FRM-QPI-08-01.docx"},
 {c:"QPI-09-01", v:"FRM-QPI-09-01", ar:"سجل المخاطر وتقييمها وإجراءات تخفيفها", std:"QPI.09", pg:357, keep:"إدارة المخاطر", ret:"5 سنوات", f:"GAHAR-FRM-QPI-09-01-Risk-Register.docx", x:"شرح-FRM-QPI-09-01.docx"},
 {c:"QPI-10-01", v:"FRM-QPI-10-01", ar:"سجل الإبلاغ عن حوادث ووقائع سلامة المرضى", std:"QPI.10", pg:358, keep:"إدارة الجودة وسلامة المرضى (السجل المركزي) + نسخة في الملف الطبي لو الحادث يخص مريضًا", ret:"5 سنوات من تاريخ إغلاق الحادث، أو مدة حفظ الملف الطبي أيهما أطول، حسب سياسة المستشفى", f:"GAHAR-FRM-QPI-10-01-Incident-Reporting-Record.docx", x:"شرح-FRM-QPI-10-01.docx"},
 {c:"QPI-11-01", v:"FRM-QPI-11-01", ar:"سجل الأحداث الجسيمة وتحليلها", std:"QPI.11", pg:359, keep:"الجودة + سلامة المرضى", ret:"10 سنوات", f:"GAHAR-FRM-QPI-11-01-Sentinel-Events-Log.docx", x:"شرح-FRM-QPI-11-01.docx"},
 {c:"QPI-12-01", v:"FRM-QPI-12-01", ar:"سجل استدامة التحسين", std:"QPI.12", pg:361, keep:"الجودة", ret:"5 سنوات", f:"GAHAR-FRM-QPI-12-01-Sustained-Improvement-Log.docx", x:"شرح-FRM-QPI-12-01.docx"},
 {c:"SAS-01-01", v:"FRM-SAS-01-01", ar:"سجل الامتيازات الجراحية والمضاعفات وقائمة التحقق", std:"SAS.01", pg:169, keep:"إدارة الجراحة + الجودة", ret:"دائم للامتيازات · 10 سنوات للمضاعفات", f:"GAHAR-FRM-SAS-01-01-Surgical-Privileges-Complications-Log.docx", x:"شرح-FRM-SAS-01-01.docx"},
 {c:"SAS-02-01", v:"FRM-SAS-02-01", ar:"سجل حجز العمليات والإلغاء والنداء", std:"SAS.02", pg:169, keep:"غرفة العمليات", ret:"5 سنوات", f:"GAHAR-FRM-SAS-02-01-Surgical-Booking-Cancellation-Log.docx", x:"شرح-FRM-SAS-02-01.docx"},
 {c:"SAS-03-01", v:"FRM-SAS-03-01", ar:"قائمة التحقق قبل نقل المريض للجراحة", std:"SAS.03", pg:170, keep:"قسم الجراحة + التخدير", ret:"10 سنوات", f:"GAHAR-FRM-SAS-03-01-Preoperative-Assessment-Checklist.docx", x:"شرح-FRM-SAS-03-01.docx"},
 {c:"SAS-04-01", v:"FRM-SAS-04-01", ar:"سجل التقييم المختصر وأزمنة الطوارئ الجراحية", std:"SAS.04", pg:171, keep:"قسم الطوارئ + الجراحة", ret:"5 سنوات", f:"GAHAR-FRM-SAS-04-01-Emergency-Brief-Assessment-Time-Log.docx", x:"شرح-FRM-SAS-04-01.docx"},
 {c:"SAS-05-01", v:"FRM-SAS-05-01", ar:"سجل تعليم موضع الجراحة والتحقق منه", std:"SAS.05", pg:172, keep:"غرفة العمليات + الجراح", ret:"5 سنوات", f:"GAHAR-FRM-SAS-05-01-Surgical-Site-Marking-Log.docx", x:"شرح-FRM-SAS-05-01.docx"},
 {c:"SAS-06-01", v:"FRM-SAS-06-01", ar:"قائمة التحقق قبل استدعاء المريض وفحص الأجهزة", std:"SAS.06", pg:173, keep:"غرفة العمليات + الهندسة الطبية", ret:"5 سنوات", f:"GAHAR-FRM-SAS-06-01-Pre-Operative-Checklist-Equipment-Log.docx", x:"شرح-FRM-SAS-06-01.docx"},
 {c:"SAS-07-01", v:"FRM-SAS-07-01", ar:"سجل التوقف قبل البدء وتسجيل الخروج والعد", std:"SAS.07", pg:174, keep:"غرفة العمليات", ret:"10 سنوات", f:"GAHAR-FRM-SAS-07-01-Time-Out-Sign-Out-Count-Log.docx", x:"شرح-FRM-SAS-07-01.docx"},
 {c:"SAS-08-01", v:"FRM-SAS-08-01", ar:"تقرير العملية وسجل العينات والمزروعات", std:"SAS.08", pg:175, keep:"الملف الطبي + غرفة العمليات", ret:"10 سنوات", f:"GAHAR-FRM-SAS-08-01-Operative-Report-Log.docx", x:"شرح-FRM-SAS-08-01.docx"},
 {c:"SAS-09-01", v:"FRM-SAS-09-01", ar:"سجل عد الإسفنج والإبر والأدوات", std:"SAS.09", pg:176, keep:"غرفة العمليات", ret:"10 سنوات", f:"GAHAR-FRM-SAS-09-01-Surgical-Counts-Log.docx", x:"شرح-FRM-SAS-09-01.docx"},
 {c:"SAS-10-01", v:"FRM-SAS-10-01", ar:"سجل الأنسجة المستأصلة وتبليغ النتائج الحرجة", std:"SAS.10", pg:177, keep:"غرفة العمليات + الباثولوجي", ret:"10 سنوات", f:"GAHAR-FRM-SAS-10-01-Pathology-Specimen-Critical-Result-Log.docx", x:"شرح-FRM-SAS-10-01.docx"},
 {c:"SAS-11-01", v:"FRM-SAS-11-01", ar:"سجل الأجهزة القابلة للزرع والاستدعاء", std:"SAS.11", pg:177, keep:"غرفة العمليات + المخازن", ret:"دائم", f:"GAHAR-FRM-SAS-11-01-Implantable-Devices-Registry-Log.docx", x:"شرح-FRM-SAS-11-01.docx"},
 {c:"SAS-12-01", v:"FRM-SAS-12-01", ar:"خطة ما بعد العملية وسجل التسليم والمراقبة", std:"SAS.12", pg:178, keep:"قسم الجراحة / العناية", ret:"10 سنوات", f:"GAHAR-FRM-SAS-12-01-Postoperative-Care-Plan-Handover-Log.docx", x:"شرح-FRM-SAS-12-01.docx"},
 {c:"SAS-13-01", v:"FRM-SAS-13-01", ar:"قائمة الحد الأدنى لخدمات التخدير وفحص الأجهزة والغازات", std:"SAS.13", pg:179, keep:"خدمة التخدير + الهندسة الطبية", ret:"5 سنوات", f:"GAHAR-FRM-SAS-13-01-Anesthesia-Minimum-Requirements-Check-Log.docx", x:"شرح-FRM-SAS-13-01.docx"},
 {c:"SAS-14-01", v:"FRM-SAS-14-01", ar:"سجل توحيد رعاية التخدير والاستدعاء والحالات المؤجلة", std:"SAS.14", pg:180, keep:"خدمة التخدير", ret:"5 سنوات", f:"GAHAR-FRM-SAS-14-01-Uniform-Anesthesia-Care-Call-Log.docx", x:"شرح-FRM-SAS-14-01.docx"},
 {c:"SAS-15-01", v:"FRM-SAS-15-01", ar:"سجل تدريب بروتوكولات التخدير وفحص عربة الطوارئ", std:"SAS.15", pg:181, keep:"خدمة التخدير", ret:"5 سنوات", f:"GAHAR-FRM-SAS-15-01-Anesthesia-Protocols-Training-Crash-Cart-Log.docx", x:"شرح-FRM-SAS-15-01.docx"},
 {c:"SAS-16-01", v:"FRM-SAS-16-01", ar:"تقييم ما قبل التخدير وخطة التخدير", std:"SAS.16", pg:181, keep:"خدمة التخدير", ret:"10 سنوات", f:"GAHAR-FRM-SAS-16-01-Anesthesia-Plan-Assessment-Log.docx", x:"شرح-FRM-SAS-16-01.docx"},
 {c:"SAS-17-01", v:"FRM-SAS-17-01", ar:"سجل القياسات الفسيولوجية والتدخلات أثناء التخدير", std:"SAS.17", pg:183, keep:"خدمة التخدير", ret:"10 سنوات", f:"GAHAR-FRM-SAS-17-01-Anesthesia-Physiological-Monitoring-Log.docx", x:"شرح-FRM-SAS-17-01.docx"},
 {c:"SAS-18-01", v:"FRM-SAS-18-01", ar:"سجل الرعاية أثناء التخدير وتسليم المريض", std:"SAS.18", pg:183, keep:"خدمة التخدير + وحدة ما بعد التخدير", ret:"10 سنوات", f:"GAHAR-FRM-SAS-18-01-Care-During-Anesthesia-Record-Log.docx", x:"شرح-FRM-SAS-18-01.docx"},
 {c:"SAS-19-01", v:"FRM-SAS-19-01", ar:"قائمة تجهيز وحدة ما بعد التخدير وفحصها", std:"SAS.19", pg:184, keep:"وحدة ما بعد التخدير", ret:"5 سنوات", f:"GAHAR-FRM-SAS-19-01-Post-Anesthesia-Unit-Preparation-Log.docx", x:"شرح-FRM-SAS-19-01.docx"},
 {c:"SAS-20-01", v:"FRM-SAS-20-01", ar:"سجل مراقبة ما بعد التخدير وقرار الخروج", std:"SAS.20", pg:185, keep:"وحدة ما بعد التخدير", ret:"10 سنوات", f:"GAHAR-FRM-SAS-20-01-Post-Anesthesia-Monitoring-Discharge-Log.docx", x:"شرح-FRM-SAS-20-01.docx"},
 {c:"SAS-21-01", v:"FRM-SAS-21-01", ar:"قائمة أماكن التهدئة المعتمدة وسجل التدريب والكفاءة", std:"SAS.21", pg:186, keep:"خدمة التخدير + الجودة", ret:"5 سنوات", f:"GAHAR-FRM-SAS-21-01-Sedation-Approved-Sites-Training-Log.docx", x:"شرح-FRM-SAS-21-01.docx"},
 {c:"SAS-22-01", v:"FRM-SAS-22-01", ar:"تقييم ما قبل التهدئة وخطة التهدئة", std:"SAS.22", pg:187, keep:"خدمة التخدير / الطوارئ", ret:"10 سنوات", f:"GAHAR-FRM-SAS-22-01-Pre-Sedation-Assessment-Plan-Log.docx", x:"شرح-FRM-SAS-22-01.docx"},
 {c:"SAS-23-01", v:"FRM-SAS-23-01", ar:"سجل المراقبة أثناء التهدئة الإجرائية", std:"SAS.23", pg:188, keep:"الطوارئ / الأقسام المعتمدة", ret:"10 سنوات", f:"GAHAR-FRM-SAS-23-01-Monitoring-During-Sedation-Log.docx", x:"شرح-FRM-SAS-23-01.docx"},
 {c:"SAS-24-01", v:"FRM-SAS-24-01", ar:"سجل رعاية ما بعد التهدئة والتجهيز", std:"SAS.24", pg:189, keep:"الطوارئ / الأقسام المعتمدة", ret:"5 سنوات", f:"GAHAR-FRM-SAS-24-01-Post-Sedation-Care-Log.docx", x:"شرح-FRM-SAS-24-01.docx"},
 {c:"WFM-01-01", v:"FRM-WFM-01-01", ar:"سجل قوانين العمل والتدريب عليها والمخالفات", std:"WFM.01", pg:310, keep:"الموارد البشرية", ret:"دائم", f:"GAHAR-FRM-WFM-01-01-Workforce-Laws-Compliance-Log.docx", x:"شرح-FRM-WFM-01-01.docx"},
 {c:"WFM-02-01", v:"FRM-WFM-02-01", ar:"سجل الأعداد الفعلية مقابل المطلوبة", std:"WFM.02", pg:310, keep:"الموارد البشرية + رؤساء الأقسام", ret:"5 سنوات", f:"GAHAR-FRM-WFM-02-01-Staffing-Plan-Actual-Vs-Required-Log.docx", x:"شرح-FRM-WFM-02-01.docx"},
 {c:"WFM-03-01", v:"FRM-WFM-03-01", ar:"سجل إعلانات الوظائف واختيار المتقدمين", std:"WFM.03", pg:311, keep:"الموارد البشرية", ret:"5 سنوات", f:"GAHAR-FRM-WFM-03-01-Recruitment-Advertisements-Selection-Log.docx", x:"شرح-FRM-WFM-03-01.docx"},
 {c:"WFM-04-01", v:"FRM-WFM-04-01", ar:"سجل الوصف الوظيفي ومراجعته", std:"WFM.04", pg:312, keep:"الموارد البشرية", ret:"دائم", f:"GAHAR-FRM-WFM-04-01-Job-Descriptions-Review-Log.docx", x:"شرح-FRM-WFM-04-01.docx"},
 {c:"WFM-05-01", v:"FRM-WFM-05-01", ar:"سجل تجميع المؤهلات والتحقق منها", std:"WFM.05", pg:313, keep:"الموارد البشرية / الشؤون الطبية", ret:"دائم", f:"GAHAR-FRM-WFM-05-01-Credentialing-Verification-Log.docx", x:"شرح-FRM-WFM-05-01.docx"},
 {c:"WFM-06-01", v:"FRM-WFM-06-01", ar:"سجل اكتمال ملف العامل والصلاحيات والإتلاف", std:"WFM.06", pg:314, keep:"الموارد البشرية", ret:"مدة العمل + 5 سنوات", f:"GAHAR-FRM-WFM-06-01-Staff-File-Completeness-Access-Log.docx", x:"شرح-FRM-WFM-06-01.docx"},
 {c:"WFM-07-01", v:"FRM-WFM-07-01", ar:"سجل حضور برنامج التهيئة", std:"WFM.07", pg:315, keep:"الموارد البشرية + رؤساء الأقسام", ret:"5 سنوات", f:"GAHAR-FRM-WFM-07-01-Orientation-Attendance-Log.docx", x:"شرح-FRM-WFM-07-01.docx"},
 {c:"WFM-08-01", v:"FRM-WFM-08-01", ar:"سجل التعليم المستمر وتدريب الإنعاش", std:"WFM.08", pg:317, keep:"إدارة التدريب", ret:"5 سنوات", f:"GAHAR-FRM-WFM-08-01-Continuous-Education-Attendance-Log.docx", x:"شرح-FRM-WFM-08-01.docx"},
 {c:"WFM-09-01", v:"FRM-WFM-09-01", ar:"سجل تقييم الأداء والتظلمات", std:"WFM.09", pg:318, keep:"الموارد البشرية + رؤساء الأقسام", ret:"5 سنوات", f:"GAHAR-FRM-WFM-09-01-Staff-Performance-Evaluation-Grievance-Log.docx", x:"شرح-FRM-WFM-09-01.docx"},
 {c:"WFM-10-01", v:"FRM-WFM-10-01", ar:"سجل هيكل الطاقم الطبي والفئات والمؤهلات", std:"WFM.10", pg:319, keep:"الشؤون الطبية", ret:"دائم", f:"GAHAR-FRM-WFM-10-01-Medical-Staff-Structure-Review-Log.docx", x:"شرح-FRM-WFM-10-01.docx"},
 {c:"WFM-11-01", v:"FRM-WFM-11-01", ar:"سجل تعيين الطاقم الطبي والتحقق من المؤهلات", std:"WFM.11", pg:320, keep:"الشؤون الطبية + الموارد البشرية", ret:"دائم", f:"GAHAR-FRM-WFM-11-01-Medical-Staff-Appointment-Log.docx", x:"شرح-FRM-WFM-11-01.docx"},
 {c:"WFM-12-01", v:"FRM-WFM-12-01", ar:"سجل الامتيازات الإكلينيكية والتحقق قبل العمليات", std:"WFM.12", pg:321, keep:"الشؤون الطبية + غرفة العمليات", ret:"دائم", f:"GAHAR-FRM-WFM-12-01-Clinical-Privileges-Verification-Log.docx", x:"شرح-FRM-WFM-12-01.docx"},
 {c:"WFM-13-01", v:"FRM-WFM-13-01", ar:"سجل تقييم أداء الطاقم الطبي", std:"WFM.13", pg:322, keep:"الشؤون الطبية + الجودة", ret:"10 سنوات", f:"GAHAR-FRM-WFM-13-01-Medical-Staff-Performance-Evaluation-Log.docx", x:"شرح-FRM-WFM-13-01.docx"},
 {c:"WFM-14-01", v:"FRM-WFM-14-01", ar:"سجل مراجعة الأقران والحالات المحالة", std:"WFM.14", pg:324, keep:"الشؤون الطبية", ret:"10 سنوات", f:"GAHAR-FRM-WFM-14-01-Peer-Review-Cases-Actions-Log.docx", x:"شرح-FRM-WFM-14-01.docx"},
 {c:"WFM-15-01", v:"FRM-WFM-15-01", ar:"سجل تراخيص التمريض والإشراف على المتدربين", std:"WFM.15", pg:325, keep:"إدارة التمريض", ret:"5 سنوات", f:"GAHAR-FRM-WFM-15-01-Nursing-Licensure-Supervision-Log.docx", x:"شرح-FRM-WFM-15-01.docx"},
 {c:"WFM-16-01", v:"FRM-WFM-16-01", ar:"سجل الممارسين الصحيين الآخرين ونطاق خدماتهم", std:"WFM.16", pg:326, keep:"الموارد البشرية / الشؤون الطبية", ret:"5 سنوات", f:"GAHAR-FRM-WFM-16-01-Other-Practitioners-Scope-License-Log.docx", x:"شرح-FRM-WFM-16-01.docx"},
 {c:"WFM-17-01", v:"FRM-WFM-17-01", ar:"سجل ساعات العمل الآمنة والاحتراق الوظيفي", std:"WFM.17", pg:327, keep:"الموارد البشرية + رؤساء الأقسام", ret:"5 سنوات", f:"GAHAR-FRM-WFM-17-01-Working-Hours-Burnout-Log.docx", x:"شرح-FRM-WFM-17-01.docx"},
 {c:"OVR-01-01", v:"FRM-OVR-01-01", ar:"نموذج تقرير الإبلاغ عن حدث", std:"", pg:1, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-01-01-Occurrence-Variance-Report.docx", x:"شرح-FRM-OVR-01-01.docx", ovr:1},
 {c:"OVR-02-01", v:"FRM-OVR-02-01", ar:"نموذج الفئات الرئيسية والفرعية", std:"", pg:3, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-02-01-Categories-Main-Sub.docx", x:"شرح-FRM-OVR-02-01.docx", ovr:1},
 {c:"OVR-03-01", v:"FRM-OVR-03-01", ar:"تصنيف الأحداث حسب درجة الضرر", std:"", pg:10, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-03-01-Harm-Classification.docx", x:"شرح-FRM-OVR-03-01.docx", ovr:1},
 {c:"OVR-04-01", v:"FRM-OVR-04-01", ar:"تصنيف الأحداث حسب درجة الخطورة (SAC Score)", std:"", pg:11, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-04-01-SAC-Score.docx", x:"شرح-FRM-OVR-04-01.docx", ovr:1},
 {c:"OVR-05-01", v:"FRM-OVR-05-01", ar:"العوامل المساهمة في وقوع الأحداث العارضة", std:"", pg:13, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-05-01-Contributing-Factors.docx", x:"شرح-FRM-OVR-05-01.docx", ovr:1},
 {c:"OVR-06-01", v:"FRM-OVR-06-01", ar:"نموذج التحليل الجذري للأسباب (RCA)", std:"", pg:18, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-06-01-Root-Cause-Analysis.docx", x:"شرح-FRM-OVR-06-01.docx", ovr:1},
 {c:"OVR-07-01", v:"FRM-OVR-07-01", ar:"نموذج خريطة التدفق", std:"", pg:19, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-07-01-Flow-Chart.docx", x:"شرح-FRM-OVR-07-01.docx", ovr:1},
 {c:"OVR-08-01", v:"FRM-OVR-08-01", ar:"محضر اجتماع لجنة تحليل الأسباب الجذرية (RCA)", std:"", pg:20, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-08-01-RCA-Committee-Minutes.docx", x:"شرح-FRM-OVR-08-01.docx", ovr:1},
 {c:"OVR-09-01", v:"FRM-OVR-09-01", ar:"نموذج إسترشادي للخطة التصحيحية داخل المؤسسة", std:"", pg:21, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-09-01-Corrective-Action-Plan.docx", x:"شرح-FRM-OVR-09-01.docx", ovr:1},
 {c:"OVR-10-01", v:"FRM-OVR-10-01", ar:"نموذج إسترشادي للخطة التصحيحية خاص بالإدارات المعنية", std:"", pg:21, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-10-01-Department-Corrective-Action-Plan.docx", x:"شرح-FRM-OVR-10-01.docx", ovr:1},
 {c:"OVR-11-01", v:"FRM-OVR-11-01", ar:"التقرير الشهري للإبلاغ عن الأحداث العارضة", std:"", pg:22, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-11-01-Monthly-Occurrence-Report.docx", x:"شرح-FRM-OVR-11-01.docx", ovr:1},
 {c:"OVR-12-01", v:"FRM-OVR-12-01", ar:"نموذج الإستجابة لتقرير الإبلاغ عن حدث", std:"", pg:23, keep:"قسم الجودة", ret:"حسب سياسة المستشفى", f:"GAHAR-FRM-OVR-12-01-OVR-Response-Letter.docx", x:"شرح-FRM-OVR-12-01.docx", ovr:1},
];

function fLink(n,t,cls){ return `<a class="${cls||'btn'}" href="forms/${encodeURIComponent(n)}" download>${t}</a>`; }
function fCard(f){
  const meta = f.std
    ? `المعيار <a href="#/s/${esc(f.std)}">${esc(f.std)}</a> · جهة الحفظ: ${esc(f.keep)} · مدة الحفظ: ${esc(f.ret)}`
    : `ملف OVR FORMS — صفحة ${esc(f.pg)} · جهة الاستخدام: ${esc(f.keep)}`;
  return `<div class="fcard">
      <div class="fhead"><span class="fcode">${esc(f.c)}</span><span class="fpg">${f.std?'صفحة '+f.pg:'صفحة '+f.pg+' من الملف'}</span></div>
      <b class="fttl">${ltr(f.ar)}</b>
      <div class="fmeta">${meta}</div>
      <div class="fbtns"><a class="btn" href="#/f/${esc(f.c)}">عرض</a>${fLink(f.f,'تحميل النموذج','btn alt')}${fLink(f.x,'تحميل الشرح','btn alt')}</div>
      <div class="fbtns"><a class="btn alt" href="#/f/${esc(f.c)}/x">عرض الشرح</a>${formVid(f.v)?`<a class="btn" href="#/f/${esc(f.c)}">فيديو الشرح</a>`:'<span class="btn off" aria-disabled="true">فيديو الشرح — قريب</span>'}</div>
    </div>`;
}
function formsPage(){
  const gahar=FORMS.filter(f=>!f.ovr), ovr=FORMS.filter(f=>f.ovr);
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 مكتبة النماذج</div>
    <section class="hero"><h1>مكتبة النماذج</h1><p>${nAr(FORMS.length,'نموذج استرشادي','نماذج استرشادية')}، وكل نموذج معه ملف شرحه. الملفات بصيغة Word قابلة للتعديل، وأرقام الصفحات من تذييل صفحات دليل ٢٠٢٥.</p></section>
    <div class="actions"><a class="btn" href="#/f/index">عرض الفهرس</a>${fLink(FORMS_INDEX,'نزّل فهرس النماذج','btn alt')}</div>
    <div class="fsub">
      <a href="#/frm/vs"><b>الملف الطبي مقابل جهار</b><span>الستة GSR · جدول المقارنة · قايمة الناقص</span></a>
      <a href="#/frm/cl"><b>بنود جهار عن الملف الطبي — بالنوع</b><span>77 بند على 76 معيار في 14 قسم</span></a>
      <a href="#/frm/idx"><b>فهرس نماذج الملفين</b><span>105 + 67 صفحة بالأكواد والصفحات</span></a>
    </div>
    <div class="flist">${gahar.map(fCard).join('')}</div>
    ${ovr.length?`<h2 class="sec">OVR — الإبلاغ عن الأحداث العارضة (${nAr(ovr.length,'نموذج','نماذج')})</h2>
    <div class="note">نماذج ملف OVR FORMS الصادر عن الإدارة العامة للجودة — وزارة الصحة. النص العربي والإنجليزي منقول كما هو، وملف كل نموذج في صفحته.</div>
    <div class="flist">${ovr.map(fCard).join('')}</div>`:''}
    <div class="note">النماذج استرشادية، ولكل مستشفى الحق في اختيار نموذج خاص به بما لا يخالف المعايير. أي تعديل على نموذج يُصدر بإصدار جديد ويُسحب القديم من التداول.</div>`;
}

function previewPage(code,kind){
  const f=(code==='index')?{c:'',ar:'فهرس النماذج',f:FORMS_INDEX,x:''}:FORMS.find(x=>x.c===code);
  if(!f||!f.f) return `<div class="crumb"><a href="#/frm">مكتبة النماذج</a></div><div class="empty">النموذج غير موجود</div>`;
  const isX=(kind==='x')&&f.x;
  const docx=isX?f.x:f.f;
  const html='forms/preview/'+encodeURIComponent(docx.replace(/\.docx$/i,'.html'));
  const ttl=(isX?'شرح ':'')+f.ar;
  const fv=isX?null:formVid(f.v);
  const fvsrc=fv?(fv.url+(fv.v?((fv.url.indexOf('?')>-1?'&':'?')+'v='+fv.v):'')):'';
  const fvblk=fv?`<div class="pvvid"><video controls playsinline preload="metadata" poster="${esc(fv.thumb||chapPoster(f.c||f.v))}" src="${esc(fvsrc)}"></video><div class="pvvidmeta">فيديو الشرح${fv.dur?' · '+esc(fv.dur):''}${fv.size?' · '+arNum(Math.round(fv.size/1048576*10)/10)+' ميجا':''}</div><div class="actions"><button type="button" class="btn alt sbtn" id="offv" data-url="${esc(fv.url)}" onclick="offlineVideo(this)">نزّل الفيديو للمشاهدة أوفلاين</button></div></div>`:'';
  return `<div class="pvwrap">
    <div class="pvbar">
      <button onclick="if(history.length>1)history.back();else location.hash='#/frm'">\u2039 رجوع</button>
      <span class="pvttl">${f.c?ltr(f.c)+' · ':''}${ltr(ttl)}</span>
      <a class="dl" href="forms/${encodeURIComponent(docx)}" download>تحميل Word</a>
    </div>
    ${fvblk}
    <iframe class="pvframe" src="${html}" title="${esc(ttl)}"></iframe>
  </div>`;
}

/* تنزيل فيديو الشرح للمشاهدة أوفلاين: الـSW بيجيب الملف ويخزنه في كاش الجهاز (gv-videos)
   وبعدها بيقدّمه من الكاش — الشغل ده لازم يكون في الـSW لأن fetch من الصفحة لملف على GitHub
   بيتمنع بسبب CORS، بينما الـSW بيقدر يجيبه no-cors ويخزنه. */
function swAsk(msg){
  return new Promise(function(res){
    try{
      if(!navigator.serviceWorker || !navigator.serviceWorker.controller){ res({ok:false,error:'no-sw'}); return; }
      var ch=new MessageChannel();
      var done=false;
      ch.port1.onmessage=function(e){ if(done) return; done=true; res(e.data||{}); };
      navigator.serviceWorker.controller.postMessage(msg,[ch.port2]);
      setTimeout(function(){ if(!done){ done=true; res({ok:false,error:'timeout'}); } }, 180000);
    }catch(e){ res({ok:false,error:String(e)}); }
  });
}
async function offlineVideo(btn){
  if(!btn) return;
  const url=btn.getAttribute('data-url')||''; if(!url) return;
  const label='نزّل الفيديو للمشاهدة أوفلاين';
  if(!('caches' in window)){ btn.textContent='المتصفح ده مش بيدعم التنزيل للأوفلاين'; return; }
  btn.disabled=true;
  const st=await swAsk({t:'video-cached',url:url});
  if(st && st.cached){
    await swAsk({t:'uncache-video',url:url});
    btn.disabled=false; btn.textContent=label; btn.classList.remove('ok'); return;
  }
  btn.textContent='بينزل… سيب الصفحة مفتوحة';
  const r=await swAsk({t:'cache-video',url:url});
  btn.disabled=false;
  if(r && r.ok){ btn.textContent='متنزّل — امسح التنزيل'; btn.classList.add('ok'); }
  else btn.textContent='التنزيل فشل — جرّب تاني والنت شغال';
}
async function offlineVideoInit(){
  const btn=document.getElementById('offv'); if(!btn) return;
  const st=await swAsk({t:'video-cached',url:btn.getAttribute('data-url')||''});
  if(st && st.cached){ btn.textContent='متنزّل — امسح التنزيل'; btn.classList.add('ok'); }
}

function formsOf(ch){
  const list=FORMS.filter(f=>String(f.std).slice(0,3)===ch);
  if(!list.length) return '';
  return `<details class="vblock"><summary>نماذج ${esc(ch)} <span class="vn">${nAr(list.length,'نموذج','نماذج')}</span></summary><div class="vlist">${list.map(f=>`<a class="vrow" href="#/f/${esc(f.c)}"><span class="vcode">${esc(f.c)}</span><span class="vtt">${ltr(f.ar)}</span><span class="vdur">ص ${f.pg}</span></a>`).join('')}</div></details>`;
}
function allFormsBlock(){
  if(!FORMS.length) return '';
  return `<details class="vblock"><summary>نماذج الملف الطبي <span class="vn">${nAr(FORMS.length,'نموذج','نماذج')}</span></summary><div class="vlist">${FORMS.map(f=>`<a class="vrow" href="#/f/${esc(f.c)}"><span class="vcode">${esc(f.c)}</span><span class="vtt">${ltr(f.ar)}</span><span class="vdur">ص ${f.pg}</span></a>`).join('')}</div></details>`;
}

let IPV=null;
var APPMETA=null;
function fillMeta(){
  fetch('data/app-meta.json?t='+Date.now()).then(function(r){ return r.ok?r.json():null; }).then(function(j){
    if(!j||!j.updated) return; APPMETA=j;
    var f=document.getElementById('appmeta');
    if(f) f.textContent=String(j.content||'')+' · آخر تحديث: '+arDate(j.updated);
    var m=document.getElementById('moremeta');
    if(m) m.innerHTML='<b>'+esc(j.content||'')+'</b><span>آخر تحديث للمحتوى: '+esc(arDate(j.updated))+'</span>'+(j.note?'<span class="pgnote">'+esc(j.note)+'</span>':'');
  }).catch(function(){});
}
function fillStatsBtn(){
  const a=document.getElementById('morestats'); if(!a) return;
  fetch('data/attempts-view.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.json()).then(j=>{
    if(j&&j.url){ a.href=j.url; } else { a.removeAttribute('href'); a.setAttribute('aria-disabled','true'); }
  }).catch(()=>{ a.removeAttribute('href'); a.setAttribute('aria-disabled','true'); });
}
function morePage(){
  const lock='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 21v-4.6a8 8 0 0 1 16 0V21" fill="none" stroke="#2f5f9e" stroke-width="3.2" stroke-linecap="round"/><rect x="11" y="21" width="26" height="18.5" rx="5" fill="none" stroke="#2f5f9e" stroke-width="3.2"/><circle cx="24" cy="29" r="2.6" fill="#2f5f9e"/><path d="M24 31.4v4.2" stroke="#2f5f9e" stroke-width="3.2" stroke-linecap="round"/></svg>';
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 المزيد</div>
    <section class="hero"><h1>المزيد</h1><p>صفحات وإعدادات مش جزء من التصفح اليومي.</p></section>
    <h2 class="sec">تقدمك</h2>
    <div class="pgcard">
      <b>تقدمك</b>
      <span id="pgstat">محفوظ على هذا الجهاز · ${watchCount()} علامة «شوهد»</span>
      <div class="pgbtns">
        <button class="vbtn" onclick="exportProgress()">تصدير التقدم</button>
        <button class="vbtn alt" onclick="document.getElementById('pgfile').click()">استيراد التقدم</button>
        <input id="pgfile" type="file" accept="application/json,.json" hidden onchange="importProgress(this)">
      </div>
      <span class="pgnote">الملف بيطلع من جهازك ليك بس — مش بيتبعت لحد. الاستيراد بيضيف ومارحش يمسح أي علامة عندك.</span>
    </div>
    <h2 class="sec">خاص</h2>
    <div class="pgcard">
      <b>إحصائيات التطبيق (خاصة)</b>
      <span>صفحة إحصائيات التطبيق بتفتح على حسابك — محمية بتسجيل دخول جوجل، ومفيش أي أرقام بتظهر لحد غيرك.</span>
      <div class="pgbtns"><a class="vbtn" id="morestats" href="#" target="_blank" rel="noopener noreferrer">إحصائيات التطبيق (خاصة)</a></div>
    </div>
    <h2 class="sec">المحتوى</h2>
    <div class="pgcard" id="moremeta"><b>معايير جهار GAHAR 2025</b><span>بجيب تاريخ آخر تحديث…</span></div>`;
}
function ipPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 مشاريع التحسين</div>
    <section class="hero"><h1><span class="hich">${chapIcon('IP')}</span>مشاريع التحسين</h1>
      <p>سلسلة شرح مشروع تحسين خطوة بخطوة: الفكرة، الدورة، والنتيجة — بترتيب الحلقات.</p></section>
    <h2 class="sec">سلسلة الشرح — خطوة بخطوة</h2>
    <div id="ipc"><div class="empty">بجيب الفيديوهات…</div></div>
    <h2 class="sec">مشاريع من الميدان</h2>
    <div id="ipf"><div class="empty">بجيب المشاريع…</div></div>`;
}
const AR_MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arDate(x){const m=String(x||'').split('-'); if(m.length!==3) return ''; const mo=AR_MON[parseInt(m[1],10)-1]; if(!mo) return ''; return arNum(parseInt(m[2],10))+' '+mo+' '+arNum(parseInt(m[0],10));}
function fillIP(){
  const b=document.getElementById('ipc'); if(!b) return;
  fetch('ip.json?v=2&t='+Date.now()).then(r=>r.json()).then(j=>{
    IPV=(j&&j.videos)||[];
    if(!IPV.length){ b.innerHTML='<div class="ipsoon"><b>قريبًا</b><span>فيديوهات مشاريع التحسين هتنزل هنا أول ما توصل — كل فيديو بعنوانه ووصفه.</span></div>'; return; }
    const sorted=IPV.slice().sort((x,y)=>(x.n||999)-(y.n||999)||String(y.date||'').localeCompare(String(x.date||'')));
    b.innerHTML=sorted.map(v=>{
      const src=v.url?(v.url+(v.v?(v.url.indexOf('?')>-1?'&':'?')+'v='+v.v:'')):'';
      const meta=[(v.n&&v.total)?`حلقة ${arNum(v.n)} من ${arNum(v.total)}`:'',v.dur?`فيديو ${esc(v.dur)}`:'',v.date?arDate(v.date):''].filter(Boolean).join(' \u00b7 ');
      return `<div class="ipcard"><div class="ipplay">${v.yt?`<iframe src="https://www.youtube.com/embed/${esc(v.yt)}" title="${esc(v.t)}" allowfullscreen loading="lazy"></iframe>`:`<video controls playsinline preload="metadata" poster="${esc(v.thumb||'')}" src="${esc(src)}"></video>`}</div><h3>${v.code?`<span class="vcode">${esc(v.code)}</span> `:''}${ltr(v.t)}</h3>${v.d?`<div class="gp">${ltr(v.d)}</div>`:''}${meta?`<div class="ipdate">${meta}</div>`:''}</div>`;}).join('');
  }).catch(()=>{ b.innerHTML='<div class="empty">مش قادر أجيب الفيديوهات دلوقتي.</div>'; });
  fillField();
}
function rmBanner(){
  return `<a class="sercard" href="#/rm"><span class="sercard-i">${chapIcon('RSK')}</span><span class="sercard-t"><b>إدارة المخاطر — النسخة المعدلة</b><span>١٢ حلقة تدريبية بترتيبها · دينا عادل، مسؤول التدريب بإدارة سلامة المرضى</span></span><span class="sercard-g">\u2039</span></a>`;
}
function rmPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 إدارة المخاطر</div>
    <section class="hero"><h1><span class="hich">${chapIcon('RSK')}</span>إدارة المخاطر — النسخة المعدلة</h1>
      <p>سلسلة تدريبية في ١٢ حلقة — من تعريف الخطر لحد خطة الـ٣٠ يوم، بترتيب الحلقات.</p>
      <div class="rmcred">دينا عادل، مسؤول التدريب بإدارة سلامة المرضى</div></section>
    <h2 class="sec">السلسلة — ١٢ حلقة</h2>
    <div id="rmc"><div class="empty">بجيب الفيديوهات…</div></div>`;
}
let RMV=[];
function fillRM(){
  const b=document.getElementById('rmc'); if(!b) return;
  fetch('rm.json?v=1&t='+Date.now()).then(r=>r.json()).then(j=>{
    RMV=(j&&j.videos)||[];
    if(!RMV.length){ b.innerHTML='<div class="ipsoon"><b>قريبًا</b><span>حلقات السلسلة هتنزل هنا أول ما توصل.</span></div>'; return; }
    const sorted=RMV.slice().sort((x,y)=>(x.n||999)-(y.n||999));
    b.innerHTML=sorted.map(v=>{
      const src=v.url?(v.url+(v.v?(v.url.indexOf('?')>-1?'&':'?')+'v='+v.v:'')):'';
      const meta=[`حلقة ${arNum(v.n)} من ${arNum(v.total||sorted.length)}`,v.dur?`فيديو ${esc(v.dur)}`:''].filter(Boolean).join(' \u00b7 ');
      return `<div class="ipcard" id="rm-${String(v.n).padStart(2,'0')}"><div class="ipplay"><video controls playsinline preload="metadata" poster="${esc(v.thumb||'')}" src="${esc(src)}"></video></div><h3><span class="vcode">${esc(v.code)}</span> ${ltr(v.t)}</h3>${meta?`<div class="ipdate">${meta}</div>`:''}</div>`;
    }).join('');
  }).catch(()=>{ b.innerHTML='<div class="empty">مش قادر أجيب حلقات السلسلة دلوقتي.</div>'; });
}
function fillField(){
  const f=document.getElementById('ipf'); if(!f) return;
  fetch('field.json?v=1&t='+Date.now()).then(r=>r.json()).then(j=>{
    const list=((j&&j.projects)||[]).slice().sort((x,y)=>String(y.date||'').localeCompare(String(x.date||''))||(x.n||999)-(y.n||999));
    if(!list.length){
      f.innerHTML='<div class="ipsoon"><b>جاهز للمشاريع</b><span>المشاريع اللي بتتنفذ في المستشفى هتنزل هنا أول ما توصل — كل مشروع بفيديوه، وعنوانه، والمكان اللي اتعمل فيه.</span></div>'
        +'<div class="ipslots">'+[1,2,3].map(n=>`<div class="ipslot"><div class="ipslot-ph">${chapIcon('IP')}</div><div class="ipslot-t">مشروع من الميدان ${arNum(n)}</div><div class="ipslot-s">المكان جاهز للفيديو</div><span class="ipslot-b">قريب</span></div>`).join('')+'</div>';
      return;
    }
    f.innerHTML=list.map(v=>{
      const src=v.url?(v.url+(v.v?(v.url.indexOf('?')>-1?'&':'?')+'v='+v.v:'')):'';
      const meta=[v.place?esc(v.place):'',v.dur?`فيديو ${esc(v.dur)}`:'',v.date?arDate(v.date):''].filter(Boolean).join(' \u00b7 ');
      return `<div class="ipcard"><div class="ipplay">${v.yt?`<iframe src="https://www.youtube.com/embed/${esc(v.yt)}" title="${esc(v.t)}" allowfullscreen loading="lazy"></iframe>`:`<video controls playsinline preload="metadata" poster="${esc(v.thumb||'')}" src="${esc(src)}"></video>`}</div><h3>${v.code?`<span class="vcode">${esc(v.code)}</span> `:''}${ltr(v.t)}</h3>${v.d?`<div class="gp">${ltr(v.d)}</div>`:''}${meta?`<div class="ipdate">${meta}</div>`:''}</div>`;}).join('');
  }).catch(()=>{ f.innerHTML='<div class="empty">مش قادر أجيب المشاريع دلوقتي.</div>'; });
}
/* ---------- المحاضرات (٢٠٢٦-١٢-١٠) ---------- */
const LEC_SIDES=[
  {k:'h',t:'المستشفيات',ic:'OGM',s:'محاضرات معايير المستشفيات'},
  {k:'u',t:'وحدات الرعاية الأولية',ic:'WFM',s:'محاضرات وحدات الرعاية الأولية'}
];
let LECD=null, LECP=null;
function lecData(){
  if(!LECP) LECP=fetch('lectures.json?v=1&t='+Date.now()).then(r=>r.json()).then(j=>{ LECD=(j&&j.sections)||{}; return LECD; }).catch(()=>{ LECD={}; return LECD; });
  return LECP;
}
function lecItems(side){ const s=LECD&&LECD[side]; return (s&&Array.isArray(s.items))?s.items:[]; }
function lecCard(){
  return `<div class="stilewrap sw-lec wide"><a class="stile wide" href="#/lec">
    <span class="ticon">${chapIcon('LEC')}</span>
    <span class="lbx"><b>المحاضرات</b><span class="tn">محاضرات المستشفيات ومحاضرات الوحدات — كل قسم بأيقونته</span><span class="tc">قسم جديد</span></span>
  </a></div>`;
}
function lecturesPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 المحاضرات</div>
    <section class="hero"><h1><span class="hich">${chapIcon('LEC')}</span>المحاضرات</h1>
      <p>المحاضرات التدريبية مقسّمة زي المعايير: المستشفيات ووحدات الرعاية الأولية. اختار القسم اللي عايز تفتح محاضراته.</p></section>
    <div class="lecgrid">
      ${LEC_SIDES.map(x=>`<div class="stilewrap sw-lec-${x.k}"><a class="stile" href="#/lec/${x.k}"><span class="ticon">${chapIcon(x.ic)}</span><b>${esc(x.t)}</b><span class="tn" id="lecn-${x.k}">بجيب المحاضرات…</span></a></div>`).join('')}
    </div>
    <div class="note">كل محاضرة بعنوانها وتاريخها، وبتفتح بضغطة واحدة — من غير تحميل ولا تسجيل دخول.</div>`;
}
function lecturesSide(side){
  const x=LEC_SIDES.find(y=>y.k===side)||LEC_SIDES[0];
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/lec">المحاضرات</a> \u2039 ${esc(x.t)}</div>
    <section class="hero"><h1><span class="hich">${chapIcon(x.ic)}</span>محاضرات ${esc(x.t)}</h1>
      <p>${esc(x.s)} — بترتيب الأحدث الأول.</p></section>
    <div id="leclist"><div class="empty">بجيب المحاضرات…</div></div>`;
}
function lecKind(k){ return ({pdf:'ملف PDF',xlsx:'ملف Excel',slides:'عرض تقديمي',video:'فيديو',link:'لينك'})[k]||''; }
function lecEmpty(side){
  const x=LEC_SIDES.find(y=>y.k===side)||LEC_SIDES[0];
  return `<div class="ipsoon"><b>لسه مفيش محاضرات هنا</b><span>أول ما محاضرات ${esc(x.t)} تترفع، هتظهر في المكان ده بعنوانها وتاريخها — والمكان جاهز من دلوقتي.</span></div>`;
}
function lecPdfPage(id){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/lec">المحاضرات</a> \u2039 <a href="#/lec/h">محاضرات المستشفيات</a></div>
    <div id="lecpdf"><div class="empty">بجيب المحاضرة…</div></div>`;
}
function fillLecPdf(id){
  lecData().then(()=>{
    const box=document.getElementById('lecpdf'); if(!box) return;
    let it=null;
    LEC_SIDES.forEach(s=>{ if(!it) it=lecItems(s.k).find(x=>String(x.id)===String(id))||null; });
    if(!it||!it.file){ box.innerHTML='<div class="empty">المحاضرة غير موجودة</div>'; return; }
    const pages=it.pg?nAr(it.pg,'صفحة','صفحة'):'';
    box.innerHTML=`<section class="detail">
      <div class="kicker">محاضرة \u00b7 ${esc(it.d||'')}</div>
      <h2>${ltr(it.t)}</h2>
      <div class="actions">
        <a class="btn" href="${esc(it.file)}" target="_blank" rel="noopener">افتح في عارض الملفات</a>
        <a class="btn alt" href="${esc(it.file)}" download>نزّل المحاضرة</a>
      </div>
      ${/\.pdf($|\?)/i.test(it.file)?`<div class="reader">${pdfReader(it.file,1,'المحاضرة',1)}</div>`:''}
      <div class="note">${pages?pages+' \u00b7 ':''}${/\.pdf($|\?)/i.test(it.file)?'PDF — بيفتح جوه التطبيق، ولو عايزه على جهازك اضغط «نزّل المحاضرة».':'ملف Excel — بيتنزّل على جهازك ويتفتح في Excel.'}</div>
    </section>`;
    try{ fillPdfViews(); }catch(e){}
  });
}
function lecRowHtml(v,i){
  const kind=lecKind(v.kind);
  const meta=[kind,v.date?arDate(v.date):'',v.dur?('فيديو '+v.dur):''].filter(Boolean).join(' \u00b7 ');
  const href=v.id?('#/lec/v/'+encodeURIComponent(v.id)):(v.yt?('https://www.youtube.com/watch?v='+esc(v.yt)):(v.url?esc(v.url):(v.file?esc(v.file):'')));
  const inner=`<span class="lecn">${arNum(i+1)}</span><span class="lecb"><b>${ltr(v.t)}</b>${v.d?`<span class="lecd">${ltr(v.d)}</span>`:''}${meta?`<span class="lecm">${meta}</span>`:''}</span><span class="lecg">\u2039</span>`;
  return href?`<a class="lecrow" href="${href}"${/^https?:/i.test(href)?' target="_blank" rel="noopener"':''}>${inner}</a>`:`<div class="lecrow soon">${inner}</div>`;
}
function fillLec(side){
  lecData().then(()=>{
    if(side){
      const b=document.getElementById('leclist'); if(!b) return;
      const items=lecItems(side);
      if(!items.length){ b.innerHTML=lecEmpty(side); return; }
      const sorted=items.slice().sort((x,y)=>String(y.date||'').localeCompare(String(x.date||''))||((x.n||999)-(y.n||999)));
      b.innerHTML=sorted.map(lecRowHtml).join('');
      return;
    }
    LEC_SIDES.forEach(x=>{
      const el=document.getElementById('lecn-'+x.k); if(!el) return;
      const n=lecItems(x.k).length;
      el.textContent=n?nAr(n,'محاضرة','محاضرات'):'لسه مفيش محاضرات — جاهزة للرفع';
    });
  });
}
let GUIDE=null;
function ltr(t){
  const e=String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  if(!/[\u0600-\u06FF]/.test(e)) return '<bdi dir="ltr">'+e+'</bdi>';
  return e.replace(/[A-Za-z][A-Za-z0-9\-._\/&+#]*(?: [A-Za-z0-9][A-Za-z0-9\-._\/&+#]*)*[.,:;)]?/g,m=>'<bdi dir="ltr">'+m+'</bdi>');
}
function bld(t){
  const e=String(t==null?'':t);
  return e.split('**').map((x,i)=>i%2?'<b>'+ltr(x)+'</b>':ltr(x)).join('');
}
function gtext(s){
  const t=String(s||'').replace(/\*\*(.+?):\*\*/g,'\n«$1»: ').replace(/\*\*/g,'');
  return t.split('\n').map(x=>x.trim()).filter(l=>l&&l!=='\u00b7'&&l!=='\u2022'&&l!=='-').map(l=>l.charAt(0)==='\u00b7'?`<div class="gli">${ltr(l.replace(/^\u00b7\s*/,'\u2022 '))}</div>`:`<div class="gp">${ltr(l)}</div>`).join('');
}
const GFIELDS=[['name','الاسم كما هو مطبوع'],['code','الكود المطبوع'],['req','إيه المطلوب فيها'],['fill','مين بيملاها'],['sign','مين يوقّع'],['when','إمتى'],['fsign','مين بيملا / يوقّع / إمتى'],['gahar','جهار بيطلب منها إيه'],['ask','المراجع بيسأل عن إيه'],['err','الغلط الشائع']];
function gLoad(cb){
  if(GUIDE){cb();return;}
  fetch('mr/guide.json?v=1').then(r=>r.json()).then(j=>{GUIDE=j;cb();})
    .catch(()=>{const b=document.getElementById('gc');if(b)b.innerHTML='<div class="empty">مش قادر أجيب المحتوى دلوقتي.</div>';});
}
function guideIndex(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/mr">الملف الطبي</a> \u2039 شرح الملف ورقة ورقة</div>
    <section class="hero"><h1>شرح الملف ورقة ورقة</h1><p>١٠٥ صفحة في ملف التأمين الصحي، مجموعة في ٧ أبواب. كل صفحة: المطلوب فيها، مين بيملا، مين يوقّع، إمتى، وسند جهار بالكود والصفحة والنص.</p></section>
    <div id="gc"><div class="empty">بجيب المحتوى…</div></div>`;
}
function fillGuideIndex(){
  gLoad(()=>{
    const b=document.getElementById('gc'); if(!b||!GUIDE) return;
    b.innerHTML=GUIDE.groups.map(g=>`<details class="vblock" open><summary>${ltr(g.t)} <span class="vn">${nAr(g.pages.length,'صفحة','صفحات')}</span></summary><div class="vlist">${g.pages.map(p=>`<a class="vrow" href="#/mr/p/${p.n}"><span class="vcode">ص${p.n}</span><span class="vtt">${ltr(p.t)}</span>${p.conf?'<span class="vdur gconf">⚠ تأكيد</span>':''}</a>`).join('')}</div></details>`).join('')
      + gNotesBlock();
  });
}
function guidePage(n){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/mr">الملف الطبي</a> \u2039 <a href="#/mr/p">شرح الملف</a> \u2039 ص${esc(n)}</div>
    <div id="gc"><div class="empty">بجيب المحتوى…</div></div>`;
}
function fillGuidePage(n){
  gLoad(()=>{
    const b=document.getElementById('gc'); if(!b||!GUIDE) return;
    const i=GUIDE.pages.findIndex(x=>String(x.n)===String(n));
    if(i<0){ b.innerHTML='<div class="empty">الصفحة غير موجودة</div>'; return; }
    const p=GUIDE.pages[i], prev=GUIDE.pages[i-1], next=GUIDE.pages[i+1];
    const conf=(p.conf||[]).map(k=>GUIDE.notes[k]).filter(x=>x&&x.k==='confirm');
    const flags=[conf.length?'<span class="gbadge conf">⚠ محتاج تأكيد</span>':'',p.pol?'<span class="gbadge pol">سياسة المستشفى</span>':''].filter(Boolean).join('');
    const rows=GFIELDS.filter(f=>p.f[f[0]]).map(f=>`<div class="gcard"><h3>${f[1]}</h3>${gtext(p.f[f[0]])}</div>`).join('');
    const notes=(p.x||[]).length?`<div class="gcard gnote"><h3>ملاحظات</h3>${gtext((p.x||[]).join('\n'))}</div>`:'';
    const confBox=conf.length?`<div class="gcard gconfbox"><h3>محتاج تأكيد قبل الاعتماد</h3>${conf.map(c=>gtext(c.t)).join('')}</div>`:'';
    const polBox=p.pol?`<div class="gcard gpolbox"><h3>سياسة المستشفى</h3>${gtext('الكتاب سايب تفاصيل الصفحة دي لسياسة المستشفى — راجعها في السياسة المكتوبة.')}</div>`:'';
    b.innerHTML=`<section class="hero"><h1>ص${p.n} — ${ltr(p.t)}</h1><p>${p.f.code?ltr(p.f.code):'من غير كود مطبوع'} · الملف الطبي</p></section>
      ${flags?`<div class="gflags">${flags}</div>`:''}
      ${confBox}${polBox}${rows}${notes}
      <div class="gnav">${prev?`<a class="btn alt" href="#/mr/p/${prev.n}">\u2039 ص${prev.n}</a>`:'<span></span>'}${next?`<a class="btn alt" href="#/mr/p/${next.n}">ص${next.n} \u203a</a>`:'<span></span>'}</div>`;
  });
}
function gNotesBlock(){
  const conf=GUIDE.notes.filter(x=>x.k==='confirm'), pol=GUIDE.notes.filter(x=>x.k==='policy');
  if(!conf.length&&!pol.length) return '';
  return `<h2 class="sh">علامات للمراجعة</h2>
    ${conf.length?`<details class="vblock gconf" open><summary>محتاج تأكيد <span class="vn">${nAr(conf.length,'بند','بنود')}</span></summary><div class="vlist">${conf.map(c=>`<div class="grow">${gtext(c.t)}${(c.pages&&c.pages.length)?`<a class="vcode" href="#/mr/p/${c.pages[0]}">ص${c.pages[0]}</a>`:''}</div>`).join('')}</div></details>`:''}
    ${pol.length?`<details class="vblock gpol"><summary>اللي الكتاب سايبه لسياسة المستشفى <span class="vn">${nAr(pol.length,'بند','بنود')}</span></summary><div class="vlist">${pol.map(c=>`<div class="grow">${gtext(c.t)}</div>`).join('')}</div></details>`:''}`;
}
function mrListsBlock(){
  return `<div id="mrlists"><div class="empty">بجيب القايمتين…</div></div>`;
}
function fillMrLists(){
  gLoad(()=>{
    const b=document.getElementById('mrlists'); if(!b||!GUIDE) return;
    b.innerHTML=GUIDE.lists.map(l=>`<h2 class="sh">${ltr(l.t)}</h2>
      <div class="tw"><table class="mrtbl"><thead><tr>${l.h.map(h=>`<th>${bld(h)}</th>`).join('')}</tr></thead><tbody>${l.rows.map(r=>`<tr>${r.map(c=>`<td>${bld(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('');
  });
}

const MRPDF={
 '21':{t:'الملف الطبي — التأمين الصحي',f:'medical-file-health-insurance.pdf'},
 '15':{t:'ملف وزارة الصحة',f:'medical-file-ministry-of-health.pdf'},
 'hm':{t:'تذكرة الحمام — كاملة',f:'ticket-hamam-full.pdf'},
 'gy':{t:'ملف نسا وداخلي للطباعة',f:'file-gyn-internal.pdf'},
 'md':{t:'ملف أدوية المريض',f:'file-patient-medications.pdf'},
 'el':{t:'ملف رعاية كبار',f:'file-elderly-care.pdf'},
 'nb':{t:'ملف حديثي الولادة',f:'file-newborn-lite.pdf'},
 'er':{t:'تذاكر الطوارئ الجديدة',f:'tickets-emergency.pdf'},
 'rn':{t:'ملف طبي كلى',f:'file-renal.pdf'}
};
function mrPdfPage(k){
  const d=MRPDF[k];
  if(!d) return `<div class="crumb"><a href="#/mr">الملف الطبي</a></div><div class="empty">الملف غير موجود</div>`;
  const url='mr/'+encodeURIComponent(d.f);
  return `<div class="pvwrap"><div class="pvbar">
      <button onclick="if(history.length>1)history.back();else location.hash='#/mr'">\u2039 رجوع</button>
      <span class="pvttl">${ltr(d.t)}</span>
      <a href="${url}" target="_blank" rel="noopener">تاب جديد</a>
      <a class="dl" href="${url}" download>تحميل</a>
    </div>
    ${pdfReader(url,1,d.t,1)}
    <div class="pvfoot">لو الملف مش ظاهر جوه التطبيق على الموبايل، اضغط «تاب جديد» — هيفتح في عارض المتصفح من غير ما ينزّل.</div>
  </div>`;
}

function mrVideoSeen(){ try{ return localStorage.getItem('gmrv')==='1'; }catch(e){ return false; } }
function mrVideoMark(){ try{ localStorage.setItem('gmrv','1'); }catch(e){} }
function mrVideoHtml(open){
  const hd=`<div class="mrvidhd"><b>شرح قسم الملف الطبي</b><span>2:12</span></div>`;
  if(!open) return `<div class="mrvid collapsed" id="mrvid">${hd}<button class="btn alt" onclick="mrVideoOpen()">إعادة مشاهدة الشرح</button></div>`;
  return `<div class="mrvid" id="mrvid">${hd}
    <div class="vid"><video id="mrv" controls playsinline preload="metadata" poster="thumbs/mr-intro.webp" src="mr/section-intro.mp4"></video></div>
    <div class="mrvidft">ده شرح القسم — بيظهر أول مرة تفتح الصفحة، وتقدر تعيد مشاهدته في أي وقت من الزرار اللي تحت.</div></div>`;
}
function mrVideoBlock(){ return mrVideoHtml(!mrVideoSeen()); }
function mrVideoOpen(){
  const b=document.getElementById('mrvid'); if(!b) return;
  b.outerHTML=mrVideoHtml(true);
  const v=document.getElementById('mrv'); if(!v) return;
  v.addEventListener('play',mrVideoMark,{once:true});
  const p=v.play(); if(p&&p.catch) p.catch(()=>{});
}
function mrVideoInit(){
  const v=document.getElementById('mrv'); if(!v) return;
  v.addEventListener('play',mrVideoMark,{once:true});
  const p=v.play(); if(p&&p.catch) p.catch(()=>{});
}

function mrPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 الملف الطبي</div>
    <section class="hero"><h1><span class="hich">${chapIcon('MR')}</span>الملف الطبي</h1>
      <p>٩ ملفات مرجعية لنماذج الملف الطبي المصرية — ملفا التأمين الصحي ووزارة الصحة، و٧ ملفات متخصصة — مع مقارنتها بمعايير جهار ٢٠٢٥.</p></section>
    ${mrVideoBlock()}
    <div class="mrdl">
      <div class="mrcard"><b>الملف الطبي — التأمين الصحي</b><span>105 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/21">عرض</a><a class="btn alt small" href="mr/${encodeURIComponent('medical-file-health-insurance.pdf')}" download>تحميل</a></div></div>
      <div class="mrcard"><b>ملف وزارة الصحة</b><span>67 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/15">عرض</a><a class="btn alt small" href="mr/${encodeURIComponent('medical-file-ministry-of-health.pdf')}" download>تحميل</a></div></div>
    </div>
    <div class="note">الملفان نماذج فاضية: الصفحة اللي موجودة معناها إن الملف بيطلب من الموظف يكتبها، وفيهما 172 صفحة نموذج بينهم.</div>
    <h2 class="sh" id="mrspec">ملفات متخصصة</h2>
    <div class="mrdl">
      <div class="mrcard"><b>تذكرة الحمام — كاملة</b><span>55 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/hm">عرض</a><a class="btn alt small" href="mr/ticket-hamam-full.pdf" download>تحميل</a></div></div>
      <div class="mrcard"><b>ملف نسا وداخلي للطباعة</b><span>23 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/gy">عرض</a><a class="btn alt small" href="mr/file-gyn-internal.pdf" download>تحميل</a></div></div>
      <div class="mrcard"><b>ملف أدوية المريض</b><span>11 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/md">عرض</a><a class="btn alt small" href="mr/file-patient-medications.pdf" download>تحميل</a></div></div>
      <div class="mrcard"><b>ملف رعاية كبار</b><span>76 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/el">عرض</a><a class="btn alt small" href="mr/file-elderly-care.pdf" download>تحميل</a></div></div>
      <div class="mrcard"><b>ملف حديثي الولادة</b><span>74 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/nb">عرض</a><a class="btn alt small" href="mr/file-newborn.pdf" download>تحميل</a></div></div>
      <div class="mrcard"><b>تذاكر الطوارئ الجديدة</b><span>6 صفحات · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/er">عرض</a><a class="btn alt small" href="mr/tickets-emergency.pdf" download>تحميل</a></div></div>
      <div class="mrcard"><b>ملف طبي كلى</b><span>48 صفحة · PDF</span>
        <div class="mrbtns"><a class="btn" href="#/mr/pdf/rn">عرض</a><a class="btn alt small" href="mr/file-renal.pdf" download>تحميل</a></div></div>
    </div>
    ${allFormsBlock()}
    ${mrListsBlock()}
    <h2 class="sh" id="sheets">شرح الملف ورقة ورقة</h2>
    <div class="mrdl"><a class="mrcard" href="#/mr/p"><b>١٠٥ صفحة — صفحة بصفحة</b><span>المطلوب، مين بيملا، مين يوقّع، إمتى، وسند جهار لكل صفحة</span></a></div>
    <h2 class="sh" id="mreps">حلقات الملف الطبي</h2>
    <div class="empty">الحلقات هتظهر هنا واحدة واحدة، وكل حلقة تتفتح لما الفيديو يبقى موجود. أول حلقة EP324 — قريب.</div>`;
}

const MRPAGES={
 vs:{t:'الملف الطبي مقابل جهار', f:'forms/mr-vs-gahar.html', s:'الستة GSR الناقصة، وجدول مقارنة كل نموذج بالمعايير اللي بيخدمها، وقايمة الناقص.'},
 cl:{t:'بنود جهار عن الملف الطبي — بالنوع', f:'forms/mr-clauses.html', s:'77 بند على 76 معيار، مقسمين 14 قسم بنوع المستند.'},
 idx:{t:'فهرس نماذج الملفين', f:'forms/mr-forms-index.html', s:'التأمين الصحي (105 صفحة) ووزارة الصحة (67 صفحة) بالكود المطبوع والصفحة.'}
};
function mrSubPage(key){
  const p=MRPAGES[key];
  if(!p) return `<div class="crumb"><a href="#/frm">مكتبة النماذج</a></div><div class="empty">الصفحة غير موجودة</div>`;
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/frm">مكتبة النماذج</a> \u2039 ${esc(p.t)}</div>
    <section class="hero"><h1>${esc(p.t)}</h1><p>${esc(p.s)}</p></section>
    <div id="subc" class="mrc"><div class="empty">بجيب المحتوى…</div></div>`;
}
function loadSub(key){
  const p=MRPAGES[key], b=document.getElementById('subc'); if(!p||!b) return;
  fetch(p.f+'?v=2').then(r=>r.text()).then(t=>{ b.innerHTML=t; })
    .catch(()=>{ b.innerHTML='<div class="empty">مش قادر أجيب المحتوى دلوقتي.</div>'; });
}

const QUIZES=[
 {id:'6b1855b5ae335954dc348411',k:'OVR',t:'كويز الإبلاغ عن الأحداث العارضة (OVR)',n:25,by:'دينا عادل',code:'59874475',url:'https://wayground.com/join?gc=59874475',note:'مفتوح لحد ما يتقفل'},
 {id:'6b18f89bb17331612461d883',k:'EQR',t:'متطلبات الجودة الأساسية (EQR) — بنك أسئلة',n:25,by:'دينا عادل',code:'55396011',url:'https://wayground.com/join?gc=55396011',note:'مفتوح لحد ما يتقفل'}
];
function quizTitle(q){ return String((q&&q.t)||'').replace(/^\u0643\u0648\u064a\u0632\s+/,''); }
function quizMsg(q){ return String(quizTitle(q)).replace(/^\u0643\u0648\u064a\u0632\s+/,'')+'\n'+q.url; }
function quizCopy(i){
  const q=QUIZES[i]; if(!q||!q.url) return;
  const msg=quizMsg(q);
  const btn=document.getElementById('qjc'+i), box=document.getElementById('qjf'+i);
  let settled=false;
  function done(){ if(settled) return; settled=true; if(!btn) return; if(!btn.dataset.o) btn.dataset.o=btn.textContent; btn.textContent='اتنسخ \u2713'; btn.classList.add('ok'); setTimeout(function(){ btn.textContent=btn.dataset.o; btn.classList.remove('ok'); },1600); }
  function showBox(){ if(settled) return; settled=true; if(!box) return; box.value=msg; box.hidden=false; box.focus(); box.select(); }
  if(navigator.clipboard && navigator.clipboard.writeText){
    setTimeout(showBox,1200);
    navigator.clipboard.writeText(msg).then(done).catch(showBox);
    return;
  }
  try{
    const ta=document.createElement('textarea');
    ta.value=msg; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.top='-1000px';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0,msg.length);
    const good=document.execCommand('copy');
    document.body.removeChild(ta);
    if(good){ done(); return; }
  }catch(e){}
  showBox();
}
function quizPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 الكويز</div>
    <a class="sercard" href="#/qz"><span class="sercard-i qzi-i">Q</span><span class="sercard-t"><b>كويزات المعايير</b><span>أسئلة جوه التطبيق من نص المعايير — فصل GSR جاهز (٢٠ سؤال)</span></span><span class="sercard-g">\u2039</span></a>
    ${QUIZES.map(function(q,i){
      const emb='https://wayground.com/embed/quiz/'+q.id;
      const join=q.url?`<div class="qjoin">
        <div class="qjrow"><span class="qjl">كود الجلسة</span><span class="qjcode" dir="ltr">${esc(q.code||'')}</span></div>
        <div class="qjrow"><span class="qjl">اللينك</span><a class="qjurl" dir="ltr" href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.url)}</a></div>
        ${q.note?`<div class="qjnote">${esc(q.note)}</div>`:''}
        <button type="button" class="btn qjbtn" id="qjc${i}" onclick="quizCopy(${i})">انسخ رسالة للطلبة</button>
        <textarea class="qjfb" id="qjf${i}" readonly hidden rows="4"></textarea>
      </div>`:'';
      return `<h2 class="sec qzh">${esc(q.t)} · ${nAr(q.n,'سؤال','سؤال')}</h2>
    ${join}
    <div class="qz"><iframe src="${emb}" title="${esc(q.t)}" loading="lazy" allow="fullscreen; autoplay; clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    <div class="actions"><a class="btn alt" href="${emb}" target="_blank" rel="noopener">افتح الكويز في تاب خارجي</a></div>
    <div class="note">اضغط «Play now» جوه الكويز عشان يبدأ. الكويز مستضاف على Wayground ومحتواه من إعداد ${esc(q.by)}.</div>`;
    }).join('')}`;
}
function quizIndexPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 الكويز</div>
    <section class="hero"><h1>الكويز</h1>
      <div style="margin:8px 0 4px"><a class="btn" href="#/lb" style="display:inline-flex;width:auto;padding:6px 16px;font-size:13.5px">لوحة النتائج</a></div>
      <p>تلات أقسام: كويز المستشفى، وكويز الوحدات، وكويزات التدريب المهني — أسئلة جوه التطبيق من نص معايير جهار، فصل فصل، بتصحيح فوري وسبب من المعيار بعد كل سؤال. والكويزات المشتركة موجودة في الأقسام التلاتة.</p>
      <p style="font-size:12.5px;opacity:.8;margin:6px 0 0">نتايج كل الكويزات في لوحة النتائج.</p></section>
    <div id="qzi"><div class="empty">بجيب الكويزات…</div></div>
    <textarea class="qjfb" id="qzbox" readonly hidden rows="4"></textarea>`;
}
var QZFILES={};
function quizLink(code){ return location.origin+location.pathname+'#/qz/'+String(code||'').toLowerCase(); }
function copyTextTo(msg,btn,boxId){
  let settled=false;
  function done(){ if(settled) return; settled=true; if(!btn) return; if(!btn.dataset.o) btn.dataset.o=btn.textContent; btn.textContent='\u0627\u062a\u0646\u0633\u062e \u2713'; btn.classList.add('ok'); setTimeout(function(){ btn.textContent=btn.dataset.o; btn.classList.remove('ok'); },1600); }
  function reveal(){ var b=boxId&&document.getElementById(boxId); if(!b) return; b.value=msg; b.hidden=false; try{ b.focus(); b.select(); b.setSelectionRange(0,msg.length); }catch(e){} }
  function fallback(){
    if(settled) return;
    try{
      const ta=document.createElement('textarea'); ta.value=msg; ta.setAttribute('readonly','');
      ta.style.position='fixed'; ta.style.top='0'; ta.style.left='0'; ta.style.width='1px'; ta.style.height='1px';
      ta.style.opacity='0'; ta.style.zIndex='-1';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0,msg.length);
      const good=document.execCommand('copy'); document.body.removeChild(ta);
      if(good){ done(); reveal(); return; }
    }catch(e){}
    reveal();
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(msg).then(function(){ done(); reveal(); }).catch(fallback);
    setTimeout(function(){ if(!settled) reveal(); },1200);
  } else fallback();
}
function quizCardCopy(btn){ if(!btn) return; copyTextTo(btn.getAttribute('data-msg')||'',btn,'qzbox'); }
function qzCardPrefix(chapters,ix,trn){
  const c=(chapters&&chapters[ix])||{};
  if(c.diag) return 'تشخيصي · ';
  if(!trn) return '';
  let n=0;
  for(let i=0;i<=ix;i++){ if(!(chapters[i]&&chapters[i].diag)) n++; }
  return arNum(n)+'. ';
}
function fillQuizIndex(){
  const b=document.getElementById('qzi'); if(!b) return;
  fetch('quiz/index.json?v=2&t='+Date.now()).then(r=>r.json()).then(j=>{
    const secs=(j&&j.sections)||[];
    if(!secs.length){ b.innerHTML='<div class="empty">مفيش كويزات لسه.</div>'; return; }
    QZFILES={};
    b.innerHTML=secs.map(function(sec){
      const trn=String(sec.code||'')==='train';
      const cards=((sec.chapters)||[]).map(function(c,ix){
        const code=String(c.code||'').toUpperCase();
        const pfx=qzCardPrefix(sec.chapters,ix,trn);
        QZFILES[code]=c.file||('quiz/'+code.toLowerCase()+'.json');
        const link=quizLink(code);
        const msg=String(c.title||code).replace(/^\u0643\u0648\u064a\u0632\s+/,'')+'\n'+link;
        const lc=esc(code.toLowerCase());
        return `<div class="qzci">
          <a class="qzc" href="#/qz/${lc}">
            <b>${pfx}${esc(c.title||code)}</b>
            <span>${arNum(c.n||20)} سؤال · ${esc(c.sub||'تصحيح فوري وسبب من المعيار')}</span>
            <span class="qzcode" dir="ltr">${esc(code)}</span>
          </a>
          <div class="qzacts"><a class="btn qzgo" href="#/qz/${lc}">فتح</a><button type="button" class="btn alt qcp" data-msg="${esc(msg)}" onclick="quizCardCopy(this)">نسخ</button></div>
        </div>`;
      }).join('');
      const shared=String(sec.code||'')==='train'?'':((j&&j.shared)||[]).map(function(code){
        const key=String(code||'').toUpperCase();
        let qi=-1; QUIZES.forEach(function(q,ix){ if(String(q.k||'').toUpperCase()===key) qi=ix; });
        if(qi<0) return '';
        const qq=QUIZES[qi];
        const msg=quizMsg(qq);
        const lc=esc(key.toLowerCase());
        return `<div class="qzci">
          <a class="qzc qzcx" href="#/qx/${lc}">
            <b>${esc(qq.t)}</b>
            <span>${arNum(qq.n||25)} سؤال · مشترك بين القسمين</span>
            <span class="qzcode" dir="ltr">كود ${esc(qq.code||'')}</span>
          </a>
          <div class="qzacts"><a class="btn qzgo" href="#/qx/${lc}">فتح</a><button type="button" class="btn alt qcp" data-msg="${esc(msg)}" onclick="quizCardCopy(this)">نسخ</button></div>
        </div>`;
      }).join('');
      return `<h2 class="sec">${esc(sec.title||'')}</h2>${sec.note?`<div class="note">${esc(sec.note)}</div>`:''}<div class="qzg">${cards}</div>${shared?`<h3 class="qzs">كويزات مشتركة</h3><div class="qzg">${shared}</div>`:''}`;
    }).join('');
  }).catch(function(){ b.innerHTML='<div class="empty">مش قادر أجيب كويزات المعايير دلوقتي.</div>'; });
}
function qzStoredName(){ try{ localStorage.removeItem('gqname'); }catch(e){} return ''; }
var QXVAL='';
function qzNameValid(v){ return String(v||'').trim().length>0; }
function qxName(v){
  const nm=String(v||'').slice(0,30);
  QXVAL=nm;
  const ok=qzNameValid(nm);
  const eb=document.getElementById('qxnameerr'); if(eb) eb.hidden=ok;
  const bt=document.getElementById('qxopen'); if(bt) bt.disabled=!ok;
}
var QXCONF={};
function qxOpen(code){ const key=String(code||'').toUpperCase(); if(!qzNameValid(QXVAL)) return; QXCONF[key]=true; route(); }
function quizExtPage(code){
  const key=String(code||'').toUpperCase();
  let i=-1; QUIZES.forEach(function(q,ix){ if(String(q.k||'').toUpperCase()===key) i=ix; });
  if(i<0) return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/qz">الكويز</a></div><div class="empty">الكويز ده مش موجود.</div>`;
  const q=QUIZES[i], emb='https://wayground.com/embed/quiz/'+q.id;
  const lc=key.toLowerCase();
  if(!QXCONF[key]){
    const head=`<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/qz">الكويز</a> \u2039 ${esc(q.t)}</div>
    <h2 class="sec qzh">${esc(q.t)} · ${nAr(q.n,'سؤال','سؤال')}</h2>`;
    return head+`<div class="qzcard"><div class="qzstd">اسمك</div><div class="qzq" style="font-size:15px">اكتب اسمك — بيتسجل مع نتيجتك في شيت إدارة سلامة المرضى، ومفيش حد تاني بيشوفه.</div><input class="libq" id="qxname" type="text" maxlength="30" autocomplete="off" placeholder="اكتب اسمك" value="" oninput="qxName(this.value)"><div class="note" id="qxnameerr">اكتب اسمك الأول عشان نفتح الكويز</div></div>
    <div class="actions"><button type="button" class="btn" id="qxopen" onclick="qxOpen('${lc}')" disabled>افتح الكويز</button></div>`;
  }
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/qz">الكويز</a> \u2039 ${esc(q.t)}</div>
    <h2 class="sec qzh">${esc(q.t)} · ${nAr(q.n,'سؤال','سؤال')}</h2>
    <div class="qjoin">
      <div class="qjrow"><span class="qjl">كود الجلسة</span><span class="qjcode" dir="ltr">${esc(q.code||'')}</span></div>
      <div class="qjrow"><span class="qjl">اللينك</span><a class="qjurl" dir="ltr" href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.url)}</a></div>
      ${q.note?`<div class="qjnote">${esc(q.note)}</div>`:''}
      <button type="button" class="btn qjbtn" id="qjc${i}" onclick="quizCopy(${i})">انسخ رسالة للطلبة</button>
      <textarea class="qjfb" id="qjf${i}" readonly hidden rows="4"></textarea>
    </div>
    <div class="qz"><iframe src="${emb}" title="${esc(q.t)}" loading="lazy" allow="fullscreen; autoplay; clipboard-write" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    <div class="actions"><a class="btn alt" href="${emb}" target="_blank" rel="noopener">افتح الكويز في تاب خارجي</a></div>
    <div class="note">اضغط «Play now» جوه الكويز عشان يبدأ. الكويز مستضاف على Wayground ومحتواه من إعداد ${esc(q.by)}.</div>`;
}
function quizRunPage(code){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/quiz">الكويز</a> \u2039 <a href="#/qz">الكويز</a></div>
    <div id="qzr"><div class="empty">بجيب الأسئلة…</div></div>`;
}
var QZTITLES={};
function fillChapterQuiz(){
  const box=document.getElementById('qzch'); if(!box) return;
  const code=String(box.getAttribute('data-ch')||'').toUpperCase(); if(!code) return;
  fetch('quiz/index.json?v=2&t='+Date.now()).then(function(r){ return r.ok?r.json():null; }).then(function(j){
    if(!j) return;
    const has={};
    ((j.sections)||[]).forEach(function(sec){ ((sec.chapters)||[]).forEach(function(c){ has[String(c.code||'').toUpperCase()]=String(c.title||''); }); });
    let key='', ttl='';
    const isUnit=box.getAttribute('data-unit')==='1';
    if(!isUnit && has['H-'+code]){ key='h-'+code.toLowerCase(); ttl=has['H-'+code]; }
    else if(has[code]){ key=code.toLowerCase(); ttl=has[code]; }
    if(!key) return;
    const qm=String(ttl||key).replace(/^\u0643\u0648\u064a\u0632\s+/,'')+'\n'+quizLink(key);
    box.innerHTML='<div class="actions"><a class="btn" href="#/qz/'+esc(key)+'">افتح الكويز</a><button type="button" class="btn alt" data-msg="'+esc(qm)+'" onclick="quizCardCopy(this)">نسخ اللينك</button></div>'
      +'<div class="count">'+esc(ttl)+' — أسئلة من نص معايير جهار بتصحيح فوري.</div>';
  }).catch(function(){});
}
function quizFile(key){
  if(QZFILES[key]) return Promise.resolve(QZFILES[key]);
  return fetch('quiz/index.json?v=2&t='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
    ((j&&j.sections)||[]).forEach(function(sec){
      var trn=String(sec.code||'')==='train';
      ((sec.chapters)||[]).forEach(function(c,ix){
        var _k=String(c.code||'').toUpperCase();
        QZFILES[_k]=c.file||('quiz/'+String(c.code||'').toLowerCase()+'.json');
        if(c.title) QZTITLES[_k]=qzCardPrefix(sec.chapters,ix,trn)+String(c.title);
      });
    });
    return QZFILES[key]||('quiz/units/'+key.toLowerCase()+'.json');
  }).catch(function(){ return 'quiz/units/'+key.toLowerCase()+'.json'; });
}
function fillQuizRun(code){
  const b=document.getElementById('qzr'); if(!b) return;
  const key=String(code||'').toUpperCase();
  quizFile(key).then(function(file){
    return fetch(file+'?v=2&t='+Date.now()).then(function(r){ return r.json(); });
  }).then(function(j){
    const qs=(j&&j.questions)||[];
    if(!qs.length){ b.innerHTML='<div class="empty">مفيش أسئلة في الكويز ده لسه.</div>'; return; }
    let nm=''; try{ localStorage.removeItem('gqname'); }catch(e){}
    QZ={title:(QZTITLES[key]||j.title||('كويز '+code)),code:key,intro:j.intro||'',credit:j.credit||'',qs:qs,i:0,pick:new Array(qs.length).fill(null),name:nm,ok:false,editing:false,axes:(j&&j.axes)||[],diag:!!(j&&j.diagnostic),retry:false};
    const p=qzSavedProg();
    const fu=p?p.pick.findIndex(function(x){ return x===null; }):-1;
    if(p && fu>0){
      b.innerHTML='<h2 class="sec qzh">'+esc(QZ.title)+'</h2>'
        +'<div class="qzcard"><div class="qzstd">فيه محاولة مكمّلة</div>'
        +'<div class="qzq" style="font-size:15px">وقفتِ عند سؤال '+arNum(fu+1)+' من '+arNum(qs.length)+' في الكويز ده.</div>'
        +'<div class="actions"><button type="button" class="btn" onclick="qzResume()">كمّل من سؤال '+arNum(fu+1)+'</button>'
        +'<button type="button" class="btn alt" onclick="qzFresh()">ابدأ من الأول</button></div></div>';
      return;
    }
    if(p && fu<=0) qzClearProg();
    quizRender();
  }).catch(function(){ b.innerHTML='<div class="empty">مش قادر أجيب أسئلة الكويز دلوقتي.</div>'; });
}
function qzRef(q,credit){
  if(q&&q.std) return 'المعيار '+q.std+' · صفحة '+String(q.page||'');
  return String(credit||'');
}
function quizRender(){
  const b=document.getElementById('qzr'); if(!b||!QZ) return;
  const n=QZ.qs.length, k=QZ.i, q=QZ.qs[k], pick=QZ.pick[k], done=pick!==null;
  const bar=Math.round(((k+(done?1:0))/n)*100);
  const nmOk=String(QZ.name||'').trim().length>0;
  const opts=q.opts.map((o,j)=>{
    let cls='qzopt';
    if(done){ if(j===q.a) cls+=' ok'; else if(j===pick) cls+=' no'; else cls+=' dim'; }
    return `<button type="button" class="${cls}" onclick="quizPick(${j})"${(done||(k===0&&!QZ.ok))?' disabled':''}>${esc(o)}</button>`;
  }).join('');
  const fb=done?`<div class="qzfb ${pick===q.a?'good':'bad'}"><b>${pick===q.a?'إجابة صح':'إجابة غلط'}</b><span>${esc(q.why)}</span><span class="qzref">${esc(qzRef(q,QZ.credit))}</span></div>`:'';
  const next=done?`<div class="actions"><button type="button" class="btn" onclick="quizNext()">${k===n-1?'شوف النتيجة':'السؤال اللي بعده'}</button></div>`:'';
  let namebox='';
  if(k===0&&!QZ.ok){
    namebox=`<div class="qzcard"><div class="qzstd">اسمك</div><div class="qzq" style="font-size:15px">اكتب اسمك — بيتسجل مع نتيجتك في شيت إدارة سلامة المرضى، ومفيش حد تاني بيشوفه.</div><input class="libq" id="qzname" type="text" maxlength="30" autocomplete="off" placeholder="اكتب اسمك" value="${esc(QZ.name||'')}" oninput="quizName(this.value)">${nmOk?'':'<div class="note" id="qznameerr">اكتب اسمك الأول عشان نتابع نتيجتك</div>'}</div>`;
  }
  b.innerHTML=`<h2 class="sec qzh">${esc(QZ.title)}</h2>
    <div class="qzmeta"><span>سؤال ${arNum(k+1)} من ${arNum(n)}</span></div>
    <div class="actions qzrow"><button type="button" class="btn alt sbtn" id="qzcopy" onclick="quizCopyThis(this)">نسخ اللينك للطلبة</button><button type="button" class="btn alt sbtn" onclick="shareWa('qz/'+QZ.code.toLowerCase(),QZ.title)">شارك على واتساب</button></div>
    <textarea class="qjfb" id="qzcopybox" readonly hidden rows="4"></textarea>
    ${namebox}
    <div class="qzbar"><i style="width:${bar}%"></i></div>
    <div class="qzcard">
      <div class="qzstd">${esc(qzRef(q,QZ.credit))}</div>
      <div class="qzq">${esc(q.q)}</div>
      <div class="qzopts">${opts}</div>
      ${fb}
    </div>
    ${next}`;
  window.scrollTo({top:0,behavior:'smooth'});
}
function quizCopyThis(btn){
  if(!QZ) return;
  var msg=String(QZ.title||QZ.code).replace(/^\u0643\u0648\u064a\u0632\s+/,'')+'\n'+quizLink(QZ.code);
  copyTextTo(msg,btn,'qzcopybox');
}
function qzProgKey(){ return 'gzprog:'+String((QZ&&QZ.code)||'').toLowerCase(); }
function qzSaveProg(){
  if(!QZ) return;
  try{
    const answered=QZ.pick.filter(function(x){ return x!==null; }).length;
    if(!answered){ localStorage.removeItem(qzProgKey()); return; }
    localStorage.setItem(qzProgKey(), JSON.stringify({i:QZ.i,pick:QZ.pick,name:QZ.name||'',title:QZ.title,ts:Date.now()}));
  }catch(e){}
}
function qzClearProg(){ try{ localStorage.removeItem(qzProgKey()); }catch(e){} }
function qzSavedProg(){
  if(!QZ) return null;
  try{
    const raw=localStorage.getItem(qzProgKey()); if(!raw) return null;
    const p=JSON.parse(raw);
    if(!p||!Array.isArray(p.pick)||p.pick.length!==QZ.qs.length) return null;
    return p;
  }catch(e){ return null; }
}
function qzResume(){
  const p=qzSavedProg(); if(!p||!QZ) return;
  QZ.pick=p.pick.slice();
  const fu=QZ.pick.findIndex(function(x){ return x===null; });
  QZ.i=fu<0?0:fu;
  QZ.name=p.name||''; QZ.ok=String(QZ.name).trim().length>0;
  quizRender();
}
function qzFresh(){
  qzClearProg(); if(!QZ) return;
  QZ.i=0; QZ.pick=QZ.pick.map(function(){ return null; }); QZ.ok=false; quizRender();
}
function qzRetryWrong(){
  if(!QZ) return;
  const wrong=QZ.qs.filter(function(q,i){ return QZ.pick[i]!==q.a; });
  if(!wrong.length) return;
  QZ.qs=wrong; QZ.pick=wrong.map(function(){ return null; }); QZ.i=0;
  QZ.retry=true; QZ.saved=false; QZ.ok=String(QZ.name||'').trim().length>0;
  quizRender();
}
function quizPick(j){ if(!QZ) return; const k=QZ.i; if(QZ.pick[k]!==null) return; QZ.pick[k]=j; qzSaveProg(); quizRender(); }
function quizNext(){ if(!QZ) return; if(QZ.i<QZ.qs.length-1){ QZ.i++; qzSaveProg(); quizRender(); } else quizResult(); }
function qzAxisStats(){
  if(!QZ||!QZ.axes||!QZ.axes.length) return [];
  return QZ.axes.map(function(a){
    let tot=0,ok=0;
    QZ.qs.forEach(function(q,i){ if(String(q.axis||'')===String(a.id)){ tot++; if(QZ.pick[i]===q.a) ok++; } });
    return {id:a.id,label:a.label||a.id,right:ok,total:tot,pct:tot?Math.round(ok/tot*100):0};
  }).filter(function(x){ return x.total>0; });
}
function quizResult(){
  const b=document.getElementById('qzr'); if(!b||!QZ) return;
  const n=QZ.qs.length, right=QZ.qs.filter((q,i)=>QZ.pick[i]===q.a).length;
  const pct=Math.round((right/n)*100);
  const wrong=QZ.qs.map((q,i)=>({q:q,i:i})).filter(x=>QZ.pick[x.i]!==x.q.a);
  const axs=qzAxisStats();
  const axBlock=axs.length?`<h2 class="sec">نتيجتك في كل محور</h2>${axs.map(function(a){
    const weak=a.pct<50;
    return `<div class="qzcard"><div class="qzstd">${esc(a.label)}</div><div class="qzscorebar"><i style="width:${a.pct}%"></i></div><div class="qzq" style="font-size:15px">${arNum(a.right)} من ${arNum(a.total)} · ${arNum(a.pct)}٪${weak?' — محتاج تدريب':''}</div></div>`;
  }).join('')}`:'';
  const list=wrong.length?wrong.map(x=>`<div class="qzwrong"><div class="qzwq">${esc(x.q.q)}</div><div class="qzwa">الإجابة الصح: ${esc(x.q.opts[x.q.a])}</div><div class="qzwhy">${esc(x.q.why)}</div><div class="qzref">${esc(qzRef(x.q,QZ.credit))}</div></div>`).join(''):'<div class="qzallgood">كل الإجابات صح.</div>';
  b.innerHTML=`<div class="qzres">
      <div class="qzscore">${arNum(right)} من ${arNum(n)}</div>
      <div class="qzscorel">${arNum(pct)}٪ صح</div>
      <div class="qzscorebar"><i style="width:${pct}%"></i></div>
    </div>
    <div class="note" id="qzsave"></div>
    ${axBlock}
    <h2 class="sec">اللي غلطت فيه</h2>
    ${list}
    ${wrong.length?`<div class="actions"><button type="button" class="btn" onclick="qzRetryWrong()">أعد الأسئلة الغلط بس (${arNum(wrong.length)})</button></div>`:''}
    <div class="actions"><button type="button" class="btn alt" onclick="quizCert()">شهادة النتيجة (PDF)</button><button type="button" class="btn" onclick="quizRestart()">أعد الكويز</button></div>
    <div class="actions" style="display:flex;flex-direction:row;gap:9px"><a class="btn alt" href="#/qz" style="flex:1">كويزات تانية</a><a class="btn" href="#/lb" style="flex:1">لوحة النتائج</a></div>`;
  qzClearProg();
  if(QZ.retry){ const el=document.getElementById('qzsave'); if(el) el.textContent='جولة تدريب على الأسئلة الغلط بس — النتيجة دي مش بتتسجل في لوحة النتائج.'; }
  else if(!QZ.saved){ QZ.saved=true; quizRecord(right,n); }
  window.scrollTo({top:0,behavior:'smooth'});
}
function quizCertHtml(){
  if(!QZ) return '';
  const n=QZ.qs.length, right=QZ.qs.filter(function(q,i){ return QZ.pick[i]===q.a; }).length;
  const pct=n?Math.round(right/n*100):0;
  const nm=(QZ.name||'').trim()||'—';
  const ttl=QZ.title||('كويز '+QZ.code);
  const d=new Date(); const h=d.getHours();
  const when=arNum(d.getDate())+' '+WQ_MON[d.getMonth()]+' '+arNum(d.getFullYear())+' — '+arNum(h%12||12)+':'+String(d.getMinutes()).padStart(2,'0')+' '+(h<12?'ص':'م');
  return '<div style="font-family:Cairo,Tahoma,Arial,sans-serif;direction:rtl;text-align:center;border:3px double #0f5c6b;border-radius:14px;padding:26px 22px;max-width:760px;margin:0 auto;color:#12232b">'
    +'<div style="font-size:13px;color:#0f5c6b;font-weight:700">جهار في جيبك · إدارة سلامة المرضى — مطروح</div>'
    +'<h1 style="font-size:26px;margin:14px 0 4px;color:#0d3b45">شهادة إتمام كويز</h1>'
    +'<div style="font-size:12px;color:#5d6d85;margin-bottom:18px">معايير جهار GAHAR 2025</div>'
    +'<div style="font-size:14px;margin:10px 0 4px">تشهد هذه الشهادة أن</div>'
    +'<div style="font-size:22px;font-weight:700;color:#0f5c6b;margin:6px 0 14px">'+esc(nm)+'</div>'
    +'<div style="font-size:14px;margin:6px 0">أتمّ/أتمّت كويز</div>'
    +'<div style="font-size:17px;font-weight:700;margin:4px 0 14px">'+esc(ttl)+'</div>'
    +'<div style="display:inline-block;border:1px solid #cfe0e5;border-radius:12px;padding:10px 18px;font-size:15px;background:#f7fbfb">النتيجة: '+arNum(right)+' من '+arNum(n)+' · '+arNum(pct)+'٪</div>'
    +'<div style="font-size:12px;color:#5d6d85;margin-top:16px">'+when+' — بتوقيت القاهرة</div>'
    +'<div style="font-size:11px;color:#7c9199;margin-top:14px">شهادة تدريب داخلية استرشادية، ومش اعتماد رسمي من جهار.</div>'
    +'<div style="font-size:12px;color:#0f5c6b;margin-top:18px;border-top:1px solid #e3e8ea;padding-top:10px">صدقة جارية عن والدى ووالدتى رحمهما الله</div>'
    +'</div>';
}
function quizCert(){
  const html=quizCertHtml(); if(!html) return;
  let root=document.getElementById('printroot');
  if(!root){ root=document.createElement('div'); root.id='printroot'; document.body.appendChild(root); }
  root.innerHTML=html;
  document.body.classList.add('printing');
  try{ window.print(); }catch(e){}
  setTimeout(function(){ document.body.classList.remove('printing'); },800);
}
function quizRestart(){ if(!QZ) return; QZ.i=0; QZ.pick=QZ.pick.map(()=>null); QZ.retry=false; QZ.saved=false; qzClearProg(); quizRender(); }
let SCORES=null;
function scoresEndpoint(){
  if(SCORES!==null) return Promise.resolve(SCORES);
  return fetch('data/scores-endpoint.json?t='+Date.now()).then(function(r){ return r.json(); })
    .then(function(j){ SCORES=(j&&j.url)||''; return SCORES; })
    .catch(function(){ SCORES=''; return ''; });
}
function quizName(v){
  if(!QZ) return;
  QZ.name=String(v||'').slice(0,30);
  const ok=QZ.name.trim().length>0;
  QZ.ok=ok;
  const eb=document.getElementById('qznameerr'); if(eb) eb.hidden=ok;
  if(QZ.i===0&&QZ.pick[0]===null){
    const btns=document.querySelectorAll('.qzopts .qzopt');
    for(let i=0;i<btns.length;i++){ btns[i].disabled=!ok; }
  }
}

function quizRecord(right,n){
  const name=String((QZ&&QZ.name)||'').trim();
  const el=document.getElementById('qzsave');
  if(!name){ if(el) el.textContent='النتيجة ماتسجلتش — مفيش اسم مكتوب. لو عايز تظهر في لوحة النتائج اكتب اسمك قبل ما تبدأ.'; return; }
  scoresEndpoint().then(function(url){
    if(!url){ if(el) el.textContent='النتيجة ماتسجلتش — لوحة النتائج لسه مش متوصلة.'; return; }
    return fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({name:name,code:String(QZ.code||'').toUpperCase(),answers:(QZ.pick||[]).slice(),axes:qzAxisStats()}),redirect:'follow'})
      .then(function(r){ return r.json(); })
      .then(function(j){
        if(!el) return;
        if(j&&j.ok) el.textContent='النتيجة اتسجلت باسم '+name+' — الدرجة عند إدارة التدريب، والصفحة دي بتعرض المتوسط بس.';
        else if(j&&j.error==='too_many_attempts') el.textContent='النتيجة ماتسجلتش — وصلت لحد المحاولات المسموحة لنفس الاسم النهاردة.';
        else el.textContent='النتيجة ماتسجلتش — الخدمة رفضت الطلب.';
      });
  }).catch(function(){ if(el) el.textContent='النتيجة ماتسجلتش — مفيش اتصال.'; });
}
var LB_OPEN=[], LB_VIEW='';
function lbWhen(iso){
  var s=String(iso||''); if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) s+='Z';
  const d=new Date(s); if(!s||isNaN(d.getTime())) return '';
  let h=d.getHours(); const ap=h<12?'ص':'م'; h=h%12||12;
  return arNum(d.getDate()+' '+WQ_MON[d.getMonth()]+' · '+h+':'+String(d.getMinutes()).padStart(2,'0')+' '+ap);
}
function lbNorm(c){ return String(c||'').toUpperCase().replace(/^H-/,'').trim(); }
function lbPaint(code){
  const box=document.getElementById('lbd-'+code); if(!box) return;
  if(!LB_OPEN.includes(code)){ box.innerHTML=''; box.hidden=true; return; }
  box.hidden=false;
  box.innerHTML=`<div class="note">الأرقام التفصيلية (كل محاولة باسمها ودرجتها) مابقتش على الموقع خالص — بتفتح في صفحة محمية بتسجيل دخول جوجل لحساب إدارة التدريب.</div>
    <div class="actions"><a class="btn" href="${esc(LB_VIEW||'stats.html')}" target="_blank" rel="noopener">افتح تفاصيل المحاولات (تسجيل دخول جوجل)</a></div>`;
}
function lbToggle(code){
  const i=LB_OPEN.indexOf(code);
  if(i>-1) LB_OPEN.splice(i,1); else LB_OPEN.push(code);
  lbPaint(code);
}
function leaderboardPage(){
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 <a href="#/qz">الكويز</a> \u2039 لوحة النتائج</div>
    <h2 class="sec">لوحة نتائج الكويزات</h2>
    <div class="note">هنا متوسط الدرجات وعدد المحاولات لكل فصل — دي الحاجة اللي تنفع تتعرض للناس. الأرقام التفصيلية (كل محاولة باسمها ودرجتها) في «إحصائيات التطبيق»، وهي محمية وبتفتح لإدارة التدريب بس.</div>
    <div class="actions"><a class="btn alt" href="stats.html" target="_blank" rel="noopener noreferrer">إحصائيات التطبيق — الأرقام التفصيلية</a></div>
    <div id="lbr"><div class="empty">بجيب النتايج…</div></div>
    <div id="wqsec" hidden></div>`;
}
function fillLeaderboard(){
  fillWayground();
  const b=document.getElementById('lbr'); if(!b) return;
  fetch('data/attempts-view.json?t='+Date.now()).then(function(r){ return r.ok?r.json():null; })
    .then(function(j){ LB_VIEW=(j&&j.url)||''; }).catch(function(){ LB_VIEW=''; })
    .then(function(){ lbLoadSummaries(b); });
}
function lbLoadSummaries(b){
  scoresEndpoint().then(function(url){
    if(!url){ b.innerHTML='<div class="empty">لوحة النتائج لسه مش متوصلة بالخدمة. أول ما تتوصل هتظهر هنا.</div>'; return; }
    return fetch(url+(url.indexOf('?')>-1?'&':'?')+'t='+Date.now()).then(function(r){ return r.json(); }).then(function(j){
      const list=(j&&j.chapters)||[];
      if(!list.length){ b.innerHTML='<div class="empty">مفيش نتايج مسجلة لسه.</div>'; return; }
      b.innerHTML=list.map(function(c){
        return `<div class="ipcard"><h3><span class="vcode">${esc(c.code)}</span> ${esc(c.title||'')}</h3>
          <div class="ipdate">متوسط الدرجة ${esc(String(c.avg))} من ${arNum(c.n)} · ${arNum(c.count)} محاولة</div>
          <div class="actions"><button type="button" class="btn alt sbtn" onclick="lbToggle('${esc(c.code)}')">التفاصيل</button></div>
          <div id="lbd-${esc(c.code)}" hidden></div></div>`;
      }).join('');
    });
  }).catch(function(){ b.innerHTML='<div class="empty">مش قادر أجيب النتايج دلوقتي.</div>'; });
}

const WQ_MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function wqWhen(iso){
  const d=new Date(iso); if(!iso||isNaN(d.getTime())) return '';
  let h=d.getHours(); const ap=h<12?'ص':'م'; h=h%12||12;
  const mm=String(d.getMinutes()).padStart(2,'0');
  return arNum(d.getDate()+' '+WQ_MON[d.getMonth()]+' · '+h+':'+mm+' '+ap);
}
function fillWayground(){
  const box=document.getElementById('wqsec'); if(!box) return;
  fetch('data/wayground.json?t='+Date.now()).then(function(r){ return r.ok?r.json():null; }).then(function(j){
    const list=(j&&j.quizzes)||[];
    if(!list.length) return;
    const when=wqWhen(j&&j.updated);
    box.innerHTML='<h2 class="sec">كويزات Wayground</h2>'+
      (when?'<div class="note">آخر تحديث: '+esc(when)+'</div>':'')+
      '<div class="note">كويزات Wayground مالهاش تفاصيل بالأسماء — Wayground بيرجّع أعداد ومتوسطات بس، فالمتاح هنا عدد المشاركين وعدد الأسئلة ومتوسط الدقة، ومفيش أسماء ولا درجات فردية.</div>'+
      list.map(function(q){
        const bits=[];
        if(typeof q.participants==='number') bits.push(arNum(q.participants)+' مشارك');
        if(typeof q.questions==='number') bits.push(arNum(q.questions)+' سؤال');
        if(typeof q.avg==='number') bits.push('متوسط دقة '+arNum(q.avg)+'٪');
        return '<div class="ipcard"><h3>'+esc(q.title||q.k||'')+'</h3>'+
          (bits.length?'<div class="ipdate">'+esc(bits.join(' · '))+'</div>':'')+
          '<div class="ipdate">كود الدخول <span class="vcode">'+esc(q.code||'')+'</span></div>'+
          '<div class="actions"><a class="btn" href="'+esc(q.url||'')+'" target="_blank" rel="noopener">افتح الكويز</a></div></div>';
      }).join('')+
      '<div class="count">أرقام Wayground بتتحدث لما نطلبها</div>';
    box.hidden=false;
  }).catch(function(){});
}

const LIBBOOKS=[
 {hash:'#/lib/all',label:'كل كتب جهار 2025',sub:'الكتب الأربعة مع بعض في صفحة واحدة'},
 {hash:'#/b/ph/1',label:'دليل الاعتماد المبدئي - المستشفيات',sub:'177 صفحة · النسخة العربية الرسمية 2025'},
 {hash:'#/b/pu/5',label:'دليل الاعتماد المبدئي - الرعاية الأولية',sub:'123 صفحة · النسخة العربية الرسمية 2025'},
 {hash:'#/b/u/1',label:'دليل معايير الرعاية الأولية 2025',sub:'357 صفحة'},
 {hash:'#/b/h/1',label:'دليل معايير المستشفيات 2025',sub:'406 صفحة'}
];
function libraryPage(showAll){
  const items=LIBBOOKS.map(b=>`<button class="lbi" type="button" data-h="${esc(b.hash)}"><b>${esc(b.label)}</b><span>${esc(b.sub)}</span></button>`).join('');
  const cards=`<div class="card"><h2 class="sec">الكتب الأربعة</h2><div class="btiles">${BOOKS.map(b=>bookCard(b.key)).join('')}</div></div>`;
  return `<div class="crumb"><a href="#/">الرئيسية</a> \u2039 مكتبة معايير GAHAR</div>
    <section class="hero libhero">
      <h1>مكتبة معايير GAHAR</h1>
      <div class="libselwrap">
        <button class="libsel" id="libsel" type="button" aria-expanded="false"><span>اختار كتاباً من القائمة</span><i>\u25be</i></button>
        <div class="libmenu" id="libmenu" hidden>${items}</div>
      </div>
      <input class="libq" id="lq" type="search" placeholder="بحث بالكلمة أو بالكود" autocomplete="off">
      <p class="libhint">اختار كتاباً من القائمة بالأعلى، أو ابحث بالكود أو الكلمة في كل المعايير.</p>
    </section>
    ${cards}`;
}
function libInit(){
  const sel=document.getElementById('libsel'), menu=document.getElementById('libmenu'), q=document.getElementById('lq');
  if(sel&&menu){
    sel.addEventListener('click',function(){ menu.hidden=!menu.hidden; sel.setAttribute('aria-expanded',String(!menu.hidden)); });
    menu.addEventListener('click',function(e){
      const b=e.target.closest?e.target.closest('.lbi'):null;
      if(b){ location.hash=b.getAttribute('data-h'); }
    });
  }
  if(q){
    q.addEventListener('input',function(){
      const hq=document.getElementById('q');
      if(hq){ hq.value=q.value; hq.dispatchEvent(new Event('input',{bubbles:true})); }
    });
  }
}
function route(){
  try{ localStorage.removeItem('gqname'); }catch(e){}
  const hash=location.hash;
  const h=hash.replace(/^#\/?/,'');
  const [a,b,c]=h.split('/');
  if(a==='c'&&b==='IRS'){ location.replace('#/c/OVR'); return; }
  if(a==='c'&&b==='REF'){ location.replace('#/lib'); return; }
  let html;
  if(a==='c'&&b){ html=chapter(b); setTimeout(function(){ try{ fillChapterQuiz(); }catch(e){} },0); }
  else if(a==='s'&&b) html=standard(b);
  else if(a==='m'&&b){ const ap=DATA.standards.find(x=>x.ch==='APP'&&String(x.n)===String(b)); html=ap?standard(ap.code):`<div class="empty">الملحق غير موجود</div>`; }
  else if(a==='pol'&&b) html=policyPage(b);
  else if(a==='v') html=(b==='c'&&c)?videoChapter(c):videosPage();
  else if(a==='u'){ html=(b==='c'&&c==='GSR')?unitGsrPage():((b==='c'&&c)?unitChapter(c):((b==='s'&&c)?unitPage(c):(b?unitPage(b):unitsPage()))); if(b==='c'&&c&&c!=='GSR') setTimeout(function(){ try{ fillChapterQuiz(); }catch(e){} },0); }
  else if(a==='b'&&b&&c) html=bookPage(b,c);
  else if(a==='lib') html=libraryPage(b==='all');
  else if(a==='cov') html=coverage();
  else if(a==='new') html=newPage();
  else if(a==='frm'&&b) html=mrSubPage(b);
  else if(a==='frm') html=formsPage();
  else if(a==='ip') html=ipPage();
  else if(a==='more'){ html=morePage(); setTimeout(function(){ try{ fillMeta(); }catch(e){} try{ fillStatsBtn(); }catch(e){} },0); }
  else if(a==='rm') html=rmPage();
  else if(a==='lec') html=(b==='h'||b==='u')?lecturesSide(b):((b==='v'&&c)?lecPdfPage(c):lecturesPage());
  else if(a==='mr'&&b==='pdf'&&c) html=mrPdfPage(c);
  else if(a==='mr'&&b==='p'&&c) html=guidePage(c);
  else if(a==='mr'&&b==='p') html=guideIndex();
  else if(a==='mr') html=mrPage();
  else if(a==='f'&&b){ html=previewPage(b,c); setTimeout(function(){ try{ offlineVideoInit(); }catch(e){} },0); }
  else if(a==='p'&&b) html=handoutPage(b);
  else if(a==='map') html=mapPage();
  else if(a==='h') html=home();
  else if(a==='quiz'){ location.replace('#/qz'); return; }
  else if(a==='qx'&&b) html=quizExtPage(b);
  else if(a==='qz'&&b) html=quizRunPage(b);
  else if(a==='qz') html=quizIndexPage();
  else if(a==='lb') html=leaderboardPage();
  else html=start();
  if(h && a!=='quiz') remember(a,h);
  $('#app').innerHTML=html;
  try{ fillPdfViews(); }catch(e){}
  document.body.classList.toggle('pv', (a==='f'&&!!b)||(a==='mr'&&b==='pdf'&&!!c));
  document.body.classList.toggle('mrw', a==='mr');
  document.body.classList.toggle('libw', a==='lib');
  if(a==='lib') libInit();
  if(a==='qz'&&b) fillQuizRun(b);
  else if(a==='qz') fillQuizIndex();
  else if(a==='lb') fillLeaderboard();
  if(a==='frm'&&b) loadSub(b);
  if(a==='ip') fillIP();
  if(a==='rm') fillRM();
  if(a==='lec') fillLec((b==='h'||b==='u')?b:'');
  if(a==='lec'&&b==='v'&&c) fillLecPdf(c);
  if((a==='v'&&!b)||(a==='u'&&!b)) fillIntroVids();
  if(a==='mr'&&!b) mrVideoInit();
  if(a==='mr'&&b==='p'&&c) fillGuidePage(c);
  else if(a==='mr'&&b==='p') fillGuideIndex();
  else if(a==='mr') fillMrLists();
  const cur = a==='lec' ? 'lec' : a==='v' ? 'vid' : (a==='u' ? 'unit' : (a==='' ? 'home' : (a==='cov' ? 'cov' : ((a==='frm'||a==='f') ? 'frm' : ((a==='mr'||a==='ip'||a==='rm') ? a : (a==='more' ? 'more' : 'std'))))));
  document.querySelectorAll('nav.tabs a').forEach(el=>el.classList.toggle('on', el.getAttribute('data-k')===cur));
  const q=$('#q'); if(q&&q.value) q.value='';
  if(hash!==lastHash){ window.scrollTo({top:0}); lastHash=hash; }
}
boot();
if('serviceWorker' in navigator){ navigator.serviceWorker.register('sw.js').catch(()=>{}); }
/* ---------- PWA install ---------- */
let BIP=null, INSTALLED=false;
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); BIP=e; paintInstall(); });
window.addEventListener('appinstalled',()=>{ INSTALLED=true; hideInstall(); });
function isStandalone(){ return (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true; }
function isIOS(){ return /iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1); }
function instSeen(){ try{ return localStorage.getItem('ginst')||''; }catch(e){ return ''; } }
function setInst(v){ try{ localStorage.setItem('ginst',v); }catch(e){} }
function hideInstall(){ const el=document.getElementById('instbar'); if(el) el.remove(); }
function paintInstall(){
  if(isStandalone()||INSTALLED||instSeen()==='off'){ hideInstall(); return; }
  const ios=isIOS();
  if(!BIP && !ios){ hideInstall(); return; }
  let el=document.getElementById('instbar');
  if(!el){ el=document.createElement('div'); el.id='instbar'; el.className='instbar'; document.body.appendChild(el); }
  el.innerHTML='<div class="ib-in"><div class="ib-tx"><b>ثبّت التطبيق على الموبايل</b>'
    +'<span>'+(ios?'آيفون: زرار «مشاركة» ← «إضافة إلى الشاشة الرئيسية».<br><em>iPhone: Share → Add to Home Screen</em>':'يفتح من الأيقونة زي أي تطبيق، ويشتغل من غير نت بعد أول مرة.')+'</span></div>'
    +(BIP?'<button class="ib-btn" onclick="doInstall()">تثبيت التطبيق</button>':'')
    +'<button class="ib-x" onclick="closeInstall()" aria-label="إغلاق">\u00d7</button></div>';
  if(instSeen()!=='on') setInst('on');
}
function doInstall(){ if(!BIP) return; BIP.prompt(); BIP.userChoice.then(()=>{ BIP=null; hideInstall(); }); }
function closeInstall(){ setInst('off'); hideInstall(); }
setTimeout(paintInstall,1500);

refreshDL().then(()=>{ if(DLSET.size) route(); });
try{ (window.requestIdleCallback||function(f){setTimeout(f,1200);})(()=>{ try{ buildSearch(); }catch(e){} }); }catch(e){}

/* ===== شريط التحديث داخل التطبيق ===== */
(function(){
  var bar=document.getElementById('updbar'); if(!bar) return;
  var snoozed=false;
  try{ if(sessionStorage.getItem('gupd')==='off') snoozed=true; }catch(e){}
  function show(){ bar.hidden=false; }
  function hide(){ bar.hidden=true; }
  function check(){
    if(snoozed) return;
    fetch('version.js?cb='+Date.now(),{cache:'no-store'}).then(function(r){return r.text();}).then(function(t){
      var m=/GAHAR_VERSION='([^']+)'/.exec(t);
      var cur=window.GAHAR_VERSION||'';
      if(m && cur && m[1]!==cur) show();
    }).catch(function(){});
  }
  var now=document.getElementById('upd-now'), later=document.getElementById('upd-later');
  if(now) now.addEventListener('click',function(){
    try{ if(navigator.serviceWorker&&navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({t:'update'}); }catch(e){}
    location.replace(location.pathname+'?u='+Date.now()+location.hash);
  });
  if(later) later.addEventListener('click',function(){ snoozed=true; hide(); try{sessionStorage.setItem('gupd','off');}catch(e){} });
  window.__gaharCheckUpdate=check;
  setTimeout(check,2500); setInterval(check,60000);
  document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') check(); });
})();

/* ===== 2026-12-09: زر الخروج ===== */
(function(){
  var b=document.getElementById('exbtn'); if(!b) return;
  var tip=null, tt=null, depth=0;
  window.addEventListener('hashchange', function(){ depth++; });
  function isStandalone(){
    try{ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone===true; }
    catch(e){ return false; }
  }
  function showTip(html){
    if(!tip){ tip=document.createElement('div'); tip.className='exittip'; document.body.appendChild(tip); }
    tip.innerHTML=html; tip.style.display='block';
    clearTimeout(tt); tt=setTimeout(function(){ tip.style.display='none'; }, 6500);
  }
  b.addEventListener('click', function(){
    /* 1) أي طبقة مفتوحة تتقفل الأول */
    var t=document.querySelector('.exittip');
    if(t && t.style.display!=='none'){ t.style.display='none'; return; }
    var q=document.getElementById('q'); if(q && q.value){ q.value=''; q.blur(); }
    /* 2) مش في البداية → ارجع لشاشة البداية */
    var h=location.hash||'';
    if(h && h!=='#/' && h!=='#'){ location.hash='#/'; try{ window.scrollTo(0,0); }catch(e){} return; }
    /* 3) إحنا في الشاشة الرئيسية → اطلع من التطبيق نفسه */
    try{ window.close(); }catch(e){}
    setTimeout(function(){
      if(document.hidden || window.closed) return;
      var ref=''; try{ ref=document.referrer||''; }catch(e){}
      /* لو التطبيق اتفتح من لينك في موقع/تطبيق تاني، نرجع له */
      if(ref && ref.indexOf(location.origin)!==0){ location.replace(ref); return; }
      /* وإلا نرجع لآخر صفحة قبل التطبيق في نفس التاب (لو موجودة) */
      if(depth>0){ try{ history.go(-(depth+1)); }catch(e){} }
      else if(history.length>1){ try{ history.go(-history.length); }catch(e){} }
      setTimeout(function(){
        if(document.hidden || window.closed) return;
        if(isStandalone()){
          showTip('<b>لإغلاق التطبيق:</b> اسحب لفوق من آخر الشاشة أو اضغط زرار الهوم، أو اقفله من التطبيقات المفتوحة.');
          return;
        }
        showTip('<b>مفيش صفحة قبل التطبيق:</b> اقفل التاب من المتصفح (زرار ×) أو ارجع بزر الرجوع.');
      }, 550);
    }, 250);
  });
})();

/* ===== 2026-12-09: عدّاد زيارات وأقسام (مفيش كوكيز ولا معرّف للزائر) ===== */
(function(){
  var NS='gahar-dina-2028', QK='gq', GK='gg';
  /* 2026-12-25: فتحات الإدارة (الوكيل/دينا في التحقق) مش بتتحسب — علامة ?internal=1 بتتثبت */
  var INT_KEY='gh-int';
  var INTERNAL=(function(){
    try{
      var src=String(location.search||'')+'&'+String(location.hash||'');
      if(/[?&]internal=1(&|$)/.test(src)){ localStorage.setItem(INT_KEY,'1'); return true; }
      if(localStorage.getItem(INT_KEY)==='1') return true;
    }catch(e){}
    return false;
  })();
  var GOV={'القاهرة':'cairo','الجيزة':'giza','الإسكندرية':'alex','الاسكندرية':'alex','الدقهلية':'dakahlia','الشرقية':'sharqia','المنوفية':'monufia','القليوبية':'qalyubia','البحيرة':'beheira','الغربية':'gharbia','بورسعيد':'portsaid','دمياط':'damietta','الإسماعيلية':'ismailia','السويس':'suez','كفر الشيخ':'kafrelsheikh','الفيوم':'fayoum','بني سويف':'benisuef','المنيا':'minya','أسيوط':'assiut','اسيوط':'assiut','سوهاج':'sohag','قنا':'qena','الأقصر':'luxor','أسوان':'aswan','البحر الأحمر':'redsea','الوادي الجديد':'newvalley','مطروح':'matrouh','شمال سيناء':'northsinai','جنوب سيناء':'southsinai'};
  function send(k){
    if(!k) return;
    if(INTERNAL) return;
    if(navigator.onLine===false){ queue(k); return; }
    try{
      fetch('https://abacus.jasoncameron.dev/hit/'+NS+'/'+encodeURIComponent(k),
            {cache:'no-store',keepalive:true,referrerPolicy:'no-referrer'})
        .then(function(r){ if(!r.ok) queue(k); })
        .catch(function(){ queue(k); });
    }catch(e){ queue(k); }
  }
  function queue(k){
    try{
      var a=JSON.parse(localStorage.getItem(QK)||'[]');
      if(a.length<25){ a.push(k); localStorage.setItem(QK,JSON.stringify(a)); }
    }catch(e){}
  }
  function flush(){
    try{
      var a=JSON.parse(localStorage.getItem(QK)||'[]');
      if(!a.length) return;
      localStorage.removeItem(QK);
      for(var i=0;i<a.length;i++) send(a[i]);
    }catch(e){}
  }
  function keyFor(){
    var h=(location.hash||'').replace(/^#\/?/,''), p=h.split('/').filter(Boolean);
    if(!p.length) return 'home';
    var a=p[0];
    if(a==='b'&&p[1]) return 'b-'+p[1];
    if(a==='f') return 'form';
    if(a==='p'||a==='u'&&p[1]==='s') return 'std';
    if(a==='lib') return 'lib';
    if(a==='qz') return p[1] ? 'qz-'+String(p[1]).toLowerCase() : 'quiz';
    var m={'h':'hosp','u':'phc','v':'videos','units':'units','frm':'forms','mr':'medrec','ip':'interpret','rm':'risk','s2':'series','quiz':'quiz','more':'more'};
    return m[a]||'home';
  }
  function device(){ return (window.matchMedia&&matchMedia('(max-width:820px)').matches)?'d-m':'d-d'; }
  function geo(){
    var g=''; try{ g=sessionStorage.getItem(GK)||''; }catch(e){}
    if(g){ send(g); return; }
    var bg=''; try{ bg=localStorage.getItem('gloc')||''; }catch(e){}
    if(bg){ try{ sessionStorage.setItem(GK,'g-'+bg); }catch(e){} send('g-'+bg); return; }
    /* مفيش أي استعلام جغرافي تلقائي: المحافظة بتتسجل بس لما المستخدم يوافق على الموقع من الكارت. */
  }
  var GOVEN={'cairo':'cairo','giza':'giza','alexandria':'alex','alex':'alex','dakahlia':'dakahlia','daqahlia':'dakahlia','sharqia':'sharqia','sharkia':'sharqia','monufia':'monufia','menoufia':'monufia','qalyubia':'qalyubia','kalyoubia':'qalyubia','beheira':'beheira','behira':'beheira','gharbia':'gharbia','gharbiya':'gharbia','port said':'portsaid','portsaid':'portsaid','damietta':'damietta','ismailia':'ismailia','suez':'suez','kafr el sheikh':'kafrelsheikh','kafr el-sheikh':'kafrelsheikh','kafrelsheikh':'kafrelsheikh','fayoum':'fayoum','faiyum':'fayoum','beni suef':'benisuef','benisuef':'benisuef','minya':'minya','menia':'minya','assiut':'assiut','asyut':'assiut','sohag':'sohag','suhag':'sohag','qena':'qena','kena':'qena','luxor':'luxor','aswan':'aswan','red sea':'redsea','new valley':'newvalley','matrouh':'matrouh','marsa matrouh':'matrouh','north sinai':'northsinai','south sinai':'southsinai'};
  function nrm(t){
    return String(t||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/\u0629/g,'\u0647').replace(/\u0649/g,'\u064A')
      .replace(/^\s*\u0645\u062D\u0627\u0641\u0638[\u0647\u0629]?\s*/,'').replace(/\s+/g,' ').trim().toLowerCase();
  }
  var GVN={}; for(var _gk in GOV){ GVN[nrm(_gk)]=GOV[_gk]; }
  function resolveGov(name){
    var n=String(name||'').trim(); if(!n) return '';
    if(GOV[n]) return GOV[n];
    var nn=nrm(n); if(GVN[nn]) return GVN[nn];
    if(GOVEN[nn]) return GOVEN[nn];
    return '';
  }
  /* طلب إذن الموقع من المتصفح: بيترجع {ok:true, gov} أو {ok:false, reason}.
     مابيتنادى تلقائياً — الواجهة (الكارت) هي اللي بتناديه. مابيتخزنش إحداثيات، المحافظة بس. */
  function askGeo(){
    return new Promise(function(res){
      if(!navigator.geolocation){ res({ok:false,reason:'unsupported'}); return; }
      navigator.geolocation.getCurrentPosition(function(p){
        var la=p.coords.latitude, lo=p.coords.longitude;
        fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+la+'&longitude='+lo+'&localityLanguage=ar',{cache:'no-store',referrerPolicy:'no-referrer'})
          .then(function(r){ return r.json(); })
          .then(function(d){
            var sub=(d&&d.principalSubdivision)||'', cc=(d&&d.countryCode)||'';
            var g=resolveGov(sub);
            if(!g){ res({ok:false,reason:'nomatch',key:cc?('g-'+cc.toLowerCase()):'g-other'}); return; }
            try{ localStorage.setItem('gloc',g); sessionStorage.setItem(GK,'g-'+g); }catch(e){}
            send('g-'+g); res({ok:true,gov:g});
          })
          .catch(function(){ res({ok:false,reason:'net'}); });
      },function(err){ res({ok:false,reason:'denied',code:(err&&err.code)||0}); },
      {enableHighAccuracy:false,timeout:8000,maximumAge:600000});
    });
  }
  window.__gaharGeoAsk=askGeo;
  window.__gaharResolveGov=resolveGov;

  function boot(){
    var d=new Date(), ds=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
    flush(); send('visits'); send('dd-'+ds); send(device()); geo(); send(keyFor());
    var last=keyFor();
    window.addEventListener('hashchange',function(){
      var k=keyFor(); if(k===last) return; last=k; send(k);
    });
  }
  if(document.readyState==='complete') setTimeout(boot,1200);
  else window.addEventListener('load',function(){ setTimeout(boot,1200); });
  window.addEventListener('online',flush);
})();

/* محتوى/تاريخ آخر تحديث في الفوتر وصفحة المزيد */
(function(){
  function go(){ try{ fillMeta(); }catch(e){} }
  if(document.readyState==='complete'||document.readyState==='interactive') setTimeout(go,700);
  else window.addEventListener('DOMContentLoaded',function(){ setTimeout(go,700); });
})();
