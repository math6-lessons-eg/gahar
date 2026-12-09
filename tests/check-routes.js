// تشغيل: node tests/check-routes.js            (محلي، قبل كل push)
//        node tests/check-routes.js --live URL  (على الموقع المنشور)
const fs=require('fs'),vm=require('vm');
const live=process.argv.indexOf('--live')>-1?process.argv[process.argv.indexOf('--live')+1].replace(/\/?$/,'/'):null;
(async()=>{
const get=async f=>live?await (await fetch(live+f+'?t='+Date.now())).text():fs.readFileSync(f,'utf8');
const app=await get('app.js'), map=await get('routes-map.js'), idx=await get('index.html');
let pass=[],fail=[]; const ok=(n,c,m)=>(c?pass:fail).push(n+(c?'':'  <- '+m));
const win={}; vm.runInNewContext(map,{window:win}); const M=win.ROUTE_SECTION;
ok('routes-map.js محمّل في index.html قبل app.js', idx.indexOf('routes-map.js')>-1 && idx.indexOf('routes-map.js')<idx.indexOf('app.js'),'missing');
// 1) كل مسار في route() لازم يكون مسجل في الخريطة
const r=app.slice(app.indexOf('function route(){'), app.indexOf("$('#app').innerHTML=html;"));
const used=new Set([...r.matchAll(/\ba==='([a-z]*)'/g)].map(m=>m[1])); used.add('');
for(const a of used) ok('مسار مسجل: #/'+a, a in M, 'مش في routes-map.js');
// 2) تشغيل remember/hospRoute الحقيقيين من app.js
const grab=n=>{const i=app.indexOf('function '+n+'('); let d=0,j=app.indexOf('{',i); for(let k=j;k<app.length;k++){ if(app[k]=='{')d++; if(app[k]=='}'){d--; if(!d) return app.slice(i,k+1);} } };
const store={}; const ctx={window:win,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},JSON,String};
vm.createContext(ctx);
vm.runInContext(['lastRoutes','routeSection','hospRoute','remember'].map(grab).join('\n'),ctx);
for(const [a,sec] of Object.entries(M)){ if(a==='') continue;
  const before=store.glast||''; ctx.remember(a,a+'/X1');
  const o=JSON.parse(store.glast||'{}');
  if(sec){ ok(`#/${a}/.. يتحفظ كآخر مكان لقسم ${sec}`, o[sec]==='#/'+a+'/X1','ماتحفظش');
           ok(`#/${a}/.. hospRoute=${sec==='h'}`, ctx.hospRoute('#/'+a+'/X1')===(sec==='h'),'hospRoute غلط'); }
  else { ok(`#/${a}/.. مش تابع لقسم: ما يتحفظش`, (store.glast||'')===before,'اتحفظ غلط'); ok(`#/${a}/.. hospRoute=false`, !ctx.hospRoute('#/'+a+'/X1'),'hospRoute true'); }
}
// 3) كارت المستشفيات: آخر مكان قديم/غلط مايتقبلش
['#/frm/idx','#/f/index','#/qz/icd','#/qx/APC','#/mr','#/rm'].forEach(x=>ok('كارت المستشفيات يرفض '+x, !ctx.hospRoute(x),'اتقبل'));
['#/c/QPI','#/s/QPI.01','#/pol/QPI.01','#/v/c/IPC'].forEach(x=>ok('كارت المستشفيات يقبل '+x, ctx.hospRoute(x),'اترفض'));
console.log('PASS '+pass.length+' / FAIL '+fail.length); fail.forEach(f=>console.log('FAIL: '+f));
if(live||1) console.log('passed: '+pass.filter((x,i)=>i<400).join(' | '));
process.exit(fail.length?1:0);
})();
