// 서비스 워커: 앱 화면 + 인식 엔진/모델 캐시 → 두 번째 실행부터 오프라인 동작
const VERSION = 'ma-v1.2.0';
const SHELL = [
  './', './index.html', './css/style.css', './manifest.webmanifest', './icons/icon.svg', './js/app.bundle.js',
  './js/main.js', './js/engine.js', './js/vision.js', './js/gestures.js', './js/fx.js', './js/audio.js', './js/store.js', './js/content.js', './js/quiz.js', './js/maker.js', './js/games/my-quiz.js',
  './js/dance-core.js', './js/dance-ui.js', './js/youtube.js', './js/games/dance.js',
  './js/games/index.js', './js/games/finger-math.js', './js/games/rps-order.js', './js/games/bubble-pop.js',
  './js/games/flappy-arms.js', './js/games/pose-wall.js', './js/games/ox-quiz.js', './js/games/jump-runner.js', './js/games/camera-check.js',
];
const HEAVY = /cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models|\/vendor\//;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'ma-heavy').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = req.url;
  if (HEAVY.test(url)) {
    // 큰 파일(엔진·모델): 캐시 우선
    e.respondWith(caches.open('ma-heavy').then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }
  if (new URL(url).origin === self.location.origin) {
    // 앱 파일: 네트워크 우선(업데이트 반영), 실패 시 캐시
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) caches.open(VERSION).then((c) => c.put(req, res.clone()));
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
  }
});
