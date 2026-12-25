// Permite abrir el plan sin internet. Solo controla plan-estudio.html, no el portafolio.
const C='plan-my3dd23q', LIB='plan-librerias';
const BASE=['plan-estudio.html','plan/manifest.webmanifest','plan/icono-192.png','plan/datos/sesiones.csv','plan/datos/pacientes.csv','plan/datos/maquinas.csv','plan/datos/personal.csv','plan/datos/eps.csv'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('plan-')&&x!==C&&x!==LIB).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url); if(e.request.method!=='GET')return;
  if(u.origin===location.origin){
    // primero la red, para recibir cambios; si no hay, la copia guardada
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
  }else if(/cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|r-wasm\.org/.test(u.host)){
    e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(LIB).then(c=>c.put(e.request,k))}return r})));
  }
});
