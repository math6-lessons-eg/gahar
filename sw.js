const SHELL = 'gshell-v1883';
const VIDS = 'gv-videos';
const CORE = [
  './','./index.html','./app.js','./style.css','./theme-v2.css','./routes-map.js',
  './theme-v2.js','./data.json','./pages.json','./unit-titles.json','./search-text.json','./videos.json',
  './form-videos.json','./units.json','./data/new.json', './data/unit-pol.json','./ip.json','./rm.json','./field.json',
  './lectures.json','./vendor/pdf.min.js','./vendor/pdf.worker.min.js','./manifest.webmanifest','./icons/mr.svg','./icons/mr-512.png','./icons/rsk.svg','./icons/rsk-512.png',
  './icons/ovr.svg','./icons/ovr-512.png','./logo-mark.png','./logo-full-256.png','./logo-psd.png','./favicon.png',
  './icon-192.png','./icon-512.png','./icon-512-maskable.png','./apple-touch-icon.png','./version.js','./fonts/cairo-arabic.woff2',
  './fonts/cairo-latin.woff2','./thumbs/u-CAI.webp','./thumbs/u-CAI01.webp','./thumbs/u-CAI02.webp','./thumbs/u-CAI03.webp','./thumbs/u-CAI04.webp',
  './thumbs/u-CAI05.webp','./thumbs/u-CAI06.webp','./thumbs/u-CAI07.webp','./thumbs/u-CAI08.webp','./thumbs/u-IMT.webp','./thumbs/u-IMT01.webp',
  './thumbs/u-IMT02.webp','./thumbs/u-IMT03.webp','./thumbs/u-IMT04.webp','./thumbs/u-IMT05.webp','./thumbs/u-IMT06.webp','./thumbs/u-IMT07.webp',
  './thumbs/u-IMT08.webp','./thumbs/u-IMT09.webp','./thumbs/u-IMT10.webp','./thumbs/u-IMT11.webp','./thumbs/u-IMT12.webp','./thumbs/u-IPC.webp',
  './thumbs/u-IPC01.webp','./thumbs/u-IPC02.webp','./thumbs/u-IPC03.webp','./thumbs/u-IPC04.webp','./thumbs/u-IPC05.webp','./thumbs/u-IPC06.webp',
  './thumbs/u-IPC07.webp','./thumbs/u-IPC08.webp','./thumbs/u-IPC09.webp','./thumbs/u-OGM.webp','./thumbs/u-OGM01.webp','./thumbs/u-OGM02.webp',
  './thumbs/u-OGM03.webp','./thumbs/u-OGM04.webp','./thumbs/u-OGM05.webp','./thumbs/u-OGM06.webp','./thumbs/u-OGM07.webp','./thumbs/u-OGM08.webp',
  './thumbs/u-OGM09.webp','./thumbs/u-OGM10.webp','./thumbs/u-OGM11.webp','./thumbs/u-OGM12.webp','./thumbs/u-OGM13.webp','./thumbs/u-QPI.webp',
  './thumbs/u-QPI01.webp','./thumbs/u-QPI02.webp','./thumbs/u-QPI03.webp','./thumbs/u-QPI04.webp','./thumbs/u-QPI05.webp','./thumbs/u-QPI06.webp',
  './thumbs/u-QPI07.webp','./thumbs/u-QPI08.webp','./thumbs/u-WFM.webp','./thumbs/u-WFM01.webp','./thumbs/u-WFM02.webp','./thumbs/u-WFM03.webp',
  './thumbs/u-WFM04.webp','./thumbs/u-WFM05.webp','./thumbs/u-WFM06.webp','./thumbs/u-WFM07.webp','./thumbs/u-WFM08.webp','./thumbs/ep218-p2.webp',
  './thumbs/ep231-p1.webp','./thumbs/ep231-p2.webp','./thumbs/ep218-p1.webp','./thumbs/ep250-p1.webp','./thumbs/ep250-p2.webp','./thumbs/u-SIP03.webp',
  './thumbs/u-SIP04.webp','./thumbs/u-SIP05.webp','./thumbs/u-SER.webp','./thumbs/mr-intro.webp','./thumbs/rm-01.webp','./thumbs/rm-02.webp',
  './thumbs/rm-03.webp','./thumbs/rm-04.webp','./thumbs/rm-05.webp','./thumbs/rm-06.webp','./thumbs/rm-07.webp','./thumbs/rm-08.webp',
  './thumbs/rm-09.webp','./thumbs/rm-10.webp','./thumbs/rm-11.webp','./thumbs/rm-12.webp','./thumbs/u-ACT01.webp','./thumbs/u-ACT02.webp',
  './thumbs/u-ACT03.webp','./thumbs/u-ACT04.webp','./thumbs/u-ACT05.webp','./thumbs/u-ACT06.webp','./thumbs/u-ACT07.webp','./thumbs/u-ACT08.webp',
  './thumbs/u-ACT09.webp','./thumbs/u-ACT10.webp','./thumbs/u-APC01.webp','./thumbs/u-APC02.webp','./thumbs/u-APC03.webp','./thumbs/u-DAS01.webp',
  './thumbs/u-DAS02.webp','./thumbs/u-DAS03.webp','./thumbs/u-DAS04.webp','./thumbs/u-DAS05.webp','./thumbs/u-DAS06.webp','./thumbs/u-DAS07.webp',
  './thumbs/u-DAS08.webp','./thumbs/u-DAS09.webp','./thumbs/u-EFS01.webp','./thumbs/u-EFS02.webp','./thumbs/u-EFS03.webp','./thumbs/u-EFS04.webp',
  './thumbs/u-EFS05.webp','./thumbs/u-EFS06.webp','./thumbs/u-EFS07.webp','./thumbs/u-EFS08.webp','./thumbs/u-EFS09.webp','./thumbs/u-EFS10.webp',
  './thumbs/u-EFS11.webp','./thumbs/u-EFS12.webp','./thumbs/u-EFS13.webp','./thumbs/u-ICD01.webp','./thumbs/u-ICD02.webp','./thumbs/u-ICD03.webp',
  './thumbs/u-ICD04.webp','./thumbs/u-ICD05.webp','./thumbs/u-ICD06.webp','./thumbs/u-ICD07.webp','./thumbs/u-ICD08.webp','./thumbs/u-ICD09.webp',
  './thumbs/u-ICD10.webp','./thumbs/u-ICD11.webp','./thumbs/u-ICD12.webp','./thumbs/u-ICD13.webp','./thumbs/u-ICD14.webp','./thumbs/u-ICD15.webp',
  './thumbs/u-ICD16.webp','./thumbs/u-ICD17.webp','./thumbs/u-ICD18.webp','./thumbs/u-ICD19.webp','./thumbs/u-ICD20.webp','./thumbs/u-ICD21.webp',
  './thumbs/u-ICD22.webp','./thumbs/u-MMS01.webp','./thumbs/u-MMS02.webp','./thumbs/u-MMS03.webp','./thumbs/u-MMS04.webp','./thumbs/u-MMS05.webp',
  './thumbs/u-MMS06.webp','./thumbs/u-MMS07.webp','./thumbs/u-MMS08.webp','./thumbs/u-MMS09.webp','./thumbs/u-MMS10.webp','./thumbs/u-MMS11.webp',
  './thumbs/u-MMS12.webp','./thumbs/u-MMS13.webp','./thumbs/u-PCC01.webp','./thumbs/u-PCC02.webp','./thumbs/u-PCC03.webp','./thumbs/u-PCC04.webp',
  './thumbs/u-PCC05.webp','./thumbs/u-PCC06.webp','./thumbs/u-PCC07.webp','./thumbs/u-PCC08.webp','./thumbs/u-PCC09.webp','./thumbs/u-PCC10.webp',
  './thumbs/u-PCC11.webp','./thumbs/u-SIP01.webp','./thumbs/u-SIP02.webp'
];

