const scope=new URL(self.registration.scope);
const name=`anatomy-v4-shell:${scope.pathname}`;
const shell=url=>{
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return false;
  return /^(?:app\/[a-zA-Z0-9_.-]+)?$/.test(url.pathname.slice(scope.pathname.length));
};
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(name);
  const response=await fetch(scope.href);
  if(!response.ok)throw Error('shell');
  const html=await response.clone().text();
  await cache.put(scope.href,response);
  const paths=[...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map(match=>new URL(match[1],scope)).filter(url=>url.pathname!==scope.pathname&&shell(url)).map(url=>url.href);
  await cache.addAll(paths);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!shell(new URL(event.request.url)))return;
  event.respondWith((async()=>{
    const cache=await caches.open(name);
    const url=new URL(event.request.url);
    if(url.pathname!==scope.pathname){
      const hit=await cache.match(event.request);
      if(hit)return hit;
    }
    try{
      const response=await fetch(event.request);
      if(response.ok)await cache.put(event.request,response.clone());
      return response;
    }catch(error){
      const cached=await cache.match(url.pathname===scope.pathname?scope.href:event.request);
      if(cached)return cached;
      throw error;
    }
  })());
});
