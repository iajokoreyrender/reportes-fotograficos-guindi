// Service worker mínimo para que Chrome ofrezca "Instalar aplicación".
// A propósito NO guarda nada en caché: cada petición va a la red, así la app
// siempre abre con la versión nueva y no se queda pegada una copia vieja.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) { event.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});
