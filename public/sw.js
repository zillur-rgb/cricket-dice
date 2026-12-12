// Cricket Dice offline support: keeps the app's own files so the site opens without internet.
// Network first (you always get the newest version when online), the saved copy when offline.
// The database (/api) is never cached here; the app keeps its own offline copy of your history.
const CACHE = 'cricket-dice-v6';
const FILES = ['./', 'index.html', 'style.css', 'engine.js', 'competition.js',
  'js/core.js', 'js/i18n.js', 'js/settings.js', 'js/play.js', 'js/views.js', 'js/data.js', 'js/home.js', 'js/comp.js', 'js/cards.js', 'js/history.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    // no-cache: always ask the server (the phone's own HTTP cache could hand back an old file)
    fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
