const BUILD="v152-numberline-first-20261209-r1";
const SCOPE=self.registration.scope;
const PREFIX='math1-quest:'+SCOPE+':';
const CACHE=PREFIX+BUILD;
const url=p=>new URL(p,SCOPE).href;
const INDEX=url('index.html');
const ASSETS=['index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(url);
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  const responses=await Promise.all(ASSETS.map(u=>fetch(u,{cache:'reload'})));
  if(responses.some(r=>!r.ok||r.redirected))throw Error('Missing app resource');
  const html=await responses[0].clone().text();
  if(!html.includes('name="quest-build" content="'+BUILD+'"'))throw Error('Deployment not complete');
  if(responses.slice(2).some(r=>!/^image\/png/i.test(r.headers.get('content-type')||'')))throw Error('Invalid icon');
  await Promise.all(responses.map((r,i)=>cache.put(ASSETS[i],r)));
 }catch(e){await caches.delete(CACHE);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
 // Remove a previous v73 push subscription, if the device has one.
 try{const sub=await self.registration.pushManager?.getSubscription();if(sub)await sub.unsubscribe();}catch(e){}
 try{const notices=await self.registration.getNotifications?.();for(const n of notices||[])if(n.tag==='quest-review'||n.tag==='quest-test')n.close();}catch(e){}
 await self.clients.claim();
})()));
self.addEventListener('message',e=>{if(e.data?.type==='QUEST_ACTIVATE')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',event=>{
 const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
 const base=new URL(SCOPE),isEntry=u.pathname===base.pathname||u.pathname===new URL(INDEX).pathname;
 const asset=ASSETS.find(a=>a===u.origin+u.pathname);
 if(r.mode==='navigate'&&isEntry){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(INDEX)||fetch(r);})());}
 else if(asset){event.respondWith((async()=>{const cache=await caches.open(CACHE);return await cache.match(asset)||fetch(r);})());}
});
