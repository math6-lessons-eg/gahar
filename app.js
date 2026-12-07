const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/\s+/g,' ').trim();

let DATA=null, VIDS={}, BY={}, CH={}, UNITS=[];
const CHANNEL=["PYNc0LNeKC4", "AKHXQUohaE8", "7fPFu1xmA-M", "pE-eXHqf4Ps", "mum8jrcXL8k", "mqJNWA_dPuM", "JYJ__SE4rAc", "KlDi-XmXRgI", "m9aAbtLS22o", "PwCkP1Evuc4", "Pp5FohIVaPo", "Ym9n7On7OIk"];

async function boot(){
  const V='12';
  DATA=await (await fetch('data.json?v='+V)).json();
  try{ VIDS=await (await fetch('videos.json?v='+V)).json(); }catch(e){ VIDS={}; }
  const mapAssets=(assets)=>{(assets||[]).forEach(a=>{
    const m=/^GAHAR-EP(\d+)-(.+?)\.mp4$/i.exec(a.name||'');
    if(!m) return;
    const ep=+m[1];
    m[2].split('-').forEach(tok=>{
      const c=/^([A-Z]{3})(\d{2})$/i.exec(tok);
      if(c){ const code=c[1].toUpperCase()+'.'+c[2]; if(!VIDS[code]) VIDS[code]={ep:ep,url:a.url,title:''}; }
    });
  })};
  let cached=null;
  try{ const c=JSON.parse(localStorage.getItem('gv')||'null'); if(c&&Array.isArray(c.a)&&c.a.length) cached=c.a; }catch(e){}
  if(cached) mapAssets(cached);
  (async()=>{
    try{
      let assets=[];
      for(let page=1;page<=3;page++){
        const r=await fetch('https://api.github.com/repos/math6-lessons-eg/gahar/releases/472340408/assets?per_page=100&page='+page);
        const j=await r.json();
        const batch=(j.assets||j||[]).map(a=>({name:a.name,url:a.browser_download_url}));
        assets=assets.concat(batch);
        if(batch.length<100) break;
      }
      if(!assets.length) return;
      try{ localStorage.setItem('gv',JSON.stringify({t:Date.now(),a:assets})); }catch(e){}
      const before=Object.keys(VIDS).length;
      mapAssets(assets);
      const now=Object.keys(VIDS).length;
      const v=document.querySelector('video');
      if(now!==before && !(v&&!v.paused)) route();
    }catch(e){}
  })();
  loadUnits();
  DATA.standards.forEach(s=>{ BY[s.code+(s.frm?'-frm':'')]=s; s.norm=norm(s.code+' '+s.ar+' '+s.pname+' '+s.text); });
  DATA.chapters.forEach(c=>CH[c.code]=c);
  window.addEventListener('hashchange',route);
  $('#q').addEventListener('input',()=>{ const v=$('#q').value.trim(); if(v) renderSearch(v); else route(); });
  route();
}



const UNITCH=['IPC','OGM','CAI','WFM'];
function parseUnit(name){
  let m=/([A-Z]{3})[.](\d{2})/.exec(name);
  if(!m) m=/-([A-Z]{3})(\d{2})[-.]/.exec(name);
  if(m) return {ch:m[1].toUpperCase(), num:+m[2]};
  let i=/([A-Z]{3})-(?:Chapter-)?Intro/i.exec(name);
  if(!i) i=/GAHAR-PHC-([A-Z]{3})/i.exec(name);
  if(i) return {ch:i[1].toUpperCase(), num:null};
  return null;
}

