// Guarda el juego completo para que funcione sin conexión. Cada versión se descarga entera
// a su propia caché y se verifica antes de usarse: nunca se mezclan archivos de dos versiones.
// VERSION es la huella de FILES: la escribe `npm run sellar`.
const VERSION = 'carioca-e14e30bc783b';
const FILES = [
  'index.html', 'manifest.webmanifest',
  'css/base.css', 'css/menu.css', 'css/music.css', 'css/table.css', 'css/tournament.css', 'css/decks.css',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'img/characters/vincent.webp', 'img/characters/vincent-head.webp', 'img/characters/scarlett.webp', 'img/characters/scarlett-head.webp', 'img/characters/winston.webp', 'img/characters/winston-head.webp', 'img/characters/ruby.webp', 'img/characters/ruby-head.webp', 'img/characters/charlie.webp', 'img/characters/charlie-head.webp', 'img/characters/vivian.webp', 'img/characters/vivian-head.webp',
  'img/characters/damian.webp', 'img/characters/damian-head.webp', 'img/characters/naomi.webp', 'img/characters/naomi-head.webp', 'img/characters/rusty.webp', 'img/characters/rusty-head.webp', 'img/characters/morgan.webp', 'img/characters/morgan-head.webp', 'img/characters/marcus.webp', 'img/characters/marcus-head.webp', 'img/characters/ginger.webp', 'img/characters/ginger-head.webp', 'img/characters/grace.webp', 'img/characters/grace-head.webp', 'img/characters/audrey.webp', 'img/characters/audrey-head.webp', 'img/characters/daisy.webp', 'img/characters/daisy-head.webp', 'img/characters/johnny.webp', 'img/characters/johnny-head.webp', 'img/characters/arthur.webp', 'img/characters/arthur-head.webp', 'img/characters/oliver.webp', 'img/characters/oliver-head.webp',
  'img/characters/torneo/vincent.webp', 'img/characters/torneo/vincent-head.webp', 'img/characters/torneo/scarlett.webp', 'img/characters/torneo/scarlett-head.webp', 'img/characters/torneo/winston.webp', 'img/characters/torneo/winston-head.webp', 'img/characters/torneo/ruby.webp', 'img/characters/torneo/ruby-head.webp', 'img/characters/torneo/charlie.webp', 'img/characters/torneo/charlie-head.webp', 'img/characters/torneo/vivian.webp', 'img/characters/torneo/vivian-head.webp', 'img/characters/torneo/damian.webp', 'img/characters/torneo/damian-head.webp', 'img/characters/torneo/naomi.webp', 'img/characters/torneo/naomi-head.webp', 'img/characters/torneo/rusty.webp', 'img/characters/torneo/rusty-head.webp', 'img/characters/torneo/morgan.webp', 'img/characters/torneo/morgan-head.webp', 'img/characters/torneo/marcus.webp', 'img/characters/torneo/marcus-head.webp', 'img/characters/torneo/ginger.webp', 'img/characters/torneo/ginger-head.webp', 'img/characters/torneo/grace.webp', 'img/characters/torneo/grace-head.webp', 'img/characters/torneo/audrey.webp', 'img/characters/torneo/audrey-head.webp', 'img/characters/torneo/daisy.webp', 'img/characters/torneo/daisy-head.webp', 'img/characters/torneo/johnny.webp', 'img/characters/torneo/johnny-head.webp', 'img/characters/torneo/arthur.webp', 'img/characters/torneo/arthur-head.webp', 'img/characters/torneo/oliver.webp', 'img/characters/torneo/oliver-head.webp',
  'img/characters/invertido/vincent.webp', 'img/characters/invertido/vincent-head.webp', 'img/characters/invertido/scarlett.webp', 'img/characters/invertido/scarlett-head.webp', 'img/characters/invertido/winston.webp', 'img/characters/invertido/winston-head.webp', 'img/characters/invertido/ruby.webp', 'img/characters/invertido/ruby-head.webp', 'img/characters/invertido/charlie.webp', 'img/characters/invertido/charlie-head.webp', 'img/characters/invertido/vivian.webp', 'img/characters/invertido/vivian-head.webp', 'img/characters/invertido/damian.webp', 'img/characters/invertido/damian-head.webp', 'img/characters/invertido/naomi.webp', 'img/characters/invertido/naomi-head.webp', 'img/characters/invertido/rusty.webp', 'img/characters/invertido/rusty-head.webp', 'img/characters/invertido/morgan.webp', 'img/characters/invertido/morgan-head.webp', 'img/characters/invertido/marcus.webp', 'img/characters/invertido/marcus-head.webp', 'img/characters/invertido/ginger.webp', 'img/characters/invertido/ginger-head.webp', 'img/characters/invertido/grace.webp', 'img/characters/invertido/grace-head.webp', 'img/characters/invertido/audrey.webp', 'img/characters/invertido/audrey-head.webp', 'img/characters/invertido/daisy.webp', 'img/characters/invertido/daisy-head.webp', 'img/characters/invertido/johnny.webp', 'img/characters/invertido/johnny-head.webp', 'img/characters/invertido/arthur.webp', 'img/characters/invertido/arthur-head.webp', 'img/characters/invertido/oliver.webp', 'img/characters/invertido/oliver-head.webp',
  'img/characters/eliminatoria/vincent.webp', 'img/characters/eliminatoria/vincent-head.webp', 'img/characters/eliminatoria/scarlett.webp', 'img/characters/eliminatoria/scarlett-head.webp', 'img/characters/eliminatoria/winston.webp', 'img/characters/eliminatoria/winston-head.webp', 'img/characters/eliminatoria/ruby.webp', 'img/characters/eliminatoria/ruby-head.webp', 'img/characters/eliminatoria/charlie.webp', 'img/characters/eliminatoria/charlie-head.webp', 'img/characters/eliminatoria/vivian.webp', 'img/characters/eliminatoria/vivian-head.webp', 'img/characters/eliminatoria/damian.webp', 'img/characters/eliminatoria/damian-head.webp', 'img/characters/eliminatoria/naomi.webp', 'img/characters/eliminatoria/naomi-head.webp', 'img/characters/eliminatoria/rusty.webp', 'img/characters/eliminatoria/rusty-head.webp', 'img/characters/eliminatoria/morgan.webp', 'img/characters/eliminatoria/morgan-head.webp', 'img/characters/eliminatoria/marcus.webp', 'img/characters/eliminatoria/marcus-head.webp', 'img/characters/eliminatoria/ginger.webp', 'img/characters/eliminatoria/ginger-head.webp', 'img/characters/eliminatoria/grace.webp', 'img/characters/eliminatoria/grace-head.webp', 'img/characters/eliminatoria/audrey.webp', 'img/characters/eliminatoria/audrey-head.webp', 'img/characters/eliminatoria/daisy.webp', 'img/characters/eliminatoria/daisy-head.webp', 'img/characters/eliminatoria/johnny.webp', 'img/characters/eliminatoria/johnny-head.webp', 'img/characters/eliminatoria/arthur.webp', 'img/characters/eliminatoria/arthur-head.webp', 'img/characters/eliminatoria/oliver.webp', 'img/characters/eliminatoria/oliver-head.webp',
  'img/players/risa.webp', 'img/players/risa-head.webp', 'img/players/paja.webp', 'img/players/paja-head.webp', 'img/players/guino.webp', 'img/players/guino-head.webp', 'img/players/afro.webp', 'img/players/afro-head.webp', 'img/players/rubia.webp', 'img/players/rubia-head.webp', 'img/players/lentes.webp', 'img/players/lentes-head.webp', 'img/players/rulos.webp', 'img/players/rulos-head.webp', 'img/players/ala.webp', 'img/players/ala-head.webp', 'img/players/traje.webp', 'img/players/traje-head.webp',
  'img/decks/caballeros/52.webp', 'img/decks/caballeros/10.webp', 'img/decks/caballeros/11.webp', 'img/decks/caballeros/12.webp', 'img/decks/caballeros/23.webp', 'img/decks/caballeros/24.webp', 'img/decks/caballeros/25.webp', 'img/decks/caballeros/36.webp', 'img/decks/caballeros/37.webp', 'img/decks/caballeros/38.webp', 'img/decks/caballeros/49.webp', 'img/decks/caballeros/50.webp', 'img/decks/caballeros/51.webp',
  'img/decks/nordicos/52.webp', 'img/decks/nordicos/10.webp', 'img/decks/nordicos/11.webp', 'img/decks/nordicos/12.webp', 'img/decks/nordicos/23.webp', 'img/decks/nordicos/24.webp', 'img/decks/nordicos/25.webp', 'img/decks/nordicos/36.webp', 'img/decks/nordicos/37.webp', 'img/decks/nordicos/38.webp', 'img/decks/nordicos/49.webp', 'img/decks/nordicos/50.webp', 'img/decks/nordicos/51.webp',
  'img/decks/samurai/52.webp', 'img/decks/samurai/10.webp', 'img/decks/samurai/11.webp', 'img/decks/samurai/12.webp', 'img/decks/samurai/23.webp', 'img/decks/samurai/24.webp', 'img/decks/samurai/25.webp', 'img/decks/samurai/36.webp', 'img/decks/samurai/37.webp', 'img/decks/samurai/38.webp', 'img/decks/samurai/49.webp', 'img/decks/samurai/50.webp', 'img/decks/samurai/51.webp',
  'img/decks/faraones/52.webp', 'img/decks/faraones/10.webp', 'img/decks/faraones/11.webp', 'img/decks/faraones/12.webp', 'img/decks/faraones/23.webp', 'img/decks/faraones/24.webp', 'img/decks/faraones/25.webp', 'img/decks/faraones/36.webp', 'img/decks/faraones/37.webp', 'img/decks/faraones/38.webp', 'img/decks/faraones/49.webp', 'img/decks/faraones/50.webp', 'img/decks/faraones/51.webp',
  'voice/r1-a.m4a', 'voice/r1-b.m4a', 'voice/r1-c.m4a', 'voice/r2-a.m4a', 'voice/r2-b.m4a', 'voice/r2-c.m4a', 'voice/r3-a.m4a', 'voice/r3-b.m4a', 'voice/r3-c.m4a', 'voice/r4-a.m4a', 'voice/r4-b.m4a', 'voice/r4-c.m4a', 'voice/r5-a.m4a', 'voice/r5-b.m4a', 'voice/r5-c.m4a', 'voice/r6-a.m4a', 'voice/r6-b.m4a', 'voice/r6-c.m4a', 'voice/r7-a.m4a', 'voice/r7-b.m4a', 'voice/r7-c.m4a', 'voice/r8-a.m4a', 'voice/r8-b.m4a', 'voice/r8-c.m4a', 'voice/r9-a.m4a', 'voice/r9-b.m4a', 'voice/r9-c.m4a', 'voice/r10-a.m4a', 'voice/r10-b.m4a', 'voice/r10-c.m4a', 'voice/b1.m4a', 'voice/b2.m4a', 'voice/b3.m4a', 'voice/b4.m4a', 'voice/b5.m4a', 'voice/b6.m4a', 'voice/b7.m4a', 'voice/b8.m4a', 'voice/g1.m4a', 'voice/g2.m4a', 'voice/g3.m4a', 'voice/p1.m4a', 'voice/p2.m4a', 'voice/p3.m4a', 'voice/e1.m4a',
  'voice/k1.m4a', 'voice/k2.m4a', 'voice/k3.m4a', 'voice/k4.m4a', 'voice/t1-a.m4a', 'voice/t1-b.m4a', 'voice/t10-a.m4a', 'voice/t10-b.m4a', 'voice/t2-a.m4a', 'voice/t2-b.m4a', 'voice/t3-a.m4a', 'voice/t3-b.m4a', 'voice/t4-a.m4a', 'voice/t4-b.m4a', 'voice/t5-a.m4a', 'voice/t5-b.m4a', 'voice/t6-a.m4a', 'voice/t6-b.m4a', 'voice/t7-a.m4a', 'voice/t7-b.m4a', 'voice/t8-a.m4a', 'voice/t8-b.m4a', 'voice/t9-a.m4a', 'voice/t9-b.m4a', 'voice/t9-c.m4a', 'voice/t9-d.m4a', 'voice/v1-a.m4a', 'voice/v1-b.m4a', 'voice/v2-a.m4a', 'voice/v2-b.m4a', 'voice/v3-a.m4a', 'voice/v3-b.m4a', 'voice/v4-a.m4a', 'voice/v4-b.m4a', 'voice/v5-a.m4a', 'voice/v5-b.m4a', 'voice/vg1.m4a', 'voice/vg2.m4a', 'voice/vg3.m4a', 'voice/vg4.m4a', 'voice/vp1.m4a', 'voice/vp2.m4a', 'voice/te1.m4a', 'voice/tg1.m4a', 'voice/tg2.m4a', 'voice/tg3.m4a', 'voice/tg4.m4a', 'voice/tg5.m4a', 'voice/tp1.m4a', 'voice/tp2.m4a', 'voice/tp3.m4a',
  'voice/d25.m4a', 'voice/d26.m4a', 'voice/d27.m4a', 'voice/d35.m4a', 'voice/d36.m4a', 'voice/d45.m4a', 'voice/d46.m4a', 'voice/d47.m4a', 'voice/d48.m4a', 'voice/da1.m4a', 'voice/da2.m4a', 'voice/da3.m4a', 'voice/da4.m4a', 'voice/da5.m4a', 'voice/da6.m4a', 'voice/da7.m4a', 'voice/db1.m4a', 'voice/db2.m4a', 'voice/db3.m4a', 'voice/db4.m4a', 'voice/db5.m4a', 'voice/db6.m4a', 'voice/db7.m4a', 'voice/di10.m4a', 'voice/di11.m4a', 'voice/di5.m4a', 'voice/di6.m4a', 'voice/di7.m4a', 'voice/di8.m4a', 'voice/di9.m4a', 'voice/do1.m4a', 'voice/do2.m4a', 'voice/do3.m4a',
  'voice/d11.m4a', 'voice/d12.m4a', 'voice/d13.m4a', 'voice/d14.m4a', 'voice/d21.m4a', 'voice/d23.m4a', 'voice/d24.m4a', 'voice/d31.m4a', 'voice/d32.m4a', 'voice/d33.m4a', 'voice/d34.m4a', 'voice/d41.m4a', 'voice/d42.m4a', 'voice/d43.m4a', 'voice/d44.m4a', 'voice/de1.m4a', 'voice/df1.m4a', 'voice/df2.m4a', 'voice/dg1.m4a', 'voice/dg2.m4a', 'voice/dg3.m4a', 'voice/di1.m4a', 'voice/di2.m4a', 'voice/di3.m4a', 'voice/di4.m4a', 'voice/dp1.m4a', 'voice/dp2.m4a', 'voice/dp3.m4a', 'voice/dp4.m4a',
  'js/main.js',
  'js/app/app.js', 'js/app/awake.js', 'js/app/characters.js', 'js/app/table.js', 'js/app/talker.js', 'js/app/feats.js', 'js/app/history.js', 'js/app/stars.js', 'js/app/decks.js', 'js/app/storage.js', 'js/app/updates.js', 'js/app/offline.js', 'js/app/release.js', 'js/app/announcer.js', 'js/app/tournament-run.js', 'js/app/setups.js', 'js/app/skins.js',
  'js/audio/index.js', 'js/audio/mixer.js', 'js/audio/fx.js', 'js/audio/cartas.wav', 'js/audio/music.js', 'js/audio/library.js', 'js/audio/songs.js', 'js/audio/voice.js', 'js/audio/playlist.js',
  'js/ai/clues.js', 'js/ai/cpu.js', 'js/ai/discard.js', 'js/ai/draw.js', 'js/ai/laydown.js', 'js/ai/layoff.js', 'js/ai/levels.js', 'js/ai/memory.js', 'js/ai/outlook.js', 'js/ai/reader.js', 'js/ai/styles.js',
  'js/engine/cards.js', 'js/engine/cost.js', 'js/engine/game.js', 'js/engine/melds.js', 'js/engine/rng.js', 'js/engine/rules.js', 'js/engine/scoring.js', 'js/engine/solver.js', 'js/engine/tournament.js',
  'js/talk/chronicle.js', 'js/talk/dialogue.js', 'js/talk/director.js', 'js/talk/past.js', 'js/talk/phrases.js', 'js/talk/scenes.js', 'js/talk/voices/base.js', 'js/talk/voices/clasica.js', 'js/talk/voices/eliminatoria.js', 'js/talk/voices/idle.js', 'js/talk/voices/index.js', 'js/talk/voices/invertido.js', 'js/talk/voices/torneo.js',
  'js/ui/anim.js', 'js/ui/card-view.js', 'js/ui/deck.js', 'js/ui/deck-styles.js', 'js/ui/deck-picker.js', 'js/ui/dialogs.js', 'js/ui/dnd.js', 'js/ui/dom.js', 'js/ui/figures.js', 'js/ui/feats.js', 'js/ui/finale.js', 'js/ui/icons.js', 'js/ui/game-mode.js', 'js/ui/option-dialog.js', 'js/ui/profile.js', 'js/ui/segmented.js', 'js/ui/points.js', 'js/ui/menu.js', 'js/ui/rival-picker.js', 'js/ui/music-player.js', 'js/ui/round-end.js', 'js/ui/round-intro.js',  'js/ui/speech.js', 'js/ui/table-view.js', 'js/ui/toast.js', 'js/ui/turn-sign.js', 'js/ui/bracket.js', 'js/ui/duel-end.js', 'js/app/unlocks.js', 'js/app/kept.js', 'js/ui/prizes.js',
];
// En desarrollo manda la red, para ver los cambios al recargar; sin red también usa la caché.
const DEV = ['localhost', '127.0.0.1'].includes(location.hostname);
const HOME = 'index.html';
const OWN = new Set(FILES.map((f) => new URL(f, location.href).href));

