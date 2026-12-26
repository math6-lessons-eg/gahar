/* theme-v2.js — تحسينات الواجهة فقط (لا تغيّر البيانات ولا المنطق) */
(function(){
  var MAP=[
    [/المستشفيات/,['APC','ICD','QPI','EFS','IPC','MMS']],
    [/وحدات/,['APC','IPC','OGM','QPI','PCC','SIP']],
    [/الملف الطبي/,['MR','ACT','IMT','ICD']],
    [/التحسين/,['QPI','OGM','WFM','QPI']],
    [/المخاطر/,['RSK','EFS','RSK','IPC']],
    [/الكويز/,['QPI','GSR','QPI','GSR']]
  ];
  function pg(){ var h=location.hash.replace(/^#\/?/,''); document.body.classList.toggle('inner', !!h); }
  function deco(){
    pg();
    document.querySelectorAll('.stiles .stile').forEach(function(card){
      var t=card.querySelector('.ticon'); if(!t||t.dataset.mini) return;
      var title=(card.querySelector('b')||{}).textContent||'';
      var hit=null; for(var i=0;i<MAP.length;i++){ if(MAP[i][0].test(title)){hit=MAP[i];break;} }
      if(!hit||!window.chapIcon) return;
      var codes=hit[1];
      t.dataset.mini='1'; t.className=t.className+' multi n'+codes.length;
      t.innerHTML=codes.map(function(c){ return '<span class="mi">'+chapIcon(c)+'</span>'; }).join('');
    });
    /* صفحة المستشفيات: شبكة فصول واحدة زي صفحة الوحدات (من غير عناوين مجموعات) */
    var grps=document.querySelectorAll('#app .grp');
    if(grps.length){
      var first=grps[0].querySelector('.tgrid');
      if(first){
        for(var g=1;g<grps.length;g++){
          var cards=grps[g].querySelectorAll('.tgrid > .tch');
          for(var k=0;k<cards.length;k++) first.appendChild(cards[k]);
        }
        var par=grps[0].parentNode; par.insertBefore(first,grps[0]); first.classList.add('flatgrid');
        for(var g2=0;g2<grps.length;g2++) grps[g2].remove();
        document.querySelectorAll('#app h2.sec').forEach(function(h){ h.textContent=h.textContent.replace(/\s*في\s+.*مجموع.*$/,''); });
      }
    }
    /* كارت قناة اليوتيوب مستقل في الرئيسية */
    var st=document.querySelector('#app .stiles');
    var CH_=(typeof CHANNEL!=='undefined')?CHANNEL:null;
    if(st&&!st.querySelector('.ytwrap')&&CH_){
      var th=CH_.slice(0,3).map(function(id){return '<span class="ytm"><img src="https://i.ytimg.com/vi/'+id+'/mqdefault.jpg" alt="" loading="lazy"></span>';}).join('');
      var w=document.createElement('div'); w.className='stilewrap ytwrap';
      w.innerHTML='<a class="stile ytile" href="https://www.youtube.com/@sarahadel918/videos" target="_blank" rel="noopener"><span class="ticon yt">'+th+'<span class="ytplay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.6 7.8v8.4l7-4.2z" fill="#fff"/></svg></span></span><b>قناة اليوتيوب</b><span class="tn">كل فيديوهات الشرح على القناة — بتفتح في يوتيوب</span><span class="tc">youtube.com/@sarahadel918</span></a>';
      st.appendChild(w);
    }
    /* القناة اتنقلت من صفحة المستشفيات للرئيسية */
    document.querySelectorAll('#app h2.sec').forEach(function(h){
      if(/من قناة يوتيوب/.test(h.textContent)){
        var n=h.nextElementSibling; if(n&&n.classList.contains('strip')){ var c=n.nextElementSibling; if(c&&c.classList.contains('count')&&c.querySelector('a[href*="youtube"]')) c.remove(); n.remove(); }
        h.remove();
      }
    });
    /* كروت الكويز: أيقونة الفصل */
    document.querySelectorAll('#app .qzci .qzc:not([data-i])').forEach(function(a){
      a.setAttribute('data-i','1');
      var cd=a.querySelector('.qzcode'); var code=cd?cd.textContent.replace(/كود/,'').trim():'';
      var ic=window.chapIcon?chapIcon(code):'';
      if(ic) a.insertAdjacentHTML('afterbegin','<span class="ticon">'+ic+'</span>');
    });
    trDeco();
    document.querySelectorAll('.empty').forEach(function(e){
      if(e.dataset.st) return; var x=e.textContent||'';
      e.dataset.st='1';
      if(/^بجيب/.test(x.trim())) e.classList.add('is-loading');
      else if(/مش قادر/.test(x)) e.classList.add('is-error');
    });
  }

  /* زرار «ترجمة للعربي» جنب النص الإنجليزي للمعيار (صفحة المعيار والهاندأوت). الترجمة من data/text-ar.json: كود -> نص عربي.
     لو الكود مش موجود في الملف (أو الملف مش موجود) الزرار مايظهرش، ومفيش أي رسالة خطأ. النص الإنجليزي المصدر مابيتغيرش. */
  var TRP=null;
  function trData(){
    if(!TRP) TRP=fetch('data/text-ar.json?t='+Date.now()).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ return (j&&typeof j.ar==='object'&&j.ar)||j||{}; }).catch(function(){ return {}; });
    return TRP;
  }
  function trCode(){
    var m=location.hash.replace(/^#\/?/,'').split('/'); if(m[0]!=='s'&&m[0]!=='p') return '';
    try{ return decodeURIComponent(m[1]||'').replace(/-frm$/,'').toUpperCase(); }catch(e){ return ''; }
  }
  function trBar(txt){
    var bar=document.createElement('div'); bar.className='trbar noprint';
    var btn=document.createElement('button'); btn.type='button'; btn.className='trbtn'; btn.setAttribute('aria-expanded','false'); btn.textContent='ترجمة للعربي';
    var box=document.createElement('div'); box.className='trbox'; box.dir='rtl'; box.hidden=true; box.textContent=txt;
    btn.addEventListener('click',function(){ var o=box.hidden; box.hidden=!o; btn.setAttribute('aria-expanded',String(o)); btn.textContent=o?'إخفاء الترجمة':'ترجمة للعربي'; });
    bar.appendChild(btn);
    return {bar:bar,box:box};
  }
  /* صفحة الكتاب (#/b/h/N): زرار «ترجمة للعربي» فوق الـPDF لو الصفحة فيها معيار ليه نص عربي في data/text-ar.json */
  function trBook(){
    var m=String(location.hash||'').replace(/^#\/?/,'').split('/');
    if(m[0]!=='b'||m[1]!=='h') return;
    var n=parseInt(m[2],10)||0; if(!n) return;
    var host=document.querySelector('#app .detail'); if(!host) return;
    if(host.getAttribute('data-trbook')==='1') return;
    var H=null; try{ H=(typeof PAGES!=='undefined'&&PAGES&&PAGES.H)?PAGES.H:null; }catch(e){}
    if(!H) return;
    var codes=[]; for(var k in H){ if(Object.prototype.hasOwnProperty.call(H,k)&&+H[k]===n) codes.push(k); }
    if(!codes.length) return;
    host.setAttribute('data-trbook','1');
    trData().then(function(map){
      var have=codes.filter(function(c){ return typeof map[c]==='string'&&map[c].trim(); });
      if(!have.length||!host.isConnected) return;
      var rd=host.querySelector('.reader'); if(!rd) return;
      if(host.querySelector('.trbar[data-trbook]')) return;
      var txt=(have.length===1)?map[have[0]]:have.map(function(c){ return c+': '+map[c]; }).join('\n\n');
      var el=trBar(txt); el.bar.setAttribute('data-trbook','1');
      rd.parentNode.insertBefore(el.bar,rd); rd.parentNode.insertBefore(el.box,rd);
    });
  }
  function trDeco(){
    trBook();
    var code=trCode(); if(!code) return;
    var top=(String(location.hash||'').indexOf('#/s/')===0);
    document.querySelectorAll('#app .entxt:not([data-tr]),#app .ph-stmt:not([data-tr])').forEach(function(en){
      en.setAttribute('data-tr','1');
      trData().then(function(map){
        var txt=map[code]; if(typeof txt!=='string'||!txt.trim()||!en.isConnected) return;
        var el=trBar(txt);
        var host=en.closest('.detail')||en.parentNode;
        var anchor=null;
        if(top){ try{ anchor=host.querySelector(':scope > .chips')||host.querySelector(':scope > h1')||host.querySelector(':scope > .docname'); }catch(e){ anchor=null; } }
        if(anchor){ anchor.insertAdjacentElement('afterend',el.bar); el.bar.insertAdjacentElement('afterend',el.box); }
        else { en.insertAdjacentElement('beforebegin',el.bar); el.bar.insertAdjacentElement('afterend',el.box); }
      });
    });
  }
  var app=document.getElementById('app');
  if(app&&window.MutationObserver){ new MutationObserver(function(){ deco(); }).observe(app,{childList:true,subtree:true}); }
  window.addEventListener('hashchange',function(){ setTimeout(deco,40); });
  deco(); setTimeout(deco,200); setTimeout(deco,900);
})();

/* ===== كارت إذن الموقع (المحافظة) =====
   بيستخدم window.__gaharGeoAsk() اللي في app.js (مابيتنادىش لوحده، لازم كليك).
   مابيخزّنش حاجة غير الرفض/الإذن في localStorage: gloc بتتكتب من app.js، وgahar-geoask عندنا. */
(function(){
  var SK='gahar-geoask', WAIT=30*24*60*60*1000;
  var card=null, tst=null, tstT=0, busy=false, done=false, permDenied=false;

  function rd(k){ try{ return localStorage.getItem(k)||''; }catch(e){ return ''; } }
  function wr(k,v){ try{ localStorage.setItem(k,v); return true; }catch(e){ return false; } }
  var SEEN='gahar-geoask-seen';
  function seen(){ try{ return sessionStorage.getItem(SEEN)==='1'; }catch(e){ return false; } }
  function markSeen(){ try{ sessionStorage.setItem(SEEN,'1'); }catch(e){} }
  function snoozed(){
    var s=rd(SK); if(!s) return false;
    try{ var o=JSON.parse(s), at=o&&Number(o.at); return !!(at&&(Date.now()-at)<WAIT); }
    catch(e){ return false; }
  }
  /* #/p ورقة الهاندأوت و#/f عارض الفورم: صفحات طباعة/عرض، مش تصفح، فالكارت مايظهرش فيها */
  function skipRoute(){
    var a=(location.hash||'').replace(/^#\/?/,'').split('/')[0]||'';
    return a==='p'||a==='f';
  }
  function eligible(){
    if(done||permDenied) return false;
    if(seen()) return false;
    if(skipRoute()) return false;
    if(rd('gloc')) return false;
    if(snoozed()) return false;
    if(document.body&&document.body.classList.contains('pv')) return false;
    return true;
  }

  function toast(t){
    if(!tst){
      tst=document.createElement('div');
      tst.id='geotoast'; tst.className='geotoast noprint'; tst.hidden=true;
      tst.setAttribute('role','status'); tst.setAttribute('aria-live','polite');
      document.body.appendChild(tst);
    }
    tst.textContent=t; tst.hidden=false;
    /* لو بار تثبيت التطبيق ظاهر تحت، نطلع الرسالة فوقه بدل ما نركب عليه */
    try{
      tst.style.bottom='';
      var ib=document.getElementById('instbar');
      if(ib){ var r=ib.getBoundingClientRect(); if(r.height>0&&r.top>0){ tst.style.bottom=(window.innerHeight-r.top+10)+'px'; } }
    }catch(e){}
    clearTimeout(tstT);
    tstT=setTimeout(function(){ if(tst) tst.hidden=true; },7000);
  }
  function msg(r){
    if(r==='denied') return 'معلش، من غير إذن الموقع مش هنعرف المحافظة. تقدر تسمح بيه من إعدادات المتصفح وقت ما تحب.';
    if(r==='unsupported') return 'المتصفح ده مش بيدعم تحديد الموقع.';
    if(r==='nomatch') return 'موقعك مش واضح، فمش هنقدر نحدد المحافظة.';
    return 'مش قادرين نحدد المحافظة دلوقتي. جرّب تاني بعدين.';
  }
  function hide(){ if(card) card.hidden=true; }
  /* بيظهر في أول صفحة يفتحها الزائر في الجلسة، أيًا كانت، وبعدها مايتكررش */
  function showFirst(){
    if(!card||!eligible()) return;
    card.hidden=false;
    setTimeout(markSeen,1200);
  }

  function build(){
    if(card) return;
    var host=document.getElementById('app');
    if(!host||!host.parentNode) return;
    card=document.createElement('div');
    card.id='geocard'; card.className='noprint'; card.hidden=true;
    card.setAttribute('role','region');
    card.setAttribute('aria-label','طلب إذن الموقع لمعرفة المحافظة');
    card.innerHTML=
      '<span class="geoic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg></span>'+
      '<div class="geotx"><b>عايزين نعرف محافظتك</b>'+
      '<p>عشان نحسّن المحتوى اللي يناسب كل محافظة. بنطلب إذن الموقع مرة واحدة، وبنحفظ اسم المحافظة بس، من غير أي إحداثيات.</p></div>'+
      '<div class="geoacts"><button type="button" class="btn geoyes">موافقة</button>'+
      '<button type="button" class="btn alt geono">مش دلوقتي</button></div>';
    host.parentNode.insertBefore(card,host);
    card.querySelector('.geoyes').addEventListener('click',ask);
    card.querySelector('.geono').addEventListener('click',later);
  }

  function ask(){
    if(busy||!card) return;
    busy=true;
    var y=card.querySelector('.geoyes'), n=card.querySelector('.geono'), old=y.textContent, settled=false;
    y.textContent='بنجيب المحافظة…'; y.disabled=true; n.disabled=true; card.classList.add('busy');
    var guard=setTimeout(function(){ finish({ok:false,reason:'timeout'}); },14000);
    function finish(r){
      if(settled) return; settled=true; busy=false; done=true;
      clearTimeout(guard);
      y.disabled=false; n.disabled=false; y.textContent=old;
      if(card) card.classList.remove('busy');
      if(r&&r.ok){ hide(); toast('تم، عرفنا محافظتك. شكرًا.'); return; }
      var rs=(r&&r.reason)||'';
      if(rs==='denied'||rs==='unsupported'||rs==='nomatch'){
        wr(SK,JSON.stringify({at:Date.now(),d:new Date().toISOString().slice(0,10),r:rs}));
      }
      hide(); toast(msg(rs));
    }
    try{
      var p=(typeof window.__gaharGeoAsk==='function')?window.__gaharGeoAsk():null;
      if(p&&typeof p.then==='function') p.then(finish,function(){ finish({ok:false,reason:'net'}); });
      else finish({ok:false,reason:'nohook'});
    }catch(e){ finish({ok:false,reason:'err'}); }
  }

  function later(){
    done=true;
    wr(SK,JSON.stringify({at:Date.now(),d:new Date().toISOString().slice(0,10)}));
    hide();
  }

  function init(){
    var start=location.hash||'';
    build(); showFirst();
    window.addEventListener('hashchange',function(){
      /* لو أول صفحة كانت مستثناة (طباعة/عرض)، بنعرضه في أول صفحة تصفح بعدها */
      if((location.hash||'')!==start&&seen()) hide();
      if(!seen()) setTimeout(showFirst,80);
    });
    if(navigator.permissions&&navigator.permissions.query){
      try{
        navigator.permissions.query({name:'geolocation'}).then(function(p){
          if(p&&p.state==='denied'){ permDenied=true; hide(); }
        })['catch'](function(){});
      }catch(e){}
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
})();
