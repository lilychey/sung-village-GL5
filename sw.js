// 独立アプリ用：アプリのファイルだけをキャッシュする（AIへの通信はキャッシュしない）
const CACHE = 'totonoe-v3';
const FILES = ['./', './index.html', './app.css', './coach.md', './icon.svg', './manifest.webmanifest',
  './src/env.js', './src/nutrition.js', './src/timing.js', './src/safety.js', './src/distortions.js', './src/prompts.js',
  './src/review.js', './src/knowledge.js', './src/craving.js', './src/barcode.js', './src/training.js', './src/calendar.js', './vendor/zxing.min.js',
  './src/ai/index.js', './src/ai/artifact.js', './src/ai/http.js',
  './src/store/index.js', './src/store/common.js', './src/store/local.js', './src/store/artifactdb.js',
  './src/ui/app.js', './src/ui/dom.js', './src/ui/home.js', './src/ui/meal.js', './src/ui/sos.js', './src/ui/review.js', './src/ui/settings.js', './src/ui/chat.js', './src/ui/move.js', './src/ui/devices.js', './src/ui/calendar.js'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
