const CACHE='lanez-shell-v2';
const SHELL=['/index.html','/lanez.css','/lanez.mjs','/assignment.mjs','/manifest.webmanifest','/favicon.svg','/icons/icon-192.png','/icons/icon-512.png','/icons/apple-touch-icon.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lanez-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>res.ok?res:caches.match('/index.html').then(copy=>copy||res)).catch(()=>caches.match('/index.html')));
  }else if(SHELL.includes(u.pathname)){
    e.respondWith(fetch(r).catch(()=>caches.match(r)));
  }
});
