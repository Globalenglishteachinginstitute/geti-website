const GETI_CACHE = 'geti-pwa-v2-documents';
const CORE_ASSETS = [
  new Request('/', { cache: 'reload' }),
  '/site.webmanifest',
  '/geti-icon-192.png',
  '/geti-icon-512.png',
  '/offline.html'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(GETI_CACHE)
      .then(cache => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key.startsWith('geti-pwa-') && key !== GETI_CACHE)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;

  // Only handle normal GET requests.
  if (request.method !== 'GET') return;
  const path = new URL(request.url).pathname;
  if (path.includes('/geti_bell_events') || path === '/pwa-loader.js' || path.endsWith('/functions/v1/geti-verify-certificate')) return;

  // Navigation: prefer network so login/results/exams stay current.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then(response => {
          if (response.ok && response.type !== 'opaque') {
            const copy = response.clone();
            caches.open(GETI_CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match('/offline.html');
        })
    );
    return;
  }

  // Static assets: cache-first, then network.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        const copy = response.clone();
        caches.open(GETI_CACHE).then(cache => cache.put(request, copy));
        return response;
      });
    })
  );
});

self.addEventListener('push',e=>e.waitUntil((async()=>{
const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
tabs.forEach(t=>t.postMessage('geti-refresh'));
await self.registration.showNotification('GETI',{body:'Open GETI to view your notifications.',icon:'/geti-icon-192.png',tag:'geti-updates'});
})()));
self.addEventListener('notificationclick',e=>{
e.notification.close();
e.waitUntil((async()=>{
const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true});
const tab=tabs.find(t=>['/','/index.html'].includes(new URL(t.url).pathname));
if(tab){await tab.focus();tab.postMessage('geti-open')}
else await self.clients.openWindow('/?notifications=1')
})())
});
