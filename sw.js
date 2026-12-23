// Red primero (siempre la última versión), caché si no hay conexión o tarda.
// Al agregar archivos nuevos, súmalos a FILES y cambia VERSION.
const VERSION = 'carioca-7';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'css/base.css', 'css/menu.css', 'css/table.css',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'img/qr.svg', 'img/characters/vincent.webp', 'img/characters/vincent-head.webp', 'img/characters/scarlett.webp', 'img/characters/scarlett-head.webp', 'img/characters/winston.webp', 'img/characters/winston-head.webp', 'img/characters/ruby.webp', 'img/characters/ruby-head.webp', 'img/characters/charlie.webp', 'img/characters/charlie-head.webp', 'img/characters/vivian.webp', 'img/characters/vivian-head.webp',
  'js/main.js',
  'js/app/app.js', 'js/app/characters.js', 'js/app/table.js', 'js/app/storage.js',
  'js/audio/index.js', 'js/audio/mixer.js', 'js/audio/fx.js', 'js/audio/music.js', 'js/audio/themes.js',
  'js/ai/cpu.js', 'js/ai/levels.js',
  'js/engine/cards.js', 'js/engine/game.js', 'js/engine/melds.js', 'js/engine/rng.js', 'js/engine/rules.js', 'js/engine/scoring.js', 'js/engine/solver.js',
  'js/ui/anim.js', 'js/ui/card-view.js', 'js/ui/deck.js', 'js/ui/dialogs.js', 'js/ui/dnd.js', 'js/ui/dom.js', 'js/ui/icons.js', 'js/ui/menu.js', 'js/ui/sound-controls.js', 'js/ui/table-view.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('carioca-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(request, { ignoreSearch: true });
    const network = fetch(request, { cache: 'no-cache' }).then((res) => {
      if (res.ok) cache.put(request, res.clone());
      return res;
    });
    if (!cached) return network;
    network.catch(() => {});
    const slow = new Promise((r) => setTimeout(r, 2500, cached));
    return Promise.race([network.catch(() => cached), slow]);
  })());
});
