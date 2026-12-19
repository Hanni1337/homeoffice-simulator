// Service Worker: legt das ganze Spiel in den Zwischenspeicher, damit es offline startet.
//
// Updates: Beim Veröffentlichen ersetzt GitHub Actions __BUILD__ durch die Commit-Kennung.
// Dadurch ändert sich diese Datei bei jedem Push, der Browser lädt im Hintergrund die neue
// Version komplett herunter und schaltet danach um (siehe registerServiceWorker in main.js).
//
// Neue Dateien (Skripte, Schriften, Bilder) unten in FILES eintragen. Vergessene Dateien
// werden beim ersten Laden trotzdem nachträglich zwischengespeichert, offline fehlen sie
// aber, bis man sie einmal online geladen hat.

const BUILD = '__BUILD__';
const CACHE = `homeoffice-${BUILD}`;

const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'src/main.js',
  'src/config.js',
  'src/state.js',
  'src/activities.js',
  'src/events.js',
  'src/meta.js',
  'src/world.js',
  'src/render.js',
  'src/sprites.js',
  'src/sound.js',
  'src/ui.js',
  'src/dayend.js',
  'fonts/vt323.woff2',
  'fonts/press-start-2p.woff2',
  'icons/favicon-32.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // am Browser-Zwischenspeicher vorbei laden, sonst landet evtl. noch die alte Version im Cache
    await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('homeoffice-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Seitenaufruf (auch mit ?… dahinter) bekommt immer das zwischengespeicherte index.html
    if (req.mode === 'navigate') {
      const page = await cache.match('./') || await cache.match('index.html');
      if (page) return page;
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    // nicht in der Liste: aus dem Netz holen und für offline merken
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  })());
});
