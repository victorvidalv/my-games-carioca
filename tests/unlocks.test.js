import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, cleanCast, getCharacter, MAX_RIVALS } from '../js/app/characters.js';
import { FREE, isOpen, needOf, NEEDS, nextIn, openCast, openedBy, ROAD } from '../js/app/unlocks.js';
import { cleanFeats } from '../js/app/feats.js';
import { addStars, cleanStars, countStars, newStars } from '../js/app/stars.js';
import { cleanSetups, keepSetup, openSetups, setupOf } from '../js/app/setups.js';
import { byDuel, byLeague, SCORING } from '../js/engine/scoring.js';
import { cleanKept, keepOpen } from '../js/app/kept.js';
import { DECKS, isOpen as deckOpen, newDecks, openDeck } from '../js/app/decks.js';
import { LEVELS } from '../js/ai/levels.js';

const ids = CHARACTERS.map((c) => c.id), MODES = Object.keys(ROAD), none = cleanStars(null), feats0 = cleanFeats(null, {}), LEVEL_IDS = Object.keys(LEVELS);
const open = (mode, stars, kept) => ROAD[mode].filter((id) => isOpen(id, mode, stars, kept));
/** Tantas estrellas como se pida, con los primeros del camino. */
const some = (mode, n) => cleanStars(Object.fromEntries(ROAD[mode].map((id, i) => [id, LEVEL_IDS.slice(0, Math.max(0, n - 4 * i))])));

test('cada modo en que se eligen rivales tiene su orden con los 18, y el torneo y el tour los tienen a todos', () => {
  assert.deepEqual(MODES, Object.keys(SCORING).filter((id) => !byDuel(id) && !byLeague(id)));
  for (const mode of MODES) assert.deepEqual([...ROAD[mode]].sort(), [...ids].sort(), mode);
  assert.equal(FREE + NEEDS.length, ids.length);
  for (const id of ids) for (const mode of ['eliminatoria', 'invertido']) { assert.equal(needOf(id, mode), 0); assert.ok(isOpen(id, mode, undefined)); }
});

test('sin estrellas hay seis rivales, uno por forma de jugar, y están los que vienen elegidos de fábrica', () => {
  for (const mode of MODES) {
    const free = open(mode, none);
    assert.equal(free.length, FREE);
    assert.equal(new Set(free.map((id) => getCharacter(id, mode).plays)).size, FREE, mode);
    assert.deepEqual(openCast(cleanCast(null), mode, none), cleanCast(null));
  }
});

test('nunca se pide más de lo que dan dos niveles con los rivales ya abiertos, sin importar el orden', () => {
  assert.deepEqual(NEEDS, [2, 4, 6, 8, 11, 14, 17, 20, 23, 26, 29, 32]);
  NEEDS.forEach((need, i) => assert.ok(need <= 2 * (FREE + i), `el ${i + 1}º pide ${need}`));
});

test('nadie se queda atascado: con dos niveles cualquiera y de a cuantos rivales sea, ganando se abren todos', () => {
  const pairs = LEVEL_IDS.flatMap((a, i) => LEVEL_IDS.slice(i + 1).map((b) => [a, b]));
  for (const mode of MODES) for (const pair of pairs) for (let seats = 1; seats <= MAX_RIVALS; seats++) {
    let stars = none, wins = 0;
    while (nextIn(mode, stars) !== null) {
      // Sólo en esos dos niveles: en el que queden más rivales por vencer.
      const left = (l) => open(mode, stars).filter((id) => !stars[id].includes(l)), level = left(pair[0]).length >= left(pair[1]).length ? pair[0] : pair[1], cast = left(level).slice(0, seats);
      assert.ok(cast.length, `${mode} ${pair}: sin rivales con ${countStars(stars)} estrellas`);
      stars = addStars(stars, newStars(stars, { players: [{}, ...cast.map((character) => ({ character, level, cpu: true }))] }, [1, 2, 3, 4]));
      assert.ok(++wins < 40);
    }
    assert.equal(open(mode, stars).length, 18);
    assert.equal(wins, { 1: 32, 2: 16, 3: 11 }[seats]);
  }
});

test('la primera victoria contra dos abre a alguien, y se avisa de cada uno una sola vez', () => {
  for (const mode of MODES) {
    let stars = none;
    const told = [];
    for (let i = 0; nextIn(mode, stars) !== null; i++) {
      const after = addStars(stars, [0, 1].map((k) => ({ id: ROAD[mode][2 * (i >> 1) + k], level: LEVEL_IDS[i % 2] }))), now = openedBy(mode, stars, after);
      if (!i) assert.equal(now.length, 1);
      assert.deepEqual(openedBy(mode, after, after), []);
      told.push(...now);
      stars = after;
    }
    assert.deepEqual(told, ROAD[mode].slice(FREE));
  }
});

test('quien ya tenía estrellas ve abierto lo que le corresponde, y a quien ya le ganó', () => {
  const last = ROAD.clasica.at(-1), stars = cleanStars({ [last]: ['normal'], ruby: ['facil', 'normal'] });
  assert.deepEqual(open('clasica', stars), [...ROAD.clasica.slice(0, FREE + 1), last]);
  assert.equal(nextIn('clasica', stars), 1);
  assert.deepEqual(open('torneo', none).length, FREE); // las de un modo no abren a los de otro
});

