// Lo que se gana jugando: canciones, nivel, medallas y los premios por abrir. Que nadie pierda nada, que cada premio se abra una sola vez y que todo funcione sin conexión.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { addClaims, cleanClaims } from '../js/app/claims.js';
import { DECKS } from '../js/app/decks.js';
import { addDeed, cleanDeeds, joinDeeds, readDeeds } from '../js/app/deeds.js';
import { levelOf, starsAt, TOP } from '../js/app/level.js';
import { listChallenges, TOTAL_MEDALS } from '../js/app/medals.js';
import { mergeProgress, sumsOf } from '../js/app/merge.js';
import { nextUp } from '../js/app/next-up.js';
import { cleanProgress } from '../js/app/progress.js';
import { Rewards } from '../js/app/rewards.js';
import { FIRST, nextSong, openSongs } from '../js/app/songbook.js';
import { readAll, replaceAll } from '../js/app/storage.js';
import { Trophies } from '../js/app/trophies.js';
import { ROAD as RIVALS } from '../js/app/unlocks.js';
import { getTheme, ROAD, THEMES } from '../js/audio/songs.js';
import { SCORING } from '../js/engine/scoring.js';

const data = new Map();
globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k) };
const put = (all) => { data.clear(); for (const [k, v] of Object.entries(all)) data.set(k, JSON.stringify(v)); };
/** Abre el juego con eso guardado, como lo hace la app. */
const open = (all) => { if (all) put(all); return new Rewards(new Trophies()); };
beforeEach(() => data.clear());

const OLD = Object.fromEntries(readdirSync('tests/avances').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`tests/avances/${f}`, 'utf8'))]));
/** Los mazos que llegaron con los premios: nadie los tenía. */
const NEW_DECKS = ['griegos', 'piratas', 'sultanes', 'mayas'];
const DEVICE = 'carioca.equipo', LEVELS = ['facil', 'normal', 'dificil', 'experto'];
/** Un avance con al menos n estrellas en Individual. */
const withStars = (n) => ({ 'carioca.estrellas': Object.fromEntries(RIVALS.clasica.map((id, i) => [id, LEVELS.slice(0, Math.max(0, Math.min(4, n - i * 4)))]).filter(([, won]) => won.length)) });

// ── Canciones ─────────────────────────────────────────────────────────────

test('se parte con cinco canciones de estilos distintos, y se abre una cada dos partidas hasta tenerlas todas', () => {
  assert.equal(openSongs(0).length, FIRST);
  assert.equal(new Set(openSongs(0).map((id) => getTheme(id).style)).size, FIRST);
  assert.deepEqual([...ROAD].sort(), THEMES.map((t) => t.id).sort(), 'todas se abren alguna vez');
  const counts = Array.from({ length: 140 }, (_, n) => openSongs(n).length);
  counts.slice(1).forEach((n, i) => assert.ok(n >= counts[i] && n - counts[i] <= 1));
  assert.deepEqual(counts.slice(0, 7), [5, 6, 6, 7, 7, 8, 8]);
  assert.equal(counts.at(-1), THEMES.length);
  for (let n = 0; n < counts.length; n++) {
    const left = nextSong(n);
    if (left === null) assert.equal(counts[n], THEMES.length);
    else { assert.ok(left === 1 || left === 2); assert.equal(openSongs(n + left).length, counts[n] + 1); assert.equal(openSongs(n + left - 1).length, counts[n]); }
  }
});

test('se abre una canción ganando o perdiendo, en cualquier modo, y se anuncia una sola vez', () => {
  const rewards = open(), told = [];
  for (const [mode, won] of [['clasica', false], ['torneo', true], ['eliminatoria', false], ['invertido', false], ['calle', true]]) { rewards.finished(mode, won); told.push(rewards.newSongs()); }
  assert.deepEqual(told.map((x) => x.length), [1, 0, 1, 0, 1]);
  assert.deepEqual(told.flat(), ROAD.slice(FIRST, FIRST + 3));
  assert.deepEqual(open().newSongs(), [], 'al volver a abrir no se repite');
  assert.deepEqual([rewards.deeds.games, rewards.deeds.won], [5, 2]);
});

