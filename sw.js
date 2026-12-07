const SHELL = 'gshell-v4';
const VIDS = 'gv-videos';
const ASSETS = ['./', './index.html', './app.js', './style.css', './data.json',
  './pages.json', './unit-titles.json', './search-text.json', './videos.json', './manifest.webmanifest',
  './logo-mark.png', './logo-psd.png', './favicon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(SHELL)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== VIDS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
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
