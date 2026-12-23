/* DenVoyage: lets the app open without internet (network first, always checks for a newer copy; saved copy when offline). */
const CACHE = 'denvoyage-v0.7.11';
const FILES = ['./', 'index.html', 'config.js', 'lists.js', 'core.js', 'docs.js', 'views.js', 'ui.js', 'files.js', 'help.js', 'import.js', 'move.js', 'send.js', 'student.js', 'appts.js', 'extras.js', 'signup.js', 'motion.js', 'welcome.js', 'landing.js', 'version.json', 'places.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const req = e.request.mode === 'navigate' ? new Request(u.href, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
