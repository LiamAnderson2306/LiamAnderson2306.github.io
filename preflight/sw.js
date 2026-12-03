// Pre-Flight service worker: the checklist opens even with no signal; today's verdict is fetched fresh when online.
const V = 'preflight-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // the app page and the daily verdict: network first (so updates land), saved copy when offline
  if (e.request.mode === 'navigate' || url.pathname.endsWith('index.html') || url.pathname.endsWith('verdicts.json')) {
    e.respondWith(
      fetch(e.request)
        .then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(e.request.mode === 'navigate' ? './index.html' : e.request, cp)); } return res; })
        .catch(() => caches.match(e.request.mode === 'navigate' ? './index.html' : e.request))
    );
    return;
  }
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
