// Lets the installed game open without internet. It always tries the network first,
// so an update on GitHub shows up the next time the game is opened online.
const CACHE = 'monster-cones';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'js/econ.js', 'js/bongs.js', 'js/world.js', 'js/hands.js', 'js/sound.js', 'js/main.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  const get = () => fetch(e.request, own ? { cache: 'no-cache' } : undefined).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  });
  // Libraries and fonts have fixed versions, so the saved copy is used first.
  e.respondWith(own ? get().catch(() => caches.match(e.request, { ignoreSearch: true })) : caches.match(e.request).then(r => r || get()));
});