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
APC:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><circle cx="12" cy="14" r="3" fill="#17909f" stroke="none"/>',
PCC:'<circle cx="9" cy="8.5" r="3"/><path d="M3.5 20c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5"/><path d="M17.5 11.4c1.6-1.8 4-.5 4 1.4 0 1.8-2.4 3.2-4 4.4-1.6-1.2-4-2.6-4-4.4 0-1.9 2.4-3.2 4-1.4z" fill="#17909f" stroke="none"/>',
ACT:'<path d="M4.5 9.5A7.8 7.8 0 0 1 17.6 6"/><path d="M18.5 2.8V7h-4.2"/><path d="M19.5 14.5A7.8 7.8 0 0 1 6.4 18"/><path d="M5.5 21.2V17h4.2"/>',
ICD:'<circle cx="9.5" cy="12" r="5.6"/><circle cx="14.5" cy="12" r="5.6" fill="#17909f" fill-opacity=".32"/>',
CSS:'<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M6.5 10.5h2.4l1.4-2.6L13 14l1.5-3.5H18" stroke="#17909f"/><path d="M9.5 20h5"/>',
DAS:'<path d="M9 3h6"/><path d="M10 3v7.6L6.6 18a2 2 0 0 0 1.8 3h7.2a2 2 0 0 0 1.8-3L14 10.6V3"/><path d="M8.2 15h7.6" stroke="#17909f"/>',
SAS:'<path d="M3 21l7.2-7.2"/><path d="M9.4 12.8l6.8-6.8 3.8 3.8-6.8 6.8z" fill="#17909f" fill-opacity=".3"/>',
MMS:'<rect x="8" y="3" width="8" height="18" rx="4"/><path d="M8 12a4 4 0 0 0 8 0z" fill="#17909f" fill-opacity=".35"/><path d="M8 12h8"/>',
EFS:'<path d="M12 3l8 3v6c0 4.6-3.2 7.7-8 9-4.8-1.3-8-4.4-8-9V6z"/><path d="M12 16.5c1.6 0 2.8-1.1 2.8-2.6 0-1.8-1.9-2.4-1.9-4.4-1.9 1.3-3.7 3-3.7 4.9 0 1.2 1.2 2.1 2.8 2.1z" fill="#17909f" fill-opacity=".45" stroke="none"/>',
IPC:'<path d="M12 3.2s6 5.4 6 9.8a6 6 0 0 1-12 0c0-4.4 6-9.8 6-9.8z" fill="#17909f" fill-opacity=".25"/><path d="M9.4 13.2l1.9 1.9 3.5-3.8"/>',
OGM:'<rect x="9" y="3" width="6" height="4.6" rx="1.2"/><rect x="3" y="16.4" width="6" height="4.6" rx="1.2"/><rect x="15" y="16.4" width="6" height="4.6" rx="1.2"/><path d="M12 7.6V12M6 16.4V12h12v4.4" stroke="#17909f"/>',
CAI:'<circle cx="9" cy="9" r="2.7"/><path d="M4 19.5c0-2.8 2.2-5 5-5s5 2.2 5 5"/><circle cx="17" cy="9.6" r="2.2" fill="#17909f" stroke="none"/><path d="M14.6 18.6c.3-2 1.9-3.4 4-3.4" stroke="#17909f"/>',
WFM:'<circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-3 2.5-5.4 5.5-5.4s5.5 2.4 5.5 5.4"/><rect x="16" y="11.5" width="5" height="8" rx="1.2" fill="#17909f" fill-opacity=".3"/><path d="M17.6 14.2h1.8" stroke="#17909f"/>',
IMT:'<rect x="4" y="3.5" width="16" height="5" rx="1.5"/><rect x="4" y="15.5" width="16" height="5" rx="1.5"/><circle cx="7.4" cy="6" r=".9" fill="#17909f" stroke="none"/><circle cx="7.4" cy="18" r=".9" fill="#17909f" stroke="none"/><path d="M12 8.5v7"/>',
QPI:'<path d="M4 19.5h16"/><rect x="5.5" y="12.5" width="3.6" height="7" rx="1" fill="#17909f" fill-opacity=".3"/><rect x="10.4" y="9" width="3.6" height="10.5" rx="1" fill="#17909f" fill-opacity=".5"/><path d="M16.2 11.5l3.6-4.2 1.4 1.4"/><path d="M21.2 4.2v3.4h-3.4"/>',
REF:'<path d="M4 5.6A1.6 1.6 0 0 1 5.6 4H10v16H5.6A1.6 1.6 0 0 1 4 18.4z"/><path d="M13 4h4.4A1.6 1.6 0 0 1 19 5.6v12.8a1.6 1.6 0 0 1-1.6 1.6H13z" fill="#17909f" fill-opacity=".3"/>'
};
function chapIcon(code){ const p=ICONS[code]; return p?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`:''; }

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
