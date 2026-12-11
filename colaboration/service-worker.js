// GETI Collaboration: isolated scope, no caching of private data.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data={};try{data=event.data?event.data.json():{};}catch{}
 const panel=data.panel==='students'?'students':'messenger';
 const options={body:typeof data.body==='string'?data.body:'Open GETI to view your notification.',icon:'/geti-icon-192.png',badge:'/geti-icon-192.png',data:{panel}};
 if(typeof data.tag==='string')options.tag=data.tag;
 event.waitUntil(self.registration.showNotification(typeof data.title==='string'?data.title:'GETI Collaboration',options));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const panel=event.notification.data?.panel==='students'?'students':'messenger';
 const url=new URL(self.registration.scope);url.searchParams.set('panel',panel);
 event.waitUntil((async()=>{
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const client=clients.find(c=>{const u=new URL(c.url);return u.origin===url.origin&&(u.pathname===url.pathname||u.pathname===url.pathname+'index.html');});
  if(client){client.postMessage({type:'GETI_OPEN_PANEL',panel});return client.focus();}
  return self.clients.openWindow(url.href);
 })());
});
