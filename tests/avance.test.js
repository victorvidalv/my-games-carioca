// El avance en línea: que nada se pierda al juntar dos equipos, que lo dañado no entre y que lo guardado en versiones anteriores siga sirviendo.
// tests/avances/<versión>.json: lo que esas versiones dejaban guardado, jugando de verdad en cada una. No se tocan: son los avances que hay por ahí.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { mixed, playMatch } from './partida.js';
import { createRng } from '../js/engine/rng.js';
import { RELEASE } from '../js/app/release.js';
import { isSound } from '../js/save/sound.js';
import { cleanProgress, describeProgress, hasPlayed, isNewer, pack, unpack } from '../js/save/progress.js';
import { isChanged, mergeProgress, sumsOf } from '../js/save/merge.js';
import { openSave, summary } from '../js/save/saves.js';
import { GAME_KEYS, KEYS, PLAYS } from '../js/save/parts.js';
import { HERE, loadLink, readAll, replaceAll, saveStars, tryReplaced } from '../js/save/storage.js';
import { newCode, readCode, showCode } from '../js/save/save-code.js';
import { addPlay, addTime, cleanPlays, openPlays, readPlays, touchPlay } from '../js/rewards/plays.js';
import { Stopwatch } from '../js/app/stopwatch.js';
import { dayOf, readStats, spent } from '../js/ui/play-stats.js';

const data = new Map();
let room = Infinity; // letras que caben
globalThis.localStorage = {
  getItem: (k) => data.get(k) ?? null, removeItem: (k) => data.delete(k),
  setItem(k, v) { if ([...data].reduce((n, [x, y]) => n + (x === k ? 0 : y.length), v.length) > room) throw new Error('QuotaExceededError'); data.set(k, String(v)); },
};
const put = (all) => { data.clear(); for (const [k, v] of Object.entries(all)) data.set(k, JSON.stringify(v)); };
beforeEach(() => { room = Infinity; data.clear(); tryReplaced(() => {}); });

const copy = (x) => JSON.parse(JSON.stringify(x));
const OLD = Object.fromEntries(readdirSync('tests/avances').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`tests/avances/${f}`, 'utf8'))]));
const NOW = OLD['1.59'];
const with_ = (all, more) => ({ ...copy(all), ...copy(more) });

