// 설치형 앱으로 인식되게 하고, 인터넷이 끊겨도 1인 게임은 열리게 합니다
const N = 'rb-1', F = ['./', 'online.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
addEventListener('install', e => { e.waitUntil(caches.open(N).then(c => c.addAll(F)).then(() => skipWaiting())); });
addEventListener('activate', e => { e.waitUntil(clients.claim()); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(N).then(k => k.put(e.request, c))); } return r; }).catch(async () => await caches.match(e.request) || Response.error()));
});