// ── Nivel ─────────────────────────────────────────────────────────────────

test('el nivel sólo sube con las estrellas, y dice bien cuántas faltan', () => {
  for (let stars = 0, was = 0; stars < 400; stars++) {
    const { level, from, to, left, part } = levelOf(stars);
    assert.ok(level >= was && level <= TOP); was = level;
    if (to === null) { assert.deepEqual([level, left, part], [TOP, 0, 1]); continue; }
    assert.ok(from <= stars && stars < to && part >= 0 && part < 1);
    assert.equal(levelOf(stars + left).level, level + 1);
  }
  assert.deepEqual([1, 2, 3, 4].map(starsAt), [0, 2, 5, 9]);
});

// ── Medallas ──────────────────────────────────────────────────────────────

const facts = (more) => ({ played: 0, wins: {}, won: 0, best: 0, stars: {}, feats: new Trophies().feats, ...more });
test('cada medalla se gana justo al completar lo que pide, y una abierta no se pierde aunque después se pida más', () => {
  assert.equal(TOTAL_MEDALS, 24);
  const at = (f, id) => listChallenges(facts(f)).find((c) => c.id === id);
  assert.deepEqual([24, 25, 99, 100, 250].map((played) => at({ played }, 'mesa').won), [0, 1, 1, 2, 3]);
  assert.deepEqual([2, 3, 5, 8].map((best) => at({ best }, 'racha').won), [0, 1, 2, 3]);
  const everywhere = (n) => Object.fromEntries(Object.keys(SCORING).map((id) => [id, n]));
  assert.deepEqual([{ clasica: 40 }, everywhere(1), everywhere(5), everywhere(15)].map((wins) => at({ wins }, 'modos').won), [0, 1, 2, 3], 'ganar mucho en uno no completa los demás');
  assert.equal(listChallenges(facts(), ['mesa-plata']).find((c) => c.id === 'mesa').won, 2);
  for (const c of listChallenges(facts({ played: 60, best: 4 }))) assert.ok(c.have <= c.goal && c.about && c.medals.length === 3, c.id);
});

// ── Partidas por equipo ───────────────────────────────────────────────────

test('las partidas jugadas sin conexión en dos equipos se suman sin repetirse, en cualquier orden', () => {
  let a = null, b = null;
  for (const won of [true, true, false]) a = addDeed(a, 'AAAA', 'clasica', won);
  for (const won of [true, true, true, true]) b = addDeed(b, 'BBBB', 'invertido', won);
  const both = joinDeeds(a, b);
  assert.deepEqual(readDeeds(both), { games: 7, wins: { clasica: 2, invertido: 4 }, won: 6, best: 4 });
  assert.deepEqual(readDeeds(joinDeeds(joinDeeds(b, a), both)), readDeeds(both));
  const later = addDeed(both, 'AAAA', 'clasica', true);
  assert.equal(readDeeds(joinDeeds(both, later)).games, 8, 'queda lo más nuevo de cada equipo');
});

test('lo dañado no rompe nada', () => {
  for (const bad of [null, 5, 'x', [], { by: 3 }, { by: { AAAA: { n: -1 }, 'no vale': { n: 2 }, BBBB: null, CCCC: { n: 2, wins: { clasica: 'x' }, run: 9 } } }]) {
    const { games, best } = readDeeds(bad);
    assert.ok(Number.isInteger(games) && Number.isInteger(best));
    put({ 'carioca.hazanas': bad, 'carioca.premios': bad });
    const rewards = open(); // con lo dañado se abre igual, y se puede seguir
    rewards.finished('clasica', true);
    assert.ok(rewards.songs.length >= FIRST && rewards.waiting.count >= 0);
  }
  assert.deepEqual(cleanClaims({ mazos: ['a', 'a', 3], medallas: 'x' }), { mazos: ['a'], medallas: [], canciones: [] });
  assert.deepEqual(cleanDeeds({ by: { AAAA: { n: 3, wins: {}, run: 4, best: 1 } } }).by.AAAA.best, 4);
});

