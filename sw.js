const PREFIX='high-colorado-';
const VERSION=PREFIX+'v2.4-resilience';
const CORE=['./','./index.html','./explore.html','./planner.html','./conditions.html','./learn.html','./offline.html','./manifest.webmanifest','./app.css','./responsive.css','./peaks.js','./media.js','./weather.js','./trip-storage.js','./icons/icon-192.svg','./icons/icon-512.svg'];
const scope=new URL(self.registration.scope);
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(e.request.mode==='navigate'){
  e.respondWith((async()=>{
   const cache=await caches.open(VERSION);
   try{
    const response=await fetch(e.request);
    if(response.ok)await cache.put(e.request,response.clone()).catch(()=>{});
    return response;
   }catch{
    return await cache.match(e.request)||await cache.match(new URL('./offline.html',scope).href)||Response.error();
   }
  })());
  return;
 }
 e.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  const cached=await cache.match(e.request);
  if(cached)return cached;
  const response=await fetch(e.request);
  if(response.ok)await cache.put(e.request,response.clone()).catch(()=>{});
  return response;
 })());
});
