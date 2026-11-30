/* Generated into dist/sw.js after Vite build. Never cache operational API requests or map tiles. */
const PREFIX='ca-shell-';
const NAME=PREFIX+VERSION;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(NAME);
    try {
      await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
    } catch(error) { await caches.delete(NAME); throw error; }
  })());
});
// No skipWaiting: existing tabs keep their matching build until closed.
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==NAME)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||url.search)return;
  const key=request.mode==='navigate'&&(url.pathname==='/'||url.pathname==='/index.html')?'/index.html':url.pathname;
  if(!ASSETS.includes(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(NAME);
    return (await cache.match(key))||fetch(request);
  })());
});
self.addEventListener('message',event=>{
  if(event.data!=='ca-shell-status'||!event.ports[0])return;
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(NAME);
      const matches=await Promise.all(ASSETS.map(a=>cache.match(a)));
      event.ports[0].postMessage({ready:matches.every(Boolean),version:VERSION,available:matches.filter(Boolean).length,total:ASSETS.length});
    } catch {event.ports[0].postMessage({ready:false});}
  })());
});
