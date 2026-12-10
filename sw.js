/* Rahhal service worker.
   Pages: network first, so edits pushed to GitHub show at once; the saved copy
   is used only when there is no connection.
   Site files (styles, scripts, font, icons): also network first, so a change
   shows on the next visit; saved copies keep the site usable offline.
   Videos and photos from other sites are left to the browser. */
var CACHE = 'rahhal-v3';
var CORE = ['./', 'index.html', 'rh-fix.css', 'rh-fix.js', 'rh-feedback.css', 'rh-feedback.js', 'rh-config.js', 'rh-font.woff2',
            'manifest.webmanifest', 'favicon.png', 'icon-192.png', 'icon-512.png', 'cd-logo.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\.mp4$/i.test(url.pathname) || req.headers.has('range')) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('index.html'); });
    }));
    return;
  }

  // network first for everything, saved copy only when offline
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.match(req); }));
});
