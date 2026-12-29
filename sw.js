const V='chapelet-05c2716911',F=["./","index.html","app.js","perles.js","ambiance.js","fonts.css","manifest.webmanifest","icon-192.png","icon-512.png","fonts/0.woff2","fonts/1.woff2","fonts/10.woff2","fonts/2.woff2","fonts/3.woff2","fonts/4.woff2","fonts/5.woff2","fonts/6.woff2","fonts/7.woff2","fonts/8.woff2","fonts/9.woff2"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('chapelet-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope)||e.request.url.includes('/sons/'))return;
 e.respondWith(caches.open(V).then(async c=>await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('./'):null)||fetch(e.request)))});
