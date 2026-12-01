self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
// Avisos disparados pela página aberta. Não há push com o aplicativo fechado.
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of windows){if(new URL(client.url).origin===self.location.origin&&/\/painel(?:\.html)?\/?$/.test(new URL(client.url).pathname)){client.postMessage({type:'AZZ_NEX_OPEN_QUEUE'});return client.focus();}}
  return self.clients.openWindow('./painel.html?layout=preview');
 })());
});