function loadUnits(){
  const map=(assets)=>{let changed=false;(assets||[]).forEach(a=>{
    const p=parseUnit(a.name||'');
    if(!p) return;
    const key=p.ch+(p.num!==null?'.'+String(p.num).padStart(2,'0'):'');
    const ex=UNITS.find(u=>u.key===key);
    if(ex){ if(ex.url!==a.url||ex.file!==a.name){ ex.url=a.url; ex.file=a.name; changed=true; } return; }
    UNITS.push({key:key,ch:p.ch,num:p.num,file:a.name,url:a.url}); changed=true;
  }); return changed;};
  let cached=null;
  try{ const c=JSON.parse(localStorage.getItem('gu')||'null'); if(c&&Array.isArray(c.a)&&c.a.length) cached=c; }catch(e){}
  if(cached) map(cached.a);
  (async()=>{
    try{
      const r=await fetch('https://api.github.com/repos/math6-lessons-eg/gahar/releases/tags/units');
      if(!r.ok) return;
      const rel=await r.json();
      let assets=[];
      for(let page=1;page<=3;page++){
        const rr=await fetch('https://api.github.com/repos/math6-lessons-eg/gahar/releases/'+rel.id+'/assets?per_page=100&page='+page);
        const jj=await rr.json();
        const batch=(jj.assets||jj||[]).map(a=>({name:a.name,url:a.browser_download_url}));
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

function unitTitle(u){
  if(u.num===null) return 'مقدمة الفصل — '+(CH[u.ch]?CH[u.ch].ar:u.ch);
  const s=BY[u.key];
  return s? s.ar : 'فيديو '+u.key;
}

function unitsPage(){
  const chs=[...new Set(UNITS.map(u=>u.ch))].sort((a,b)=>{
    const ia=UNITCH.indexOf(a), ib=UNITCH.indexOf(b);
    return ((ia<0?99:ia)-(ib<0?99:ib)) || a.localeCompare(b);
  });
  const cards=chs.map(ch=>{
    const us=UNITS.filter(u=>u.ch===ch).sort((a,b)=>(a.num===null?-1:b.num===null?1:a.num-b.num));
    const std=us.filter(u=>u.num!==null).length;
    return `<a class="uchap" href="#/u/c/${ch}">
      <span class="uthumb"><video muted playsinline preload="metadata" src="${esc(us[0].url)}#t=1.5"></video></span>
      <span class="ut"><b><span class="ich sm">${chapIcon(ch)}</span>${esc(ch)} — ${esc(CH[ch]?CH[ch].ar:'')}</b>
        <span class="uk">${us.length} فيديو${std?' · '+std+' معيار':''}</span></span>
      <span class="uch">‹</span></a>`;
  }).join('');
  return `<div class="crumb"><a href="#/">الرئيسية</a> ‹ فيديوهات الوحدات</div>
    <section class="hero"><h1>فيديوهات الوحدات</h1>
      <p>دينا عادل مسؤول التدريب بإدارة سلامة المرضى</p></section>
    <div class="ulist">${cards||'<div class="empty">الفيديوهات بتترفع دلوقتي، استنى شوية.</div>'}</div>`;
}

function unitChapter(ch){
  const us=UNITS.filter(u=>u.ch===ch).sort((a,b)=>(a.num===null?-1:b.num===null?1:a.num-b.num));
  if(!us.length) return `<div class="empty">مفيش فيديوهات في الشابتر ده.</div>`;
  const rows=us.map(u=>`<a class="row" href="#/u/${u.key}">
      <span class="code">${u.num===null?'مدخل':esc(u.key)}</span>
      <span class="tt">${esc(unitTitle(u))}
        <span class="tags"><span class="tag v">فيديو</span></span>
      </span></a>`).join('');
  return `<div class="crumb"><a href="#/">الرئيسية</a> ‹ <a href="#/u">فيديوهات الوحدات</a> ‹ ${esc(ch)}</div>
    <section class="hero"><h1><span class="hich">${chapIcon(ch)}</span>${esc(ch)} — ${esc(CH[ch]?CH[ch].ar:'')}</h1>
      <p>${us.length} فيديو · دينا عادل مسؤول التدريب بإدارة سلامة المرضى</p></section>
    <div class="list">${rows}</div>`;
}

function unitPage(key){
  const u=UNITS.find(x=>x.key===key);
  if(!u) return `<div class="empty">الفيديو غير موجود</div>`;
  const s=BY[key];
  return `<div class="crumb"><a href="#/">الرئيسية</a> ‹ <a href="#/u">فيديوهات الوحدات</a> ‹ <a href="#/u/c/${esc(u.ch)}">${esc(u.ch)}</a></div>
    <section class="hero"><h1><span class="hich">${chapIcon(u.ch)}</span>${esc(unitTitle(u))}</h1><p>${esc(u.key)} · فيديو وحدة تدريبية</p></section>
    <div class="vid"><video controls playsinline preload="metadata" src="${esc(u.url)}"></video></div>
    <div class="count">دينا عادل مسؤول التدريب بإدارة سلامة المرضى</div>
    ${s?`<div class="list"><a class="row" href="#/s/${s.code}"><span class="code">${s.code}</span><span class="tt">${esc(s.ar)}<span class="tags"><span class="tag p">سياسة استرشادية</span></span></span></a></div>`:''}`;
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
APC:'<rect x="9" y="5" width="26" height="29" rx="3" fill="#fff" stroke="#0e5566" stroke-width="2.6"/><path d="M14 12h11M14 18h16M14 24h9" stroke="#17909f" stroke-width="2.6" stroke-linecap="round"/><circle cx="31" cy="32" r="7" fill="#dcae37"/><circle cx="31" cy="32" r="2.7" fill="#fff"/><path d="M27.4 38.2l-1.9 6 4-1.9 3.4 1.9-1.6-6" fill="#17909f"/>',
PCC:'<circle cx="24" cy="12.5" r="6.6" fill="#0e5566"/><path d="M9 41c0-7.4 6.7-12.4 15-12.4S39 33.6 39 41z" fill="#17909f"/><path d="M24 34.5c-4.6-3.3-7.7-5.5-7.7-9.1a4.3 4.3 0 0 1 7.7-2.5 4.3 4.3 0 0 1 7.7 2.5c0 3.6-3.1 5.8-7.7 9.1z" fill="#dcae37"/>',
ACT:'<path d="M11 24a13 13 0 0 1 22.4-8.9" fill="none" stroke="#17909f" stroke-width="4.2" stroke-linecap="round"/><path d="M37 24a13 13 0 0 1-22.4 8.9" fill="none" stroke="#0e5566" stroke-width="4.2" stroke-linecap="round"/><path d="M31.5 8.5l5.4 7.6-8.6 1.4z" fill="#dcae37"/><path d="M16.5 39.5l-5.4-7.6 8.6-1.4z" fill="#dcae37"/>',
ICD:'<circle cx="18.5" cy="19.5" r="11" fill="#17909f" fill-opacity=".9"/><circle cx="29.5" cy="19.5" r="11" fill="#0e5566" fill-opacity=".85"/><circle cx="24" cy="29" r="11" fill="#dcae37" fill-opacity=".9"/>',
CSS:'<rect x="4" y="8" width="40" height="27" rx="4" fill="#0e5566"/><rect x="7.5" y="11.5" width="33" height="20" rx="2.5" fill="#0b2b33"/><path d="M10.5 21.5h5l3.2-6 4 12 3.2-6h10.5" fill="none" stroke="#17909f" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 40h12" stroke="#0e5566" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="40" r="2.2" fill="#dcae37"/>',
DAS:'<path d="M14 8v10a8 8 0 0 0 16 0V8" fill="none" stroke="#0e5566" stroke-width="3.6" stroke-linecap="round"/><circle cx="14" cy="7" r="2.8" fill="#17909f"/><circle cx="30" cy="7" r="2.8" fill="#17909f"/><path d="M22 25v6a7.5 7.5 0 0 0 15 0v-4" fill="none" stroke="#0e5566" stroke-width="3.6" stroke-linecap="round"/><circle cx="37" cy="23" r="5" fill="#17909f"/><path d="M6 33c2.2-3.4 4.4 3.4 6.6 0M6 40c2.2-3.4 4.4 3.4 6.6 0" fill="none" stroke="#dcae37" stroke-width="2.6" stroke-linecap="round"/>',
SAS:'<path d="M7 41l9-2.6 19-19-6.4-6.4-19 19z" fill="#17909f"/><path d="M28.6 13l6.4 6.4 6-6-6.4-6.4z" fill="#0e5566"/><path d="M13 35.5l3.5 3.5" stroke="#dcae37" stroke-width="3" stroke-linecap="round"/>',
MMS:'<g transform="rotate(-42 24 18)"><rect x="9" y="11.5" width="30" height="13" rx="6.5" fill="#17909f"/><path d="M9 18a6.5 6.5 0 0 1 6.5-6.5H24v13H15.5A6.5 6.5 0 0 1 9 18z" fill="#0e5566"/></g><path d="M14 36h13" stroke="#0e5566" stroke-width="3.4" stroke-linecap="round"/><path d="M27 32.5v7" stroke="#0e5566" stroke-width="3.4" stroke-linecap="round"/><path d="M33 31v10l4-1.8v-6.4z" fill="#dcae37"/>',
EFS:'<path d="M24 4l16 6v11.5C40 31 33.4 38 24 41 14.6 38 8 31 8 21.5V10z" fill="#0e5566"/><path d="M24 35c-4.2 0-7.4-2.7-7.4-6.6 0-4.6 4.8-6.3 4.8-11.4 4.8 3.4 10 7.4 10 11.4 0 3.9-3.2 6.6-7.4 6.6z" fill="#dcae37"/><path d="M24 31.8c-1.8 0-3.2-1.2-3.2-3 0-2.1 2.1-2.8 2.1-5.2 2.1 1.6 4.3 3.4 4.3 5.2 0 1.8-1.4 3-3.2 3z" fill="#17909f"/>',
IPC:'<path d="M13 42V23.5c0-3.3 2.3-5.5 5-5.5s5 2.2 5 5.5V17c0-3 2.2-5 4.8-5s4.7 2 4.7 5v9" fill="none" stroke="#17909f" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M32.5 40V28" stroke="#17909f" stroke-width="4.6" stroke-linecap="round"/><path d="M36 8l6.5 2.4v4.9c0 4.1-2.7 6.9-6.5 8.1-3.8-1.2-6.5-4-6.5-8.1V10.4z" fill="#0e5566"/><path d="M36 13.6v5.6M33.2 16.4h5.6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
OGM:'<path d="M10 42V12l14-6 14 6v30z" fill="#0e5566"/><path d="M15 16h4.5v4.5H15zM22 16h4.5v4.5H22zM29 16h4.5v4.5H29zM15 24h4.5v4.5H15zM29 24h4.5v4.5H29z" fill="#7fc9d3"/><path d="M20.5 34h7v8h-7z" fill="#17909f"/><path d="M24 6v6" stroke="#dcae37" stroke-width="3"/><path d="M24 3.5l5 3-5 3z" fill="#dcae37"/>',
CAI:'<path d="M24 7l16 12v23H8V19z" fill="#17909f"/><path d="M24 7l16 12H8z" fill="#0e5566"/><circle cx="18" cy="29" r="3.6" fill="#fff"/><circle cx="30" cy="29" r="3.6" fill="#fff"/><path d="M11.5 40c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5z" fill="#dcae37"/><path d="M23.5 40c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5z" fill="#dcae37"/>',
WFM:'<circle cx="18" cy="13.5" r="6.8" fill="#0e5566"/><path d="M5 41c0-7.2 5.8-13 13-13s13 5.8 13 13z" fill="#17909f"/><rect x="27" y="20" width="16" height="21" rx="3" fill="#dcae37"/><path d="M31 26.5h8M31 32h8M31 37.5h5" stroke="#0e5566" stroke-width="2.4" stroke-linecap="round"/><path d="M30 20v-3h10v3" fill="none" stroke="#0e5566" stroke-width="2.4"/>',
IMT:'<rect x="6" y="7" width="36" height="13" rx="3.5" fill="#0e5566"/><rect x="6" y="27" width="36" height="13" rx="3.5" fill="#17909f"/><circle cx="13" cy="13.5" r="2.6" fill="#dcae37"/><circle cx="13" cy="33.5" r="2.6" fill="#fff"/><path d="M24 20v7" stroke="#0e5566" stroke-width="3"/><path d="M20 26h8" stroke="#0e5566" stroke-width="3" stroke-linecap="round"/>',
QPI:'<rect x="7" y="27" width="9" height="14" rx="2" fill="#0e5566"/><rect x="19.5" y="19" width="9" height="22" rx="2" fill="#17909f"/><rect x="32" y="11" width="9" height="30" rx="2" fill="#dcae37"/><path d="M8 21l10-8 8 4 12-9" fill="none" stroke="#0e5566" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 6l7-1-1 7z" fill="#0e5566"/>',
REF:'<rect x="6" y="9" width="10" height="30" rx="2.5" fill="#0e5566"/><rect x="19" y="13" width="10" height="26" rx="2.5" fill="#17909f"/><g transform="rotate(7 36 24)"><rect x="31" y="8" width="10" height="30" rx="2.5" fill="#dcae37"/></g>'
};
function chapIcon(code){ const p=ICONS[code]; return p?`<svg viewBox="0 0 48 48" aria-hidden="true">${p}</svg>`:''; }

const GROUPS=[
  {t:'الحكم والقيادة', chs:['APC','OGM','QPI']},
  {t:'رعاية المريض', chs:['PCC','ACT','ICD','CSS','SAS']},
  {t:'الخدمات المساندة والأدوية', chs:['DAS','MMS']},
  {t:'السلامة ومكافحة العدوى', chs:['EFS','IPC']},
  {t:'القوى العاملة والمجتمع والمعلومات', chs:['WFM','CAI','IMT']},
  {t:'مراجع', chs:['REF']}
];

function vidCount(ch){ let n=0; for(const c in VIDS) if(c.slice(0,3)===ch) n++; return n; }
function unitCount(ch){ return UNITS.filter(u=>u.ch===ch).length; }

function home(){
  const pols=DATA.standards.filter(s=>!s.frm&&s.ch!=='REF').length;
  const vids=Object.keys(VIDS).length;
  const units=UNITS.length;
  const used=new Set();
  const groups=GROUPS.map(g=>({t:g.t,chs:g.chs.filter(c=>CH[c])})).filter(g=>g.chs.length);
  groups.forEach(g=>g.chs.forEach(c=>used.add(c)));
  const rest=DATA.chapters.map(c=>c.code).filter(c=>!used.has(c));
  if(rest.length) groups.push({t:'فصول أخرى',chs:rest});
  const blocks=groups.map(g=>{
    const cards=g.chs.map(code=>{
      const c=CH[code], v=vidCount(code), u=unitCount(code);
      const bits=[c.n+' سياسة'];
      if(v) bits.push(v+' فيديو');
      if(u) bits.push(u+' فيديو وحدة');
      return `<a class="chap" href="#/c/${code}"><span class="ich">${chapIcon(code)}</span><span class="ct"><span class="c">${code}</span><span class="n">${esc(c.ar)}</span><span class="k">${bits.join(' · ')}</span></span></a>`;
    }).join('');
    return `<div class="grp"><h3>${esc(g.t)}</h3><div class="grid">${cards}</div></div>`;
  }).join('');
  return `<section class="hero">
      <img class="herologo" src="logo-psd.png" alt="إدارة سلامة المرضى بمطروح">
      <h1>موسوعة سلامة المرضى والجودة</h1>
      <p>معايير جهار GAHAR 2025: السياسة الاسترشادية لكل معيار، والفيديو اللي بيشرحه، وفيديوهات الوحدات التدريبية.</p>
    </section>
    <div class="tiles">
      <div class="tile"><b>${pols}</b><span>سياسة استرشادية</span></div>
      <a class="tile" href="#/v"><b>${vids}</b><span>معيار بفيديو</span></a>
      <a class="tile" href="#/u"><b>${units}</b><span>فيديو وحدة</span></a>
    </div>
    <h2 class="sec">الفصول — ${DATA.chapters.length} فصل في ${groups.length} مجموعات</h2>
    ${blocks}
    <h2 class="sec">من قناة يوتيوب</h2>
    <div class="strip">${CHANNEL.map(id=>`<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" class="yt"><img src="https://i.ytimg.com/vi/${id}/mqdefault.jpg" alt="" loading="lazy"><span>فيديو</span></a>`).join('')}</div>
    <div class="count"><a href="https://www.youtube.com/@sarahadel918/videos" target="_blank" rel="noopener" style="color:var(--brand);font-weight:700">كل فيديوهات القناة ←</a></div>`;
}

function chapter(code){
  const c=CH[code]; if(!c) return `<div class="empty">الفصل غير موجود</div>`;
  const rows=DATA.standards.filter(s=>s.ch===code).map(s=>{
    const v=VIDS[s.code];
    return `<a class="row" href="#/s/${s.code}${s.frm?'-frm':''}">
      <span class="code">${s.code}${s.frm?' ن':''}</span>
      <span class="tt">${esc(s.ar)}
        <span class="tags"><span class="tag p">${s.frm?'نموذج':(s.ch==='REF'?'مرجع':'سياسة')}</span>${v?`<span class="tag v">فيديو ${esc(v.dur||'')}</span>`:''}</span>
      </span></a>`;
  }).join('');
  return `<div class="crumb"><a href="#/">الرئيسية</a> ‹ ${code}</div>
    <section class="hero"><h1><span class="hich">${chapIcon(code)}</span>${esc(c.ar)}</h1><p>فصل ${code} — ${c.n} سياسة استرشادية</p></section>
    <div class="list">${rows}</div>`;
}

function standard(key){
  const s=BY[key]; if(!s) return `<div class="empty">المعيار غير موجود</div>`;
  const v=VIDS[s.code];
  const drive=s.pid?`https://drive.google.com/file/d/${s.pid}/view`:'';
  const dl=s.pid?`https://drive.google.com/uc?export=download&id=${s.pid}`:'';
  const video=v? `<div class="vid">${v.yt
      ? `<iframe src="https://www.youtube.com/embed/${esc(v.yt)}" title="${esc(s.ar)}" allowfullscreen loading="lazy"></iframe>`
      : `<video controls playsinline preload="metadata" src="${esc(v.url)}"></video>`}</div>
      <div class="count">فيديو ${esc(v.dur||'')}${v.ep?' · حلقة '+v.ep:''}</div>`
    : `<div class="vid">الفيديو قيد الرفع</div>`;
  return `<div class="crumb"><a href="#/">الرئيسية</a> ‹ <a href="#/c/${s.ch}">${s.ch}</a> ‹ ${s.code}</div>
    <section class="detail">
      <div class="kicker">معيار ${esc(s.code)}${s.page?' · صفحة '+esc(s.page):''}</div>
      <h1>${esc(s.ar)}</h1>
      <div class="chips"><span class="chip">${esc(s.ch)}</span>${s.frm?'<span class="chip">نموذج مرافق</span>':''}</div>
      ${drive?`<div class="actions">
        <a class="btn" href="${drive}" target="_blank" rel="noopener">افتح ${s.frm?'النموذج':'السياسة'}</a>
        <a class="btn alt" href="${dl}" target="_blank" rel="noopener">نزّل Word</a>
      </div>`:''}
      ${video}
      ${s.sum?`<div class="snip">${esc(s.sum)}</div>`:''}
      <div class="note">السياسة استرشادية مبنية على معيار جهار ${esc(s.code)}، ولكل مستشفى الحق في تعديلها بما لا يخالف المعايير.</div>
    </section>`;
}

function renderSearch(q){
  const nq=norm(q);
  const hits=DATA.standards.filter(s=>s.norm.includes(nq)).slice(0,80);
  const rows=hits.map(s=>{
    const v=VIDS[s.code];
    return `<a class="row" href="#/s/${s.code}${s.frm?'-frm':''}">
      <span class="code">${s.code}</span>
      <span class="tt">${esc(s.ar)}
        <span class="tags"><span class="tag p">${s.frm?'نموذج':(s.ch==='REF'?'مرجع':'سياسة')}</span>${v?`<span class="tag v">فيديو</span>`:''}</span>
      </span></a>`;
  }).join('');
  $('#app').innerHTML=`<div class="count">${hits.length} نتيجة عن «${esc(q)}»</div>`+
    (hits.length?`<div class="list">${rows}</div>`:`<div class="empty">مفيش نتائج. جرّب كود المعيار (مثال ACT.08) أو كلمة أقصر.</div>`);
  window.scrollTo({top:0});
}

function videosPage(){
  const byEp={};
  Object.entries(VIDS).forEach(([code,v])=>{
    const e=v.ep||0;
    (byEp[e]=byEp[e]||{ep:e,codes:[],url:v.url}).codes.push(code);
  });
  const eps=Object.values(byEp).sort((a,b)=>a.ep-b.ep);
  const rows=eps.map(x=>{
    const codes=x.codes.sort();
    const title=codes.map(c=>(BY[c]||{}).ar).filter(Boolean)[0]||codes[0];
    return `<a class="row" href="#/s/${codes[0]}">
      <span class="code">${x.ep?'حلقة '+x.ep:'فيديو'}</span>
      <span class="tt">${esc(title)}
        <span class="tags">${codes.map(c=>`<span class="tag p">${esc(c)}</span>`).join('')}</span>
      </span></a>`;
  }).join('');
  return `<div class="crumb"><a href="#/">الرئيسية</a> ‹ الفيديوهات</div>
    <section class="hero"><h1>مكتبة الفيديوهات</h1>
      <p>${eps.length} فيديو بيشرح ${Object.keys(VIDS).length} معيار. دوس على أي فيديو تشغله وتقرأ سياسته.</p></section>
    <div class="list">${rows||'<div class="empty">مفيش فيديوهات لسه.</div>'}</div>`;
}

function route(){
  const h=location.hash.replace(/^#\/?/,'');
  const [a,b,c]=h.split('/');
  let html;
  if(a==='c'&&b) html=chapter(b);
  else if(a==='s'&&b) html=standard(b);
  else if(a==='v') html=videosPage();
  else if(a==='u') html=(b==='c'&&c)?unitChapter(c):(b?unitPage(b):unitsPage());
  else html=home();
  $('#app').innerHTML=html;
  const cur = a==='v' ? 'vid' : (a==='u' ? 'unit' : 'std');
  document.querySelectorAll('nav.tabs a').forEach(el=>el.classList.toggle('on', el.getAttribute('data-k')===cur));
  const q=$('#q'); if(q&&q.value) q.value='';
  if(!a) window.scrollTo({top:0});
}
boot();
