const cacheName='lime-static-3'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','style.css','lime.js','lime.webmanifest','192.png','512.png','context/usda.json'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('lime-static-2')]))
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(cacheName).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))}


