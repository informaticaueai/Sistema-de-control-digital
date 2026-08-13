const CACHE='control-digital-v10';
const ASSETS=[
  './',
  './index.html',
  './login.html',
  './controlado.html',
  './controlador.html',
  './supabase-config.js',
  './supabase-client.js',
  './qrcode-local.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './logo_asuntos_internos_recortado.png',
  './logo_provincia_recortado.png'
];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).catch(()=>{}));
  self.skipWaiting();
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;

  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;

  event.respondWith(
    fetch(event.request)
      .then(response=>{
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});
        return response;
      })
      .catch(()=>caches.match(event.request))
  );
});
