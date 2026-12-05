self.addEventListener('install', event => {
  // Install the whole public shell as one cache operation. A failed update leaves the active worker alone.
  const requests = [...FILES].map(path => new Request(new URL(path, self.location.origin), {
    cache: 'reload', credentials: 'omit', redirect: 'error',
  }));
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith('venky-companion-') && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.search || !FILES.has(url.pathname)) return;
  // Availability checks, future authenticated APIs and downloads bypass this cache.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.pathname)) ?? fetch(request);
  })());
});
