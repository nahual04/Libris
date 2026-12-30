const CACHE='libris-v64';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png','./icons/maskable-512.png','./icons/logo.svg',
'./fonts/fonts.css','./fonts/DMSerifDisplay-normal-latin.woff2','./fonts/DMSerifDisplay-normal-ext.woff2','./fonts/DMSerifDisplay-italic-latin.woff2','./fonts/DMSerifDisplay-italic-ext.woff2','./fonts/Nunito-normal-latin.woff2','./fonts/Nunito-normal-ext.woff2'];
// Instala todo lo necesario para abrir la app sin conexión (sin usar la caché HTTP del navegador)
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(CORE.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(!r.ok)throw new Error(u);return c.put(u,r)})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const save=(r,res)=>{if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res};
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(!/^https?:$/.test(u.protocol))return;
  if(r.mode==='navigate'){
    // la app abre al instante desde la caché; si hay red, se actualiza en segundo plano
    const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp))}return res});
    e.waitUntil(net.catch(()=>{}));
    e.respondWith(caches.match('./index.html').then(m=>m||net).catch(()=>caches.match('./')));
    return;
  }
  if(u.origin===location.origin){
    // archivos propios: caché primero y actualizar en segundo plano
    const net=fetch(r).then(res=>save(r,res));e.waitUntil(net.catch(()=>{}));
    e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>m||net));
    return;
  }
  // buscador de libros: consultas (llevan la clave de Google) y miniaturas nunca se guardan en caché
  if(u.hostname==='openlibrary.org'||u.hostname==='www.googleapis.com'||(u.hostname==='covers.openlibrary.org'&&u.pathname.endsWith('-M.jpg'))||u.searchParams.get('zoom')==='5')return;
  // portadas por link y otros recursos externos: caché primero; sin red, falla sin romper la app
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>save(r,res))).catch(()=>Response.error()));
});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return clients.openWindow('./#leer')}))});
