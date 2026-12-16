/* 세무기장함 0.17: 바로가기(앱 설치)용. 늘 인터넷의 최신 화면을 씀 (자료는 잠긴 채 파이어베이스에만) */
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>new Response('<meta charset=utf-8><p style="font:18px sans-serif;padding:30px">인터넷이 연결되지 않았습니다. 연결한 뒤 다시 열어 주세요.</p>',{headers:{'Content-Type':'text/html; charset=utf-8'}})))});
