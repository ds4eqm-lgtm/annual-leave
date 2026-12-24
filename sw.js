/* 연차 계산기 바로가기(설치 앱)용. 인터넷이 되면 늘 최신 화면, 안 되면 지난번 화면으로 엽니다 */
const C='al-v0.367';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','calc.js','hol.js','scpick.js','sync_cfg.js','sync.js','lawcheck.js','manifest.json','icon-192.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
  if(/version\.json/.test(r.url))return;
  e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{});return res}).catch(()=>caches.match(r,{ignoreSearch:true})))});