// ── Premios por abrir ─────────────────────────────────────────────────────

test('un mazo ganado queda por abrir, se abre una vez y ya se puede usar aunque no se haya abierto', () => {
  const rewards = open(withStars(DECKS[1].stars - 1));
  assert.deepEqual(rewards.waiting.mazos, []);
  data.set('carioca.estrellas', JSON.stringify(withStars(DECKS[1].stars)['carioca.estrellas']));
  const now = open();
  assert.deepEqual(now.waiting.mazos, [DECKS[1].id]);
  assert.ok(now.trophies.kept.mazos.includes(DECKS[1].id));
  now.claim('mazos', DECKS[1].id);
  assert.deepEqual([now.waiting.mazos, open().waiting.mazos], [[], []]);
});

test('la medalla de una racha queda por abrir, y el aviso cuenta sólo lo de la última partida', () => {
  const rewards = open();
  assert.equal(rewards.takeProgress(), null, 'sin terminar una partida no hay aviso');
  rewards.finished('clasica', true); rewards.finished('clasica', true);
  assert.equal(rewards.takeProgress().prizes, 0);
  rewards.finished('clasica', true);
  const { moved, prizes, stars } = rewards.takeProgress(), streak = moved.find((m) => m.challenge.id === 'racha');
  assert.deepEqual([prizes, streak.medal.id, stars.from, stars.to], [1, 'racha-bronce', 0, 0]);
  assert.equal(moved.find((m) => m.challenge.id === 'mesa').from, 2);
  assert.deepEqual(rewards.waiting.medallas, ['racha-bronce']);
  assert.equal(rewards.takeProgress(), null);
  rewards.claim('medallas', 'racha-bronce');
  assert.equal(open().waiting.count, 0);
});

test('Online suma como los demás: partidas, estrellas, canciones y nivel; pero no se propone a quien no lo juega', () => {
  const rewards = open(), rival = () => nextUp(open()).find((x) => x.kind === 'rival');
  assert.notEqual(rival().mode, 'calle');
  rewards.finished('calle', true);
  assert.deepEqual([rewards.deeds.won, rewards.newSongs().length], [1, 1]);
  put({ 'carioca.estrellas.calle': { howard: ['facil', 'normal'] } });
  assert.deepEqual([open().trophies.total, open().level.level, rival().mode, rival().note], [2, 2, 'calle', 'Falta 1 estrella en Online']);
});

test('siempre hay una meta a la vista, hasta tenerlo todo', () => {
  assert.deepEqual(nextUp(open()).map((x) => x.kind), ['song', 'rival', 'deck', 'medal']);
  for (const all of Object.values(OLD)) for (const x of nextUp(open(all))) assert.ok(x.title && x.note && !/NaN|undefined|-\d/.test(`${x.note} ${x.part ?? 0}`), x.note);
});

// ── Versiones anteriores y dos equipos ────────────────────────────────────

test('con lo guardado en cualquier versión anterior nadie pierde nada: conserva estrellas, personajes y mazos, y no se le regalan los que ya tenía', () => {
  for (const [version, all] of Object.entries(OLD)) {
    if (all['carioca.hazanas']) continue; // ya tenía premios: la prueba que sigue
    put(all);
    const before = new Trophies(), rewards = open(all);
    assert.deepEqual([rewards.trophies.total, rewards.trophies.kept], [before.total, before.kept], version);
    assert.deepEqual(rewards.waiting.mazos, rewards.trophies.kept.mazos.filter((id) => NEW_DECKS.includes(id)), version);
    assert.ok(rewards.level.level >= 1);
    assert.equal(rewards.songs.length, FIRST, 'todos parten con cinco canciones');
    assert.deepEqual(rewards.newSongs(), []);
    for (const [key, value] of Object.entries(all)) if (!/abiertos|estrellas|logros/.test(key)) assert.deepEqual(JSON.parse(data.get(key)), value, `${version}: ${key}`);
  }
});

