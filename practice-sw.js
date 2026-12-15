const cacheName='geti-practice-v1',files=['practice.html','practice.webmanifest','ep192.png','ep512.png'].map(p=>new URL(p,self.location).href)
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{let url=e.request.url.split('?')[0];if(url===new URL('practice',self.location).href)url=files[0];if(files.includes(url))e.respondWith((async()=>{const c=await caches.open(cacheName);try{let r=await fetch(e.request);if(r.ok)await c.put(url,r.clone());return r}catch{return c.match(url)}})())}
