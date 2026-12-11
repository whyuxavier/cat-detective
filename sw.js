// Шерлок Мурз — офлайн-кеш
const CACHE = 'murz-v4';
const CORE = ['./', './index.html', './manifest.json', './icon.png'];
const FONTS = 'https://fonts.googleapis.com/css2?family=Handjet:wght@500;600;700&family=Nunito:wght@500;700;800&display=swap';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(CORE);
    try { // шрифти: CSS і самі файли
      const r = await fetch(FONTS); await c.put(FONTS, r.clone());
      const css = await r.text();
      const urls = [...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]);
      await Promise.all(urls.map(u => fetch(u, {mode: 'cors'}).then(res => c.put(u, res)).catch(() => {})));
    } catch (err) {}
  }));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const font = url.hostname.includes('fonts.g');
  if (url.origin !== location.origin && !font) return;
  // сторінка: спершу мережа (щоб підтягувались оновлення), офлайн — з кешу
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html', {ignoreSearch: true})));
    return;
  }
  e.respondWith(caches.match(req, {ignoreSearch: !font}).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  })));
});
