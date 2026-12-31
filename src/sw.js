/* Service worker do site. vite.config.ts troca a versão e a lista de arquivos na montagem. */
const SHELL = 'vice-codex-__VERSION__';
const MAP = 'vice-codex-map-files';
const FILES = '__FILES__';

self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(all => Promise.all(all.filter(k => k.startsWith('vice-codex-') && k !== SHELL && k !== MAP).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/map/tiles/')) return e.respondWith(tile(e.request));
  if (url.pathname.includes('/assets/')) return e.respondWith(caches.match(e.request).then(r => r ?? fetch(e.request)));
  e.respondWith(fresh(e.request));
});

/** A página e os textos vêm da internet; sem ela, ou se demorar demais, do que foi guardado. */
async function fresh(request) {
  const saved = await caches.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
  if (!saved) return fetch(request);
  const net = fetch(request).then(r => (r.ok ? r : saved));
  return Promise.race([net.catch(() => saved), new Promise(r => setTimeout(r, 4000, saved))]);
}
async function tile(request) {
  const cache = await caches.open(MAP);
  const saved = await cache.match(request);
  if (saved) return saved;
  const r = await fetch(request);
  if (r.ok) await cache.put(request, r.clone()).catch(() => {});
  return r;
}