async function warm(c, urls, n) {
  let i = 0;
  const run = async () => {
    while (i < urls.length) {
      const u = urls[i++];
      try {
        const r = await fetch(new Request(u, { cache: 'reload' }));
        if (r && r.ok) await c.put(new Request(u), r);
      } catch (_) {}
    }
  };
  await Promise.all(Array.from({ length: n }, run));
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    try {
      const c = await caches.open(SHELL);
      let posters = [];
      try {
        const r = await fetch(new Request('./videos.json', { cache: 'reload' }));
        if (r && r.ok) {
          const j = await r.json();
          const set = new Set();
          Object.keys(j).forEach(k => {
            const t = j[k] && j[k].thumb;
            if (t) set.add('./' + String(t).split('?')[0]);
          });
          posters = Array.from(set);
        }
      } catch (_) {}
      await warm(c, CORE.concat(posters), 6);
    } catch (_) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks
        .filter(k => (k.startsWith('gshell-') || k.startsWith('gv-')) && k !== SHELL && k !== VIDS)
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  const d = e.data || {};
  const port = e.ports && e.ports[0];
  if (d.t === 'cache-video' && d.url) {
    caches.open(VIDS).then(async c => {
      const hit = await c.match(d.url, { ignoreSearch: true });
      if (hit) { port && port.postMessage({ ok: true, cached: true, size: hit.headers.get('content-length') || 0 }); return; }
      const r = await fetch(d.url, { mode: 'no-cors', credentials: 'omit' });
      await c.put(d.url, r.clone());
      port && port.postMessage({ ok: true, cached: false, size: r.headers.get('content-length') || 0 });
    }).catch(err => { port && port.postMessage({ ok: false, error: String(err) }); });
    return;
  }
  if (d.t === 'uncache-video' && d.url) {
    caches.open(VIDS).then(c => c.delete(d.url)).then(() => { port && port.postMessage({ ok: true }); })
      .catch(err => { port && port.postMessage({ ok: false, error: String(err) }); });
    return;
  }
  if (d.t === 'video-cached' && d.url) {
    caches.open(VIDS).then(c => c.match(d.url, { ignoreSearch: true }))
      .then(hit => { port && port.postMessage({ ok: true, cached: !!hit }); })
      .catch(() => { port && port.postMessage({ ok: false }); });
  }
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // downloaded videos: serve from the device cache first
  if (url.pathname.endsWith('.mp4')) {
    e.respondWith(
      caches.open(VIDS).then(c => c.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req)))
    );
    return;
  }

  if (url.origin !== location.origin) return;

  // صفحات الدليل المقسّمة (book-h/): من الكاش فورًا، والتحديث في الخلفية
  if (url.pathname.indexOf('/book-h/') >= 0) {
    e.respondWith(
      caches.open('gbook').then(c => c.match(req, { ignoreSearch: true }).then(hit => {
        const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()).catch(() => {}); return r; }).catch(() => hit);
        return hit || net;
      }))
    );
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => {
          const cp = r.clone();
          caches.open(SHELL).then(c => c.put('./index.html', cp)).catch(() => {});
          return r;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // app files: fresh when online, cached when not
  e.respondWith(
    fetch(req)
      .then(r => {
        const cp = r.clone();
        caches.open(SHELL).then(c => c.put(req, cp)).catch(() => {});
        return r;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
