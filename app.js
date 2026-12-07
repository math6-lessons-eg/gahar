const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').toLowerCase()
  .replace(/[\u064B-\u0652\u0670\u0640]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
  .replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/\s+/g,' ').trim();

let DATA=null, VIDS={}, BY={}, CH={};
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
  DATA.standards.forEach(s=>{ BY[s.code+(s.frm?'-frm':'')]=s; s.norm=norm(s.code+' '+s.ar+' '+s.pname+' '+s.text); });
  DATA.chapters.forEach(c=>CH[c.code]=c);
  window.addEventListener('hashchange',route);
  $('#q').addEventListener('input',()=>{ const v=$('#q').value.trim(); if(v) renderSearch(v); else route(); });
  route();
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

function home(){
  const ch=DATA.chapters.map(c=>`<a class="chap" href="#/c/${c.code}">
      <span class="c">${c.code}</span><span class="n">${esc(c.ar)}</span><span class="k">${c.n} سياسة</span></a>`).join('');
  const vids=Object.keys(VIDS).length;
  const videoBox=vids? `<h2 class="sec">الفيديوهات</h2>
    <a class="row" href="#/v"><span class="code">${vids}</span><span class="tt">مكتبة الفيديوهات — ${Object.keys(VIDS).length} معيار متاح بفيديو<span class="tags"><span class="tag v">اتفرج على الكل</span></span></span></a>`
    : `<h2 class="sec">الفيديوهات</h2><div class="note">مكتبة الفيديوهات (١٣٢ فيديو بشرح كل معيار) بتترفع على التطبيق دلوقتي، وهتلاقيها على كل صفحة معيار أول ما تخلص. لحد ما تجهز، الفيديوهات المنشورة على القناة هنا: <a href="https://www.youtube.com/@sarahadel918/videos" target="_blank" rel="noopener" style="color:var(--brand);font-weight:700">قناة دينا عادل على يوتيوب</a>.</div>`;
  return `<section class="hero">
      <h1>موسوعة سلامة المرضى والجودة</h1>
      <p>كل معايير اعتماد المستشفيات جهار GAHAR 2025 في مكان واحد: السياسة الاسترشادية لكل معيار، والفيديو اللي بيشرحه، ومرتبة بالفصول وأكواد المعايير.</p>
      ${stat()}
    </section>
    <h2 class="sec">الفصول</h2>
    <div class="grid">${ch}</div>
    ${videoBox}
    <h2 class="sec">فيديوهات منشورة على قناة يوتيوب</h2>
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
    <section class="hero"><h1>${esc(c.ar)}</h1><p>فصل ${code} — ${c.n} سياسة استرشادية</p></section>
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
  const [a,b]=h.split('/');
  let html;
  if(a==='c'&&b) html=chapter(b);
  else if(a==='s'&&b) html=standard(b);
  else if(a==='v') html=videosPage();
  else html=home();
  $('#app').innerHTML=html;
  const q=$('#q'); if(q&&q.value) q.value='';
  if(!a) window.scrollTo({top:0});
}
boot();
