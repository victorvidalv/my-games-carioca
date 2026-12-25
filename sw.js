// Guarda el juego completo para que funcione sin conexión. Cada versión se descarga entera
// a su propia caché y se verifica antes de usarse: nunca se mezclan archivos de dos versiones.
// VERSION es la huella de FILES: la escribe `npm run sellar`.
const VERSION = 'carioca-cdc182b102a5';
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
  'img/decks/porcelana/back.webp', 'img/decks/porcelana/52.webp', 'img/decks/porcelana/0.webp', 'img/decks/porcelana/10.webp', 'img/decks/porcelana/11.webp', 'img/decks/porcelana/12.webp', 'img/decks/porcelana/13.webp', 'img/decks/porcelana/23.webp', 'img/decks/porcelana/24.webp', 'img/decks/porcelana/25.webp', 'img/decks/porcelana/26.webp', 'img/decks/porcelana/36.webp', 'img/decks/porcelana/37.webp', 'img/decks/porcelana/38.webp', 'img/decks/porcelana/39.webp', 'img/decks/porcelana/49.webp', 'img/decks/porcelana/50.webp', 'img/decks/porcelana/51.webp',
  'img/decks/austral/back.webp', 'img/decks/austral/52.webp', 'img/decks/austral/0.webp', 'img/decks/austral/10.webp', 'img/decks/austral/11.webp', 'img/decks/austral/12.webp', 'img/decks/austral/13.webp', 'img/decks/austral/23.webp', 'img/decks/austral/24.webp', 'img/decks/austral/25.webp', 'img/decks/austral/26.webp', 'img/decks/austral/36.webp', 'img/decks/austral/37.webp', 'img/decks/austral/38.webp', 'img/decks/austral/39.webp', 'img/decks/austral/49.webp', 'img/decks/austral/50.webp', 'img/decks/austral/51.webp',
  'img/decks/gala/back.webp', 'img/decks/gala/52.webp', 'img/decks/gala/0.webp', 'img/decks/gala/10.webp', 'img/decks/gala/11.webp', 'img/decks/gala/12.webp', 'img/decks/gala/13.webp', 'img/decks/gala/23.webp', 'img/decks/gala/24.webp', 'img/decks/gala/25.webp', 'img/decks/gala/26.webp', 'img/decks/gala/36.webp', 'img/decks/gala/37.webp', 'img/decks/gala/38.webp', 'img/decks/gala/39.webp', 'img/decks/gala/49.webp', 'img/decks/gala/50.webp', 'img/decks/gala/51.webp',
  'img/decks/medianoche/back.webp', 'img/decks/medianoche/52.webp', 'img/decks/medianoche/0.webp', 'img/decks/medianoche/10.webp', 'img/decks/medianoche/11.webp', 'img/decks/medianoche/12.webp', 'img/decks/medianoche/13.webp', 'img/decks/medianoche/23.webp', 'img/decks/medianoche/24.webp', 'img/decks/medianoche/25.webp', 'img/decks/medianoche/26.webp', 'img/decks/medianoche/36.webp', 'img/decks/medianoche/37.webp', 'img/decks/medianoche/38.webp', 'img/decks/medianoche/39.webp', 'img/decks/medianoche/49.webp', 'img/decks/medianoche/50.webp', 'img/decks/medianoche/51.webp',
  'voice/r1-a.m4a', 'voice/r1-b.m4a', 'voice/r1-c.m4a', 'voice/r2-a.m4a', 'voice/r2-b.m4a', 'voice/r2-c.m4a', 'voice/r3-a.m4a', 'voice/r3-b.m4a', 'voice/r3-c.m4a', 'voice/r4-a.m4a', 'voice/r4-b.m4a', 'voice/r4-c.m4a', 'voice/r5-a.m4a', 'voice/r5-b.m4a', 'voice/r5-c.m4a', 'voice/r6-a.m4a', 'voice/r6-b.m4a', 'voice/r6-c.m4a', 'voice/r7-a.m4a', 'voice/r7-b.m4a', 'voice/r7-c.m4a', 'voice/r8-a.m4a', 'voice/r8-b.m4a', 'voice/r8-c.m4a', 'voice/r9-a.m4a', 'voice/r9-b.m4a', 'voice/r9-c.m4a', 'voice/r10-a.m4a', 'voice/r10-b.m4a', 'voice/r10-c.m4a', 'voice/b1.m4a', 'voice/b2.m4a', 'voice/b3.m4a', 'voice/b4.m4a', 'voice/b5.m4a', 'voice/b6.m4a', 'voice/b7.m4a', 'voice/b8.m4a', 'voice/g1.m4a', 'voice/g2.m4a', 'voice/g3.m4a', 'voice/p1.m4a', 'voice/p2.m4a', 'voice/p3.m4a', 'voice/e1.m4a',
  'voice/k1.m4a', 'voice/k2.m4a', 'voice/k3.m4a', 'voice/k4.m4a', 'voice/t1-a.m4a', 'voice/t1-b.m4a', 'voice/t10-a.m4a', 'voice/t10-b.m4a', 'voice/t2-a.m4a', 'voice/t2-b.m4a', 'voice/t3-a.m4a', 'voice/t3-b.m4a', 'voice/t4-a.m4a', 'voice/t4-b.m4a', 'voice/t5-a.m4a', 'voice/t5-b.m4a', 'voice/t6-a.m4a', 'voice/t6-b.m4a', 'voice/t7-a.m4a', 'voice/t7-b.m4a', 'voice/t8-a.m4a', 'voice/t8-b.m4a', 'voice/t9-a.m4a', 'voice/t9-b.m4a', 'voice/t9-c.m4a', 'voice/t9-d.m4a', 'voice/v1-a.m4a', 'voice/v1-b.m4a', 'voice/v2-a.m4a', 'voice/v2-b.m4a', 'voice/v3-a.m4a', 'voice/v3-b.m4a', 'voice/v4-a.m4a', 'voice/v4-b.m4a', 'voice/v5-a.m4a', 'voice/v5-b.m4a', 'voice/vg1.m4a', 'voice/vg2.m4a', 'voice/vg3.m4a', 'voice/vg4.m4a', 'voice/vp1.m4a', 'voice/vp2.m4a', 'voice/te1.m4a', 'voice/tg1.m4a', 'voice/tg2.m4a', 'voice/tg3.m4a', 'voice/tg4.m4a', 'voice/tg5.m4a', 'voice/tp1.m4a', 'voice/tp2.m4a', 'voice/tp3.m4a',
  'voice/d11.m4a', 'voice/d12.m4a', 'voice/d13.m4a', 'voice/d14.m4a', 'voice/d21.m4a', 'voice/d22.m4a', 'voice/d23.m4a', 'voice/d24.m4a', 'voice/d31.m4a', 'voice/d32.m4a', 'voice/d33.m4a', 'voice/d34.m4a', 'voice/d41.m4a', 'voice/d42.m4a', 'voice/d43.m4a', 'voice/d44.m4a', 'voice/de1.m4a', 'voice/df1.m4a', 'voice/df2.m4a', 'voice/dg1.m4a', 'voice/dg2.m4a', 'voice/dg3.m4a', 'voice/di1.m4a', 'voice/di2.m4a', 'voice/di3.m4a', 'voice/di4.m4a', 'voice/dp1.m4a', 'voice/dp2.m4a', 'voice/dp3.m4a', 'voice/dp4.m4a',
  'js/main.js',
  'js/app/app.js', 'js/app/awake.js', 'js/app/characters.js', 'js/app/chatter.js', 'js/app/table.js', 'js/app/history.js', 'js/app/stars.js', 'js/app/decks.js', 'js/app/storage.js', 'js/app/updates.js', 'js/app/release.js', 'js/app/announcer.js', 'js/app/tournament-run.js', 'js/app/setups.js', 'js/app/skins.js', 'js/app/skin-lines.js',
  'js/audio/index.js', 'js/audio/mixer.js', 'js/audio/fx.js', 'js/audio/music.js', 'js/audio/library.js', 'js/audio/songs.js', 'js/audio/voice.js',
  'js/ai/clues.js', 'js/ai/cpu.js', 'js/ai/discard.js', 'js/ai/draw.js', 'js/ai/laydown.js', 'js/ai/layoff.js', 'js/ai/levels.js', 'js/ai/memory.js', 'js/ai/outlook.js', 'js/ai/reader.js', 'js/ai/styles.js',
  'js/engine/cards.js', 'js/engine/cost.js', 'js/engine/game.js', 'js/engine/melds.js', 'js/engine/rng.js', 'js/engine/rules.js', 'js/engine/scoring.js', 'js/engine/solver.js', 'js/engine/tournament.js',
  'js/ui/anim.js', 'js/ui/card-view.js', 'js/ui/deck.js', 'js/ui/deck-styles.js', 'js/ui/deck-glyphs.js', 'js/ui/deck-picker.js', 'js/ui/pips.js', 'js/ui/dialogs.js', 'js/ui/dnd.js', 'js/ui/dom.js', 'js/ui/figures.js', 'js/ui/finale.js', 'js/ui/icons.js', 'js/ui/game-mode.js', 'js/ui/option-dialog.js', 'js/ui/profile.js', 'js/ui/segmented.js', 'js/ui/points.js', 'js/ui/menu.js', 'js/ui/rival-picker.js', 'js/ui/music-player.js', 'js/ui/round-end.js', 'js/ui/round-intro.js',  'js/ui/speech.js', 'js/ui/table-view.js', 'js/ui/toast.js', 'js/ui/turn-sign.js', 'js/ui/bracket.js', 'js/ui/duel-end.js', 'js/app/unlocks.js', 'js/ui/prizes.js',
];
// En desarrollo manda la red, para ver los cambios al recargar; sin red también usa la caché.
const DEV = ['localhost', '127.0.0.1'].includes(location.hostname);
const HOME = 'index.html';
const OWN = new Set(FILES.map((f) => new URL(f, location.href).href));

const sha = (data) => crypto.subtle.digest('SHA-256', data).then((b) => new Uint8Array(b));

async function install() {
  const responses = await Promise.all(FILES.map(async (f) => {
    const res = await fetch(f, { cache: 'reload' });
    if (!res.ok) throw new Error(`${f}: ${res.status}`);
    return res;
  }));
  if (!DEV) {
    // Si el servidor aún está publicando y entrega archivos viejos, falla y se reintenta después.
    const hashes = await Promise.all(responses.map(async (r) => sha(await r.clone().arrayBuffer())));
    const all = await sha(await new Blob(hashes).arrayBuffer());
    const id = [...all].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
    if (VERSION !== `carioca-${id}`) throw new Error('Versión incompleta');
  }
  const cache = await caches.open(VERSION);
  await Promise.all(FILES.map((f, i) => cache.put(f, responses[i])));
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
