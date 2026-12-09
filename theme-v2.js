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
  function trDeco(){
    var code=trCode(); if(!code) return;
    document.querySelectorAll('#app .entxt:not([data-tr]),#app .ph-stmt:not([data-tr])').forEach(function(en){
      en.setAttribute('data-tr','1');
      trData().then(function(map){
        var txt=map[code]; if(typeof txt!=='string'||!txt.trim()||!en.isConnected) return;
        var bar=document.createElement('div'); bar.className='trbar noprint';
        var btn=document.createElement('button'); btn.type='button'; btn.className='trbtn'; btn.setAttribute('aria-expanded','false'); btn.textContent='ترجمة للعربي';
        var box=document.createElement('div'); box.className='trbox'; box.dir='rtl'; box.hidden=true; box.textContent=txt;
        btn.addEventListener('click',function(){ var o=box.hidden; box.hidden=!o; btn.setAttribute('aria-expanded',String(o)); btn.textContent=o?'إخفاء الترجمة':'ترجمة للعربي'; });
        bar.appendChild(btn); en.insertAdjacentElement('beforebegin',bar); bar.insertAdjacentElement('afterend',box);
      });
    });
  }
  var app=document.getElementById('app');
  if(app&&window.MutationObserver){ new MutationObserver(function(){ deco(); }).observe(app,{childList:true,subtree:true}); }
  window.addEventListener('hashchange',function(){ setTimeout(deco,40); });
  deco(); setTimeout(deco,200); setTimeout(deco,900);
})();
