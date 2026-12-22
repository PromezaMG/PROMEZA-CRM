const CACHE = "promeza-v267";
const ASSETS = [
  "./styles.css",
  "./i18n.js", "./airtable.js",
  "./bundle.229.js", "./msal-browser.min.js",
  "./react.production.min.js", "./react-dom.production.min.js",
  // data_churches.js (3 MB) ya no se precarga: solo se usa en las migraciones de
  // una sola vez, y volver a bajarlo en cada version hacia lenta la app movil.
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  // Delete old caches AND take control of open pages immediately. Combined with the
  // one-shot, sessionStorage-guarded reload in index.html, a freshly deployed version
  // now applies itself automatically (no manual reinstall) — the guard prevents the
  // reload loop that an unguarded claim risked during CDN propagation.
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  if (!e.request.url.startsWith(self.location.origin)) return;
  const url = new URL(e.request.url);
  const p = url.pathname;
  // Big, rarely-changing files stay cache-first (fast loads). EVERYTHING else —
  // HTML, the code bundle, css, small logic js — is network-first so a new
  // deployment is ALWAYS picked up on the next online load. Falls back to cache
  // when offline. This is what stops users getting stuck on a stale version.
  const isBig = p.endsWith("/data.js") || p.endsWith("/data_churches.js") || p.endsWith("/msal-browser.min.js")
    || p.endsWith("/react.production.min.js") || p.endsWith("/react-dom.production.min.js");
  if (!isBig) {
    e.respondWith(
      fetch(e.request).then(res => {
        if (res.ok) { const clone = res.clone(); caches.open(CACHE).then(c => c.put(e.request, clone)); }
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  // Big/static assets: cache-first (ignoreSearch so ?v=104 matches cached ./file), network fallback
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(cached => cached || fetch(e.request).then(res => {
      if (res.ok) { const clone = res.clone(); caches.open(CACHE).then(c => c.put(e.request, clone)); }
      return res;
    }))
  );
});