test('los puestos nunca quedan con un rival cerrado, repetido ni con menos gente', () => {
  let k = 7; const int = (n) => (k = (k * 48271) % 2147483647) % n;
  for (let i = 0; i < 3000; i++) {
    const mode = MODES[i % MODES.length], cast = cleanCast(Array.from({ length: 3 }, () => (int(4) ? ids[int(18)] : null)));
    const stars = cleanStars(Object.fromEntries(ids.filter(() => !int(9)).map((id) => [id, ['facil']]))), now = openCast(cast, mode, stars), seated = now.filter(Boolean);
    assert.deepEqual(now.map(Boolean), cast.map(Boolean));
    assert.equal(new Set(seated).size, seated.length);
    assert.ok(seated.every((id) => isOpen(id, mode, stars)));
    cast.forEach((id, at) => { if (id && isOpen(id, mode, stars)) assert.equal(now[at], id); });
    assert.deepEqual(openCast(now, mode, stars), now);
  }
});

test('los menús recordados antes de esto se corrigen en su modo, y el torneo conserva a su primer rival', () => {
  const s = { scoring: 'torneo', cast: ['naomi', 'morgan', null], level: 'normal', modes: { eliminatoria: { cast: ['naomi', null, null] }, clasica: { cast: [null, 'damian', 'ruby'] } } };
  cleanSetups(s);
  openSetups(s, { clasica: cleanStars({ damian: ['facil'] }), torneo: none, invertido: none });
  assert.deepEqual(s.cast, ['scarlett', 'charlie', 'winston'], 'en Parejas no queda un puesto vacío');
  assert.deepEqual(s.modes.torneo.cast, s.cast);
  assert.deepEqual(s.modes.clasica.cast, [null, 'damian', 'ruby']);
  assert.deepEqual(s.modes.eliminatoria.cast, ['naomi', null, null]);
  Object.assign(s, setupOf(s, 'clasica')); keepSetup(s);
  assert.deepEqual(s.cast, [null, 'damian', 'ruby']);
});

test('al subir lo que se pide, nadie pierde a un rival ni un mazo que ya tenía', () => {
  const before = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 15];
  for (const mode of MODES) for (let n = 0; n <= 40; n++) {
    const stars = { clasica: none, torneo: none, invertido: none, [mode]: some(mode, n) }, kept = cleanKept(null, stars, feats0);
    const had = ROAD[mode].filter((id, i) => i < FREE || n >= before[i - FREE]);
    for (const id of had) assert.ok(isOpen(id, mode, stars[mode], kept), `${mode} ${n} ${id}`);
    assert.deepEqual(cleanKept(JSON.parse(JSON.stringify(kept)), stars, feats0), kept); // al abrir otra vez, lo mismo
    const cast = [had.at(-1), had[0], null];
    assert.deepEqual(openCast(cast, mode, stars[mode], kept), cast);
  }
  const rich = (n) => ({ clasica: some('clasica', n), torneo: some('torneo', Math.max(0, n - 72)), invertido: none });
  for (const [n, has] of [[69, false], [70, true], [99, true], [100, true]]) {
    const kept = cleanKept(null, rich(n), feats0);
    assert.equal(openDeck('faraones', n, kept.mazos).id, has ? 'faraones' : 'clasico', String(n));
    assert.deepEqual(newDecks(n, 100, kept.mazos).map((d) => d.id), has ? [] : ['faraones']); // y no se celebra dos veces
  }
});

test('quien parte con las reglas nuevas no hereda las de antes', () => {
  let stars = { clasica: none, torneo: none, invertido: none }, kept = cleanKept(null, stars, feats0);
  assert.deepEqual(kept, { ...Object.fromEntries(MODES.map((m) => [m, ROAD[m].slice(0, FREE)])), mazos: ['clasico'] });
  stars = { ...stars, clasica: some('clasica', 1) };
  kept = cleanKept(JSON.parse(JSON.stringify(kept)), stars, feats0);
  assert.equal(open('clasica', stars.clasica, kept).length, FREE);
  assert.equal(nextIn('clasica', stars.clasica, kept), 1);
  const at = (n) => keepOpen(kept, { ...stars, clasica: some('clasica', 72), torneo: some('torneo', n - 72) }, feats0).mazos;
  assert.ok(!at(99).includes(DECKS.at(-1).id));
  assert.ok(at(100).includes(DECKS.at(-1).id));
  assert.ok(!deckOpen(DECKS.at(-1), 70));
  assert.ok(keepOpen(kept, { ...stars, clasica: some('clasica', 72), torneo: some('torneo', 27) }, cleanFeats({ wins: { facil: 5 } }, {})).mazos.includes('faraones')); // la del torneo también suma
});

test('lo anotado dañado no rompe nada ni abre lo que no existe', () => {
  const stars = { clasica: none, torneo: none, invertido: none }, fresh = cleanKept({}, stars, feats0);
  for (const bad of [null, 7, 'x', [], { clasica: 'ruby' }, { clasica: ['nadie'], otro: ['ruby'], mazos: ['ninguno'] }, { mazos: null }]) assert.deepEqual(cleanKept(bad, stars, feats0), fresh);
});

test('nada de lo abierto se cierra después, y cada novedad se avisa una vez', () => {
  let k = 11; const int = (n) => (k = (k * 48271) % 2147483647) % n;
  for (let run = 0; run < 60; run++) {
    let stars = { clasica: none, torneo: none, invertido: none }, kept = cleanKept(null, stars, feats0);
    for (let g = 0; g < 40; g++) {
      const mode = MODES[int(MODES.length)], pool = open(mode, stars[mode], kept), next = { ...stars, [mode]: addStars(stars[mode], [0, 1, 2].map(() => ({ id: pool[int(pool.length)], level: LEVEL_IDS[int(4)] }))) };
      const told = openedBy(mode, stars[mode], next[mode], kept), now = keepOpen(kept, next, feats0);
      for (const key of [...MODES, 'mazos']) assert.ok(kept[key].every((id) => now[key].includes(id)));
      assert.deepEqual(now[mode].filter((id) => !kept[mode].includes(id)), told);
      [stars, kept] = [next, now];
    }
  }
});
