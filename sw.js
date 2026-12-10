// Service worker de la app de reportes fotograficos.
// Guarda el armazon (HTML, jsPDF, iconos) para que la app abra y trabaje sin internet.
// Las fotos no se cachean: son del dispositivo y nunca salen del telefono.
const VERSION = 'reportes-v1';
const CACHE = VERSION;
const ARMAZON = [
  '/', '/index.html',
  '/jspdf-1.txt', '/jspdf-2.txt', '/jspdf-3.txt',
  '/manifest.json',
  '/icon-192.png', '/icon-512.png', '/icon-1024.png',
  '/icon-maskable-192.png', '/icon-maskable-512.png',
  '/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // uno por uno: si un archivo falla, el resto igual queda guardado
    await Promise.all(ARMAZON.map(async url => {
      try { await cache.add(new Request(url, { cache: 'reload' })); }
      catch (e) { console.warn('no se pudo guardar', url, e); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter(n => n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // nada de terceros

  // HTML: red primero; si no hay red, la copia guardada (nunca se queda con version vieja)
  if (req.mode === 'navigate' || req.destination === 'document') {
    event.respondWith((async () => {
      try {
        const red = await fetch(req);
        if (red && red.ok) {
          const cache = await caches.open(CACHE);
          cache.put('/index.html', red.clone());
        }
        return red;
      } catch (e) {
        const cache = await caches.open(CACHE);
        return (await cache.match('/index.html')) || (await cache.match('/')) || Response.error();
      }
    })());
    return;
  }

  // resto del armazon: cache primero, refrescando por detras
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(req, { ignoreSearch: true });
    const red = fetch(req).then(r => {
      if (r && r.ok) cache.put(req, r.clone());
      return r;
    }).catch(() => null);
    return guardado || (await red) || Response.error();
  })());
});
