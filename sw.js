// האפליקציה של בית כנסת החיד"א.
// קודם מנסים להביא מהאינטרנט, כדי שתמיד תוצג הגרסה העדכנית. בלי אינטרנט מוצגת הגרסה האחרונה שנשמרה.
// הזמנים מלוח ניסן לא עוברים כאן: האתר עצמו שומר אותם.
const CACHE = 'hahida-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './assets/app/icon-192.png', './assets/logo-mark.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/admin')) return;
  if (req.headers.has('range') || /\.mp4$/.test(url.pathname)) return; // סרטונים נטענים ישר מהאינטרנט
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
