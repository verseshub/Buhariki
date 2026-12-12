/* Studio Yuch PWA protocol 4: network-first navigation, scoped cache, exact build handshake. */
const YUCH_SW_PROTOCOL=4;
const VERSION="0.3.5";
const PREFIX='yuch:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const DOC=new URL('index.html',self.registration.scope).href;
const ROOT=new URL('./',self.registration.scope).href;
const REQUIRED=["./index.html","./agora-voice.js","./app.js","./assets/ai-avatar.svg","./assets/apple-touch-icon.png","./assets/art/club-food.webp","./assets/art/club-table-scene.webp","./assets/art/club-wall.webp","./assets/art/paper.webp","./assets/art/table-scene.webp","./assets/avatars/female-01.webp","./assets/avatars/female-02.webp","./assets/avatars/female-03.webp","./assets/avatars/female-04.webp","./assets/avatars/female-05.webp","./assets/avatars/female-06.webp","./assets/avatars/female-07.webp","./assets/avatars/female-08.webp","./assets/avatars/female-09.webp","./assets/avatars/female-10.webp","./assets/avatars/male-01.webp","./assets/avatars/male-02.webp","./assets/avatars/male-03.webp","./assets/avatars/male-04.webp","./assets/avatars/male-05.webp","./assets/avatars/male-06.webp","./assets/avatars/male-07.webp","./assets/avatars/male-08.webp","./assets/avatars/male-09.webp","./assets/avatars/male-10.webp","./assets/beer-mug-logo.svg","./assets/drinks/absolut.webp","./assets/drinks/bacardi.webp","./assets/drinks/ballantines.webp","./assets/drinks/chivas-regal.webp","./assets/drinks/heineken.webp","./assets/drinks/hennessy.webp","./assets/drinks/jack-daniels.webp","./assets/drinks/jagermeister.webp","./assets/drinks/jameson.webp","./assets/drinks/martini.webp","./assets/food/canapes.svg","./assets/food/cheese.svg","./assets/food/fruit.svg","./assets/food/salad.svg","./assets/food/sandwiches.svg","./assets/icon-192.png","./assets/icon-512.png","./firebase-config.js","./styles.css"];
const OPTIONAL=["./yuch-icons/0.3.5/icon-192.png","./icon-192.png","./yuch-icons/0.3.5/icon-512.png","./icon-512.png","./yuch-icons/0.3.5/apple-touch-icon.png","./apple-touch-icon.png","./yuch-icons/0.3.5/favicon-32.png","./favicon-32.png","./yuch-icons/0.3.5/favicon-16.png","./favicon-16.png","./yuch-icons/0.3.5/favicon.ico","./favicon.ico","./yuch-icons/0.3.5/icon-maskable.png","./icon-maskable.png","./manifest.webmanifest"];
const absolute=p=>new URL(p,self.registration.scope).href;
const NAV_TIMEOUT=1500;
const network=async request=>{
 const controller=new AbortController();let timer;
 try{return await Promise.race([fetch(request,{cache:'no-store',signal:controller.signal}),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('Network timeout'));},NAV_TIMEOUT);})]);}
 finally{clearTimeout(timer);}
};
const sameBuild=async response=>{
 if(!response||!response.ok)return false;
 const html=await response.clone().text();
 return html.includes('name="yuch-version" content="'+VERSION+'"');
};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{
  const response=await fetch(DOC,{cache:'reload'});
  if(!await sameBuild(response))throw new Error('Wrong or unavailable release document');
  await cache.put(ROOT,response.clone());
  await cache.put(DOC,response);
  for(const path of REQUIRED){const url=absolute(path);if(url!==DOC){const r=await fetch(url,{cache:'reload'});if(!r.ok)throw new Error('Required resource '+path);await cache.put(url,r);}}
  await Promise.all(OPTIONAL.map(async path=>{try{const url=absolute(path);const r=await fetch(url,{cache:'reload'});if(r.ok)await cache.put(url,r);}catch(e){console.warn('Optional icon/manifest unavailable',path);}}));
  await self.skipWaiting();
 }catch(error){await caches.delete(CACHE);throw error;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if((key.startsWith(PREFIX)&&key!==CACHE)||key.startsWith('buhariki:'+self.registration.scope+':'))await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data==='YUCH_VERSION'&&event.ports[0])event.ports[0].postMessage({version:VERSION,cache:CACHE,protocol:YUCH_SW_PROTOCOL});});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);
 // Retain previously supported remote bottle/photo caching, without caching RTC or auth requests.
 if(url.origin!==new URL(ROOT).origin&&request.destination==='image'){
  event.respondWith((async()=>{const cache=await caches.open(CACHE),hit=await cache.match(request);if(hit)return hit;try{const r=await fetch(request);if(r&&(r.ok||r.type==='opaque'))await cache.put(request,r.clone());return r}catch{return Response.error()}})());return;
 }
 if(!url.href.startsWith(ROOT))return;
 if(request.mode==='navigate'){
  const path=url.origin+url.pathname;
  if(path!==ROOT&&path!==DOC)return; // do not replace arbitrary 404s with the game
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE);
   // Never serve an old page first when online; never mix a new document into an old release cache.
   const cached=await cache.match(DOC);
   if(cached&&self.navigator?.onLine===false)return cached;
   try{const response=await network(request);if(response.ok){if(await sameBuild(response)){await cache.put(DOC,response.clone());await cache.put(ROOT,response.clone());return response;}if(!cached)return response; // retain an atomic release until the new worker activates
   }if(!cached&&response.status<500)return response;}catch(e){}
   return (await cache.match(DOC))||Response.error();
  })());return;
 }
 const known=[...REQUIRED,...OPTIONAL].map(absolute).includes(url.href);
 if(!known)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  // Version-local cache first: JS/WASM/audio must match the controlled release.
  const hit=await cache.match(request,{ignoreVary:true});
  if(!hit){if(REQUIRED.map(absolute).includes(url.href))return Response.error();try{return await network(request);}catch(e){return Response.error();}}
  const range=request.headers.get('range');
  if(range){const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match)return hit;const bytes=await hit.arrayBuffer();const total=bytes.byteLength;let start=match[1]?Number(match[1]):Math.max(0,total-Number(match[2]));let end=match[1]&&match[2]?Math.min(total-1,Number(match[2])):total-1;if(start>=total||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':hit.headers.get('Content-Type')||'application/octet-stream','Content-Range':`bytes ${start}-${end}/${total}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});}
  return hit;
 })());
});