test('todo lo que el juego guarda está anotado: viaja con la persona o es sólo del equipo', () => {
  const session = ['carioca.actualizado', 'carioca.al-dia', 'carioca.rescate'], known = [...KEYS, ...HERE, ...session];
  for (const f of readdirSync('js', { recursive: true }).filter((x) => x.endsWith('.js')))
    for (const [, key] of readFileSync(`js/${f}`, 'utf8').matchAll(/['"`](carioca\.[a-z-]+)/g)) assert.ok(known.includes(key), `${key} (${f}) no está en KEYS ni en HERE`);
});

test('lo guardado en cada versión anterior pasa entero, y sus partidas se pueden seguir', () => {
  assert.ok(Object.keys(OLD).length >= 11);
  for (const [version, all] of Object.entries(OLD)) {
    const { data: got } = unpack(copy(pack(all, version)), RELEASE);
    assert.deepEqual(Object.keys(got).sort(), Object.keys(all).sort(), version);
    for (const [key, mode] of Object.entries(GAME_KEYS)) {
      if (!all[key]) continue;
      if (all[key].state) assert.ok(got[key].state, `${version}: se perdió la partida de ${mode}`);
      assert.ok(summary(openSave(mode, got[key])).label, `${version} ${mode}`);
    }
    assert.ok(describeProgress(got).stars >= 6, version);
  }
});

test('lo de la 1.72 y antes conserva su formato: el torneo era de Moderna, y lo demás es lo que se había elegido', () => {
  const told = (version, mode) => summary(openSave(mode, copy(OLD[version][Object.keys(GAME_KEYS).find((k) => GAME_KEYS[k] === mode)]))).label;
  for (const version of ['1.49', '1.59', '1.71', '1.72']) assert.match(told(version, 'eliminatoria'), /Moderna/, version);
  assert.match(told('1.71', 'torneo'), /Moderna/);
  assert.deepEqual(['clasica', 'torneo', 'invertido'].map((mode) => /Moderna/.test(told('1.72', mode))), [true, false, false]);
  assert.ok(Object.values(OLD).every((all) => !/Copa/.test(Object.values(GAME_KEYS).map((mode) => { const k = Object.keys(GAME_KEYS).find((x) => GAME_KEYS[x] === mode); return all[k] ? summary(openSave(mode, copy(all[k]))).label : ''; }).join())));
});

test('una partida se puede seguir en cualquier momento, en todos los modos', () => {
  for (let g = 0; g < 12; g++) {
    let steps = 0;
    playMatch({ ...mixed(g), level: 'facil' }, (e, s) => { if (steps++ % 5 === 0) assert.ok(isSound(copy(s)), `${s.scoring}, ${s.phase}`); });
  }
});

test('lo dañado no entra: ni rompe la lectura ni deja una partida imposible', () => {
  const rng = createRng(77), junk = [null, -1, 1e9, '<img src=x onerror=alert(1)>', [], {}, true, NaN];
  let dropped = 0;
  for (let i = 0; i < 1500; i++) {
    const all = copy(Object.values(OLD)[i % Object.keys(OLD).length]);
    let at = all, key = null, parent = null;
    for (let deep = 0; at && typeof at === 'object' && (deep === 0 || rng() < .8); deep++) { const keys = Object.keys(at); if (!keys.length) break; parent = at; key = keys[Math.floor(rng() * keys.length)]; at = at[key]; }
    parent[key] = junk[Math.floor(rng() * junk.length)];
    const { data: got } = unpack(copy(pack(all, '1.40')), RELEASE);
    for (const [k, mode] of Object.entries(GAME_KEYS)) { if (!got[k]) { dropped++; continue; } const save = openSave(mode, got[k]); assert.ok(save); summary(save); if (got[k].state) assert.ok(isSound(got[k].state)); }
    describeProgress(got);
    mergeProgress(cleanProgress(NOW), got, null);
  }
  assert.ok(dropped > 50);
  for (const box of [null, 5, [], {}, { app: 'otro', version: '1.2', data: {} }, { app: 'carioca', version: '1.x', data: {} }, { app: 'carioca', version: '1.2', data: [] }]) assert.equal(unpack(box, RELEASE).trouble, 'ajeno');
});

test('lo de una versión más nueva no se toca', () => {
  assert.deepEqual([isNewer('1.60', '1.9'), isNewer('1.60', '1.60'), isNewer('2.0', '1.99'), isNewer('1.59', '1.60')], [true, false, true, false]);
  const [major, minor] = RELEASE.split('.').map(Number);
  assert.equal(unpack(pack(NOW, `${major}.${minor + 1}`), RELEASE).trouble, 'nuevo');
});

test('juntar suma estrellas, logros y lo abierto: nunca bajan, en ningún orden', () => {
  const a = { 'carioca.estrellas': { ruby: ['facil'], charlie: ['normal'] }, 'carioca.estrellas.eliminatoria': { facil: 5, normal: 2 }, 'carioca.abiertos': { clasica: ['ruby'], mazos: ['clasico'] }, 'carioca.logros': { wins: { facil: 3 }, pure: {}, sweeps: {}, before: 1, league: { dates: 4, streak: 4, best: { facil: 3 } } } };
  const b = { 'carioca.estrellas': { ruby: ['experto'] }, 'carioca.estrellas.eliminatoria': { facil: 1, normal: 4 }, 'carioca.abiertos': { clasica: ['grace'], torneo: ['ruby'], mazos: [] }, 'carioca.logros': { wins: { normal: 1 }, pure: { normal: 1 }, sweeps: {}, before: 0, league: { dates: 15, streak: 1, best: { facil: 9, normal: 1 } } } };
  for (const sums of [null, sumsOf(a), sumsOf(b), {}]) for (const [x, y] of [[a, b], [b, a]]) {
    const out = mergeProgress(x, y, sums);
    assert.deepEqual([out['carioca.estrellas'].ruby.toSorted(), out['carioca.estrellas'].charlie], [['experto', 'facil'], ['normal']]);
    assert.deepEqual([out['carioca.estrellas.eliminatoria'].facil, out['carioca.estrellas.eliminatoria'].normal], [5, 4]);
    assert.deepEqual([out['carioca.abiertos'].clasica.toSorted(), out['carioca.abiertos'].torneo, out['carioca.abiertos'].mazos], [['grace', 'ruby'], ['ruby'], ['clasico']]);
    const { wins, pure, league } = out['carioca.logros'];
    assert.deepEqual([wins.facil, wins.normal, pure.normal, league.dates, league.streak, league.best.facil, league.best.normal], [3, 1, 1, 15, 4, 3, 1]);
    assert.ok(!isChanged(mergeProgress(out, x, sums), sumsOf(out)), 'juntar de nuevo no cambia nada');
  }
});

test('un equipo nuevo toma lo que hay en línea, y uno con avance que se conecta por primera vez lo sube', () => {
  const mine = cleanProgress(NOW), empty = { 'carioca.ajustes': { name: 'Tú', avatar: 'risa', volume: .2, scoring: 'clasica' }, 'carioca.abiertos': { mazos: ['clasico'] } };
  const out = mergeProgress(empty, mine, null);
  for (const key of Object.keys(mine).filter((k) => !/ajustes|logros|abiertos|eliminatoria$/.test(k))) assert.deepEqual(out[key], mine[key], key);
  assert.deepEqual([out['carioca.ajustes'].name, out['carioca.ajustes'].avatar, out['carioca.ajustes'].volume], ['Ana', 'lentes', .2]); // el volumen es de cada equipo
  assert.deepEqual(mergeProgress(mine, {}, null), mine);
});

test('lo que cambió en un solo lado manda, también si se terminó y ya no está', () => {
  const base = cleanProgress(NOW), sums = sumsOf(base), other = with_(base, { 'carioca.frases': ['x'] });
  delete other['carioca.partida'];
  other['carioca.ajustes'].name = 'Anita';
  const here = with_(base, { 'carioca.voz': { a: 'b' } });
  for (const out of [mergeProgress(here, other, sums), mergeProgress(other, here, sums)]) {
    assert.deepEqual([out['carioca.partida'], out['carioca.frases'], out['carioca.voz'], out['carioca.ajustes'].name], [undefined, ['x'], { a: 'b' }, 'Anita']);
    assert.deepEqual(out['carioca.partida.torneo'], base['carioca.partida.torneo']);
  }
});

test('si una partida avanzó en los dos equipos, queda la que va más adelante', () => {
  const base = cleanProgress(NOW);
  const later = (key, n) => { const all = copy(base); all[key].state.turnCount += n; return all; };
  const ahead = (key, x, y) => [mergeProgress(x, y, {})[key], mergeProgress(y, x, null)[key]];
  for (const key of Object.keys(GAME_KEYS)) if (base[key]?.state) for (const got of ahead(key, later(key, 3), later(key, 9))) assert.equal(got.state.turnCount, base[key].state.turnCount + 9, key);
  const tour = 'carioca.partida.invertido', { league } = base[tour];
  const table = Array.from({ length: 11 }, () => [[1, 1], [2, 0], [3, -1]]), at = (dates, tours = 0) => with_(base, { [tour]: { league: { ...league, tours, dates: Array(dates).fill(table) }, step: 'next' } });
  for (const got of ahead(tour, at(3), at(9))) assert.equal(got.league.dates.length, 9);
  for (const got of ahead(tour, at(15), at(1, 1))) assert.equal(got.league.tours, 1); // terminó uno y ya va en el siguiente
  const none = copy(base); delete none[tour];
  for (const got of ahead(tour, none, at(2))) assert.equal(got.league.dates.length, 2);
});

test('el volumen o la canción que suena no cuentan como un avance', () => {
  const base = cleanProgress(NOW), sums = sumsOf(base), next = copy(base);
  Object.assign(next['carioca.ajustes'], { volume: .9, at: 44, music: 'otra', paused: true, queue: 'tema' });
  assert.ok(!isChanged(next, sums));
  next['carioca.ajustes'].avatar = 'ala';
  assert.ok(isChanged(next, sums));
});

test('cambiar el avance es todo o nada, y si el juego no abre con el nuevo vuelve el de antes', () => {
  const before = OLD['1.49'], link = { key: 'K7M2P9XD', rev: 3 }, next = { ...link, rev: 8 }, failed = { ...link, bad: '8' };
  const start = () => { put(before); data.set('carioca.enlace', JSON.stringify(link)); };
  start();
  const full = [...data.values()].reduce((n, v) => n + v.length, 0);
  let done = 0;
  for (room = full; room < full * 3.4; room += 1500) { // sin espacio en cada paso posible
    tryReplaced(() => {});
    start();
    if (replaceAll(NOW, next, failed)) { done++; continue; }
    assert.deepEqual([readAll(), loadLink().rev], [before, 3]);
  }
  assert.ok(done > 0);
  room = Infinity;
  start();
  assert.ok(replaceAll(NOW, next, failed));
  saveStars('clasica', { ruby: ['facil'] }); // la pantalla de antes todavía está abierta
  assert.deepEqual(readAll(), NOW);
  tryReplaced(() => {});
  assert.deepEqual([readAll(), loadLink(), data.has('carioca.antes')], [NOW, next, false]);
  start();
  replaceAll(NOW, next, failed);
  let again = 0;
  tryReplaced(() => { throw new Error('no abre'); }, () => again++);
  assert.deepEqual([again, readAll(), loadLink()], [1, before, failed]);
  start();
  replaceAll(NOW, next, failed);
  data.delete('carioca.cargado'); data.delete('carioca.frases'); // se cortó a la mitad
  tryReplaced(() => {});
  assert.deepEqual([readAll(), loadLink()], [before, link]);
  data.clear();
  tryReplaced(() => {});
  assert.throws(() => tryReplaced(() => { throw new Error('otra cosa'); }), /otra cosa/);
});

test('el código se escribe como venga, y se muestra partido en dos', () => {
  for (const x of ['K7M2-P9XD', 'k7m2p9xd', ' K7M2 – p9xd\n', 'K7M2.P9XD']) assert.equal(readCode(x), 'K7M2P9XD', x);
  assert.equal(readCode('oil0-1111'), '01101111');
  for (const x of ['', null, 'K7M2', 'K7M2-P9XDA', 'K7M2-P9XU', 'K7M2-P9X/']) assert.equal(readCode(x), null, x);
  const many = Array.from({ length: 500 }, newCode);
  assert.ok(many.every((c) => readCode(showCode(c)) === c && /^\w{4}-\w{4}$/.test(showCode(c))));
  assert.equal(new Set(many).size, 500);
});

test('se guarda en línea recién cuando hay algo jugado, y el nombre es el que cada quien se puso', () => {
  for (const x of [{}, { 'carioca.ajustes': { name: 'Ana', volume: 1 } }, { 'carioca.frases': { a: 1 }, 'carioca.estrellas': {}, 'carioca.historial': [] }]) assert.equal(hasPlayed(x), false);
  for (const all of Object.values(OLD)) assert.equal(hasPlayed(all), true);
  assert.equal(hasPlayed({ 'carioca.estrellas': { ruby: ['facil'] } }), true);
  assert.deepEqual([describeProgress({ 'carioca.ajustes': { name: 'Tú' } }).name, describeProgress({ 'carioca.ajustes': { name: ' Ana ' } }).name, describeProgress({}).name], ['', 'Ana', '']);
});

const T = Date.parse('2026-12-26T18:00:00Z'), HOUR = 3600000;

test('las partidas se cuentan por equipo: al juntar no se repiten ni se pierden, y queda la fecha en que se jugó', () => {
  const ipad = addPlay(addPlay(openPlays(null, true, T), 'IPAD', T + HOUR), 'IPAD', T + 2 * HOUR), first = { [PLAYS]: ipad };
  const phone = mergeProgress({}, first, null), read = (x) => { const { games, since, played } = readPlays(x[PLAYS]); return { games, since, played }; }; // el teléfono se conecta y toma lo del iPad
  assert.deepEqual(read(phone), { games: 2, since: T, played: T + 2 * HOUR });
  const sums = sumsOf(first), here = { [PLAYS]: addPlay(ipad, 'IPAD', T + 9 * HOUR) }, away = { [PLAYS]: addPlay(addPlay(phone[PLAYS], 'FONO', T + 3 * HOUR), 'FONO', T + 5 * HOUR) }; // los dos juegan sin conexión
  for (const s of [sums, null, {}]) for (const [x, y] of [[here, away], [away, here]]) {
    const out = mergeProgress(x, y, s);
    assert.deepEqual(read(out), { games: 5, since: T, played: T + 9 * HOUR });
    assert.ok(!isChanged(mergeProgress(mergeProgress(out, x, s), y, s), sumsOf(out)), 'juntar de nuevo no suma');
  }
  assert.deepEqual(readPlays(mergeProgress(first, {}, sums)[PLAYS]).games, 2); // allá volvieron a una copia de antes: no se pierde
});

test('jugar anota la fecha a lo más una vez por minuto, y no suma partidas', () => {
  const one = touchPlay(null, 'IPAD', T);
  assert.deepEqual(readPlays(one), { games: 0, since: null, time: 0, timed: null, played: T });
  assert.equal(touchPlay(one, 'IPAD', T + 59000), one);
  assert.equal(readPlays(touchPlay(one, 'IPAD', T + 60000)).played, T + 60000);
  assert.equal(readPlays(touchPlay(one, 'IPAD', T - 9 * HOUR)).played, T - 9 * HOUR); // el reloj estaba adelantado y se corrigió
});

test('de lo jugado antes no se inventa un número: se dice desde cuándo se cuenta', () => {
  assert.equal(openPlays(null, false, T), null);
  for (const [version, all] of Object.entries(OLD)) {
    if (!isNewer('1.64', version)) continue; // desde la 1.64 se cuentan
    assert.deepEqual(readPlays(openPlays(all[PLAYS] ?? null, hasPlayed(all), T)), { games: 0, since: T, time: 0, timed: T, played: null });
    const { games, played } = describeProgress(all);
    assert.deepEqual([games, played], [0, null]);
  }
  for (const bad of [5, [], {}, { by: 3 }, { since: 'ayer', by: { a: { n: -1, at: 3 }, b: { n: 2 }, '<b>': { n: 1, at: 1 } } }]) assert.deepEqual(readPlays(cleanPlays(bad)), { games: 0, since: null, time: 0, timed: null, played: null });
  assert.equal(hasPlayed({ [PLAYS]: addPlay(null, 'IPAD', T) }), true); // quien sólo juega en el multijugador también se guarda
  assert.deepEqual([dayOf(T, T), dayOf(T - 24 * HOUR, T), dayOf(T - 72 * HOUR, T), dayOf(T, T + 72 * 24 * HOUR)], ['hoy', 'ayer', '23 de dic', '26 de dic de 2026']);
});

test('el tiempo se cuenta por equipo: al juntar no se suma dos veces ni se pierde, y no mueve la fecha', () => {
  const MIN = 60000, ipad = addTime(addPlay(null, 'IPAD', T), 'IPAD', 50 * MIN, T + 5 * HOUR);
  assert.deepEqual(readPlays(ipad), { games: 1, since: null, time: 50 * MIN, timed: null, played: T });
  assert.deepEqual(readPlays(openPlays(ipad, true, T + HOUR)).timed, null); // quien parte en esta versión lo tiene completo
  const phone = addTime(addPlay(ipad, 'FONO', T + HOUR), 'FONO', 30 * MIN, T + HOUR), more = addTime(ipad, 'IPAD', 10 * MIN, T + HOUR); // los dos juegan sin conexión
  for (const [x, y] of [[phone, more], [more, phone]]) {
    const out = mergeProgress({ [PLAYS]: x }, { [PLAYS]: y }, sumsOf({ [PLAYS]: ipad }));
    assert.deepEqual([readPlays(out[PLAYS]).time, readPlays(mergeProgress(out, { [PLAYS]: x }, null)[PLAYS]).time], [90 * MIN, 90 * MIN]);
  }
});

test('lo contado en la 1.64 o después sigue igual al abrir esta versión, y el tiempo se cuenta desde ahí', () => {
  const old = { since: T - 9 * HOUR, by: { IPAD: { n: 7, at: T - HOUR }, FONO: { n: 2, at: T - 2 * HOUR } } }, open = openPlays(old, true, T);
  assert.deepEqual(readPlays(open), { games: 9, since: T - 9 * HOUR, time: 0, timed: T, played: T - HOUR });
  assert.deepEqual(readPlays(openPlays({ by: old.by }, true, T)).timed, T);
  const played = addPlay(addTime(open, 'IPAD', 600000, T + HOUR), 'IPAD', T + HOUR);
  assert.deepEqual(openPlays(played, true, T + 99 * HOUR), played);
  // En línea todavía está lo de antes, o el otro equipo se actualiza después.
  for (const [x, y] of [[played, old], [old, played], [played, openPlays(old, true, T + 50 * HOUR)]]) assert.deepEqual(readPlays(mergeProgress({ [PLAYS]: x }, { [PLAYS]: y }, null)[PLAYS]), { games: 10, since: T - 9 * HOUR, time: 600000, timed: T, played: T + HOUR });
});

test('el reloj corre sólo con la mesa abierta, en pantalla y con alguien ahí', () => {
  let now = 1000.4;
  const w = new Stopwatch(() => now), after = (minutes) => { now += minutes * 60000; }, took = () => Math.round(w.take() / 6000) / 10;
  after(3); assert.equal(took(), 0); // en el inicio
  w.start(); after(2); w.touch(); after(1); w.start(); assert.equal(took(), 3);
  assert.equal(took(), 0); // no se cuenta dos veces
  w.show(false); after(600); w.show(true); after(1); assert.equal(took(), 1); // el iPad bloqueado, toda la noche
  after(90); assert.equal(took(), 4); // olvidado sobre la mesa: hasta cinco minutos desde el último toque
  after(90); w.touch(); after(1); assert.equal(took(), 1);
  w.stop(); after(9); w.touch(); assert.equal(took(), 0);
  w.show(false); w.start(); after(9); assert.equal(took(), 0);
});

test('lo jugado se lee en tres cifras, y se dice desde cuándo se cuenta', () => {
  assert.deepEqual([0, 59999, 60000, 45 * 60000, HOUR, 3 * HOUR + 5 * 60000, 123 * HOUR].map(spent), ['0 min', '0 min', '1 min', '45 min', '1 h', '3 h 5 min', '123 h']);
  const read = (x, now = T) => { const { stats, note } = readStats(x, now); return [...stats.map(([, value]) => value), note]; }, at = new Date(T).getHours() + ':00';
  assert.deepEqual(read({ games: 12, since: T - 72 * HOUR, time: 2 * HOUR, timed: T, played: T - 24 * HOUR }), ['2 h', '12', `ayer, ${at}`, 'Se cuenta: tiempo desde hoy · partidas desde el 23 de dic']);
  assert.deepEqual(read({ games: 0, since: T, time: 0, timed: T, played: null }), ['0 min', '0', 'todavía no', 'Se cuenta desde hoy']);
  assert.deepEqual(read({ games: 1, since: null, time: 60000, timed: null, played: T }), ['1 min', '1', `hoy, ${at}`, '']);
  assert.deepEqual(read({ games: 3, since: null, time: null, timed: null, played: T }), ['sin datos', '3', `hoy, ${at}`, '']); // su equipo sigue en una versión anterior
  assert.deepEqual(read({ games: null }), ['sin datos', 'sin datos', 'sin datos', '']);
});

test('la partida en línea se cuenta apenas llega, sin esperar a mostrarla', () => {
  const table = readFileSync('js/modes/online/table.js', 'utf8');
  for (const where of ['receive(m) {', 'start() {']) assert.match(table.slice(table.indexOf(where), table.indexOf(where) + 160), /this\.#count\(/, where);
});
