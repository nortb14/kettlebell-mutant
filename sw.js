const CACHE='kettlebell-mutant-v1-8-10';
const FILES=['./','index.html','style.css?v=1.8.10','app.js?v=1.8.10','pulse-config.js?v=1.8.10','pulse.js?v=1.8.10','manifest.webmanifest','icon-192.png','icon-512.png','ultimate-mutant-v185.png','mythic-biktor-v186.png','legendary-forge-v187.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('message',e=>{if(e.data?.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kettlebell-mutant-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;e.respondWith((async()=>{const c=await caches.open(CACHE);try{const fresh=await fetch(r,{cache:'no-store'});if(!fresh.ok&&r.mode==='navigate')throw Error('Navigation unavailable');return fresh;}catch(err){const cached=await c.match(r);if(cached)return cached;if(r.mode==='navigate')return await c.match('index.html')||Response.error();return Response.error();}})());});

