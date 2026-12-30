// Cellarium : fonctionnement hors connexion
const CACHE = 'cellarium-v1';
const APP = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const LIBS = [
  'https://cdn.tailwindcss.com/',
  'https://unpkg.com/lucide@latest',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(async (cache) => {
    await cache.addAll(APP);
    await Promise.all(LIBS.map(async (url) => cache.put(url, await fetch(url, { mode: 'no-cors' }))));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('openfoodfacts.org')) return;

  const keep = (res) => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(req, copy));
    }
    return res;
  };

  if (url.origin === self.location.origin) {
    // Application : version en ligne d'abord, copie locale en cas de coupure
    event.respondWith(fetch(req).then(keep).catch(() => caches.match(req, { ignoreSearch: true })));
  } else {
    // Bibliothèques et polices : copie locale d'abord
    event.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then(keep)));
  }
});
