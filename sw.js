/* 곁에 서비스 워커
   1단계: 앱 셸 캐시 (인터넷이 약해도 화면이 뜨게)
   5단계: 푸시 수신·알림 클릭 (send-push가 보내는 payload 형식에 맞춰 채워요) */
const CACHE = 'gyeotae-shell-v111';  // v111: 소견서 읽기 정확도 / v110: 두 손가락 확대도 막기 / v109: 두 번 터치 확대 막기 / v108: 소견서에서 이미 있는 내용은 빼 두기 / v107: 처방전 1회량 '05'는 받지 않고 0.5인지 묻기 / v103: 처방전 AI로 읽기(0042, 서버가 꺼져 있으면 예전 그대로) / v102: 처방전에서 함량·횟수가 바뀐 약 묻기, 이름이 겹치는 다른 약 구분·옛 약 빼기, 소수점 함량 / v101: 처방전·소견서 동의 기록·읽기 통계(0041) / v100: 넣기 서버 저장·되돌리기
/* 처방전·소견서 글자 읽기 도구(약 5.8MB)·사전은 셸과 따로 캐시해요 — 앱 버전이 바뀌어도 다시 받지 않게.
   설치 때 받지 않고, 처음 찍기 화면을 열 때 받아서 그 뒤로는 인터넷 없이도 읽어요 */
const RXC = 'gyeotae-rx-v1';
/* 2026-12-20: 하나라도 못 받으면 설치가 통째로 실패해 알림 켜기가 멈췄어요. CORE 만 설치 조건이고 나머지는 되는 만큼.
   PDF 도구 2개(560KB)는 설치 때 받지 않고 쓸 때 받아요 */
const CORE = ['/', '/index.html'];
const SHELL = [...CORE, '/manifest.webmanifest',
  '/icons/icon-192.png', '/icons/icon-512.png', '/icons/icon-512-maskable.png', '/icons/apple-touch-icon.png',
  '/icons/favicon-32.png', '/icons/favicon.ico', '/icons/icon-192-maskable.png', '/fonts/noto-sans-kr.css', '/js/vendor/supabase-2.49.1.min.js',
  '/fonts/pretendard.css', '/fonts/poster.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).then(() => Promise.all(SHELL.filter(u => !CORE.includes(u)).map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== RXC).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* 화면(HTML)은 네트워크 먼저, 안 되면 캐시. 아이콘·매니페스트는 캐시 먼저.
   Supabase 등 다른 출처 요청은 건드리지 않아요 */
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== 'GET') return;
  if (url.pathname.startsWith('/admin')) return;   // 운영자 페이지는 캐시하지 않아요(앱 화면 캐시를 덮어쓰지 않게, 2026-11-16)
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => { caches.open(CACHE).then(c => c.put('/index.html', r.clone())); return r; })
      .catch(() => caches.match('/index.html')));
    return;
  }
  if (SHELL.includes(url.pathname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
    return;
  }
  /* 처방전·소견서: 도구·사전 파일은 캐시 먼저(이름에 버전·달이 들어 있어 바뀌지 않음), 앱 코드·사전 목록은 네트워크 먼저 */
  if (url.pathname.startsWith('/js/vendor/tesseract/') || /^\/data\/(drugs|kcd)-[\w-]+\.json$/.test(url.pathname)) {
    e.respondWith(caches.open(RXC).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (/^\/js\/rx(-warp|-parse)?\.js$/.test(url.pathname) || url.pathname === '/data/index.json') {
    e.respondWith(fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(RXC).then(c => c.put(e.request, cp)); } return res; })
      .catch(() => caches.open(RXC).then(c => c.match(e.request))));
    return;
  }
  /* 글꼴 조각(.woff2)은 처음 받을 때 캐시에 넣고, 다음부터는 캐시 먼저 (글꼴은 바뀌지 않아요) */
  if (url.pathname.startsWith('/fonts/')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) caches.open(CACHE).then(c => c.put(e.request, res.clone())); return res; })));
  }
});

/* 푸시: payload = { title, body, url, tag } (send-push 함수와 맞춰요) */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || '곁에', {
    body: d.body || '',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: d.tag,
    image: d.image,   // 마음 날씨 사진(안드로이드 알림 큰 사진, 2026-11-25)
    renotify: !!d.tag,
    data: { url: d.url || '/' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => 'focus' in c);
    if (open) { open.navigate(url); return open.focus(); }
    return self.clients.openWindow(url);
  }));
});
