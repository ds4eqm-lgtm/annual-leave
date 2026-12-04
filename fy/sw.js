/* 회계연도 판은 하나로 합친 계산기로 옮겨 갔습니다 (Ver0.17). 옛 저장 화면을 지우고 늘 새 화면을 엽니다 */
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