const sha = (data) => crypto.subtle.digest('SHA-256', data).then((b) => new Uint8Array(b));

async function install() {
  const cache = await caches.open(VERSION);
  // Cada archivo se guarda apenas llega: si la descarga se corta, la próxima vez sigue donde iba.
  const got = await Promise.allSettled(FILES.map(async (f) => {
    if (!DEV && await cache.match(f)) return;
    const res = await fetch(f, { cache: 'reload' });
    if (!res.ok) throw new Error(`${f}: ${res.status}`);
    await cache.put(f, res);
  }));
  const failed = got.find((x) => x.status === 'rejected');
  if (failed) throw failed.reason;
  if (!DEV) {
    // Si el servidor aún está publicando y entrega archivos viejos, se bota todo y se reintenta después.
    const hashes = await Promise.all(FILES.map(async (f) => sha(await (await cache.match(f)).arrayBuffer())));
    const all = await sha(await new Blob(hashes).arrayBuffer());
    const id = [...all].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
    if (VERSION !== `carioca-${id}`) { await caches.delete(VERSION); throw new Error('Versión incompleta'); }
  }
}

self.addEventListener('install', (e) => e.waitUntil(install()));

// La página decide cuándo cambiar de versión, para no cortar una partida.
self.addEventListener('message', (e) => { if (e.data === 'activar') self.skipWaiting(); });

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('carioca-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const path = url.href.split(/[?#]/)[0];
  const home = path === self.registration.scope;
  // Lo que no es del juego va directo a la red: una petición colgada aquí frenaría la actualización.
  if (!home && !OWN.has(path)) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const saved = () => cache.match(home ? HOME : request, { ignoreSearch: true });
    if (DEV) return fetch(request, { cache: 'no-cache' }).catch(async (err) => (await saved()) ?? Promise.reject(err));
    return (await saved()) ?? fetch(request);
  })());
});