test('lo guardado desde que hay premios sigue igual: las canciones, las medallas y los mazos abiertos', () => {
  const since = Object.entries(OLD).filter(([, all]) => all['carioca.hazanas']);
  assert.ok(since.length);
  for (const [version, all] of since) {
    const rewards = open(all), { canciones, medallas, mazos } = all['carioca.premios'];
    assert.deepEqual(rewards.newSongs(), [], version);
    assert.ok(canciones.every((id) => rewards.songs.includes(id)), `${version}: a nadie se le cierra una canción`);
    assert.ok([...mazos, ...medallas].every((id) => ![...rewards.waiting.mazos, ...rewards.waiting.medallas].includes(id)), version);
    assert.ok(mazos.every((id) => rewards.trophies.kept.mazos.includes(id)), version);
  }
});

test('un premio abierto en un equipo no vuelve a aparecer por abrir en el otro, ni una canción ya anunciada', () => {
  const one = { ...withStars(20), [DEVICE]: 'AAAA' };
  const a = open(one);
  for (let i = 0; i < 3; i++) a.finished('clasica', true);
  a.newSongs();
  const { mazos, medallas } = a.waiting;
  assert.deepEqual([mazos, medallas.includes('racha-bronce')], [['griegos'], true]);
  a.claim('mazos', 'griegos');
  for (const id of medallas) a.claim('medallas', id);
  const mine = cleanProgress(readAll()), songs = a.songs;
  const b = open({ [DEVICE]: 'BBBB' }); // un equipo nuevo, que además jugó algo sin conexión
  b.finished('torneo', false);
  b.newSongs();
  const theirs = cleanProgress(readAll());
  for (const [x, y] of [[mine, theirs], [theirs, mine]]) for (const sums of [null, sumsOf(mine), sumsOf(theirs)]) {
    replaceAll(mergeProgress(x, y, sums));
    const both = open();
    assert.equal(both.waiting.count, 0);
    assert.equal(both.deeds.games, 4);
    assert.ok(songs.every((id) => both.songs.includes(id)));
    assert.deepEqual(both.newSongs(), []);
  }
});

test('un equipo nuevo que toma un avance de antes de los premios no recibe de regalo los mazos que ya tenía', () => {
  open({ [DEVICE]: 'BBBB' });
  const fresh = cleanProgress(readAll()), before = cleanProgress(OLD['1.72']);
  before['carioca.abiertos'] = { ...before['carioca.abiertos'], mazos: ['clasico', 'caballeros', 'nordicos'] };
  for (const sums of [null, sumsOf(before), sumsOf(fresh)]) for (const [x, y] of [[fresh, before], [before, fresh]]) {
    replaceAll(mergeProgress(x, y, sums));
    const rewards = open();
    assert.ok(rewards.trophies.kept.mazos.includes('nordicos'));
    assert.ok(rewards.waiting.mazos.every((id) => NEW_DECKS.includes(id)));
  }
});

test('un mazo que llega en una versión nueva sí queda por abrir', () => {
  const rewards = open({ ...withStars(60), 'carioca.premios': { mazos: ['clasico'], medallas: [], canciones: [] } });
  assert.deepEqual(rewards.waiting.mazos, DECKS.filter((d) => d.stars && d.stars <= rewards.trophies.total).map((d) => d.id));
  assert.deepEqual(addClaims(cleanClaims({}), 'mazos', ['x', 'x']).mazos, ['x']);
});

test('el estilo de los premios no toca la mesa: ninguna clase suya se llama igual que una de ella', () => {
  const lead = (f) => new Set([...readFileSync(f, 'utf8').replace(/\/\*.*?\*\//gs, '').matchAll(/(?:^|[{},])\s*\.([\w-]+)(?=[^{}]*\{)/g)].map((m) => m[1]));
  const table = lead('css/table.css'), mine = [...lead('css/rewards.css')];
  assert.ok(table.has('who') && mine.includes('crest'));
  assert.deepEqual(mine.filter((name) => table.has(name)), []);
});
