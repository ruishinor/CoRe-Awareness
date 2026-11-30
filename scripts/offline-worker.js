/* Generated into dist/sw.js after Vite build. Never cache operational API requests or map tiles. */
const PREFIX='ca-shell-';
async function verifiedResponse(url){
  const response=await fetch(url,{cache:'reload'});
  if(!response.ok)throw Error('Asset unavailable');
  const bytes=await response.clone().arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==DIGESTS[url])throw Error('Asset version mismatch');
  return response;
}
const NAME=PREFIX+VERSION;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(NAME);
    try {
      const responses=await Promise.all(ASSETS.map(async url=>[url,await verifiedResponse(url)]));
      await Promise.all(responses.map(([url,response])=>cache.put(url,response)));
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
    const saved=await cache.match(key);if(saved)return saved;
    try{const response=await verifiedResponse(key);await cache.put(key,response.clone());return response;}catch{return fetch(request);}
  })());
});
self.addEventListener('message',event=>{
  if(event.data?.type!=='ca-shell-status'||!event.ports[0])return;
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(NAME);
      if(event.data.repair===true){await Promise.all(ASSETS.map(async a=>{if(!await cache.match(a)){try{await cache.put(a,await verifiedResponse(a));}catch{/* unavailable or newer release; never mix versions */}}}));}
      const matches=await Promise.all(ASSETS.map(a=>cache.match(a)));
      event.ports[0].postMessage({ready:matches.every(Boolean),version:VERSION,available:matches.filter(Boolean).length,total:ASSETS.length});
    } catch {event.ports[0].postMessage({ready:false});}
  })());
});
