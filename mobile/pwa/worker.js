// Only immutable, build-listed resources. Never cache sign-in or RPC traffic.
self.addEventListener('install', event => event.waitUntil(
  caches.open(CACHE).then(cache => cache.addAll(ASSETS))
))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('venky-connect-') && key !== CACHE) await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.search) return
  const path = url.pathname === '/connect/' ? '/connect/index.html' : url.pathname
  if (ASSETS.includes(path)) event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(path)) || fetch(req)))
})
