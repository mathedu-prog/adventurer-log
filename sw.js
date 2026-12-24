/* 冒險者學習紀錄所 Service Worker
 * - 以 VERSION 命名快取；改版時只要更新 VERSION 即可觸發熱更新
 * - 導覽請求：網路優先，離線退回快取
 * - 靜態資源：先回快取、背景更新（stale-while-revalidate）
 * - 新版安裝後進入 waiting，等頁面 postMessage("SKIP_WAITING") 才切換 */
const VERSION = 'v3.117.1';
const CACHE = 'advlog-' + VERSION;
const CORE = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
/* 科學之母島（isles/）：安裝時一併預快取，離線也能使用；導覽請求不可覆蓋 index.html 的快取 */
const ISLES = ["isles/A.html", "isles/B.html", "isles/C.html", "isles/D.html", "isles/E.html", "isles/F.html", "isles/P.html","isles/G.html","isles/evt.js","isles/lift.js", "isles/bank.js", "isles/core.js", "isles/engine.js", "isles/engineA.js", "isles/exam.html", "isles/index.html", "isles/island.css", "isles/island.js", "isles/mumu.webp", "isles/scene3d.css", "isles/scene3d.js", "isles/scratch.js", "isles/site.css", "isles/store.js", "isles/temple.html", "isles/three.min.js", "isles/ulab.js", "isles/unitinfo.js", "isles/voxel.js"];
const isIsles = u => u.pathname.indexOf('/isles/') >= 0;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(CORE.concat(ISLES).map(u => c.add(u).catch(() => null)))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('advlog-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (url.hostname === 'cdnjs.cloudflare.com') e.respondWith(caches.match(req).then(h => h || fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return r; })));
    return;   // Apps Script、Gemini 等一律直接走網路
  }
  /* 寒假限定島的日期檔：一律走網路、不讀也不寫快取（離線＝讀不到＝島不顯示，避免舊快取讓島一直浮著） */
  if (url.pathname.endsWith('/isles/event.json')) { e.respondWith(fetch(req, { cache: 'no-store' })); return; }
  if (req.mode === 'navigate' && !isIsles(url)) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)); return r; }).catch(() => caches.match('index.html').then(r => r || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req, isIsles(url) ? { ignoreSearch: true } : undefined).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
