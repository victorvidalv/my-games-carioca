import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, cleanCast, getCharacter, MAX_RIVALS, starredIn } from '../js/people/characters.js';
import { FREE, isOpen, needOf, NEEDS, needsIn, nextIn, openCast, openedBy, ROAD } from '../js/rewards/unlocks.js';
import { cleanFeats, featStars } from '../js/rewards/feats.js';
import { addStars, cleanStars, countStars, newStars, totalStars } from '../js/rewards/stars.js';
import { cleanSetups, keepSetup, openSetups, setupOf } from '../js/save/setups.js';
import { byDuel, byLeague, SCORING } from '../js/engine/scoring.js';
import { cleanKept, keepOpen } from '../js/rewards/kept.js';
import { nextRivals } from '../js/modes/online/rivals.js';
import { FIRST, MODE as ONLINE, RIVALS } from '../js/modes/online/cast.js';
import { DECKS, isOpen as deckOpen, openDeck } from '../js/rewards/decks.js';
import { LEVELS } from '../js/ai/levels.js';

// Los modos con puestos que elegir en el inicio, y Online, donde los elige quien organiza la sala.
const ids = CHARACTERS.map((c) => c.id), MODES = Object.keys(ROAD).filter((id) => id !== ONLINE), ALL = [...MODES, ONLINE], none = cleanStars(null), NONE = Object.fromEntries([...ALL, 'invertido'].map((id) => [id, cleanStars(null, id)])), feats0 = cleanFeats(null, {}), LEVEL_IDS = Object.keys(LEVELS), totalOf = (stars, feats = feats0) => totalStars(stars, feats);
const open = (mode, stars, kept) => ROAD[mode].filter((id) => isOpen(id, mode, stars, kept));
/** Tantas estrellas como se pida, con los primeros del camino. */
const some = (mode, n) => cleanStars(Object.fromEntries(ROAD[mode].map((id, i) => [id, LEVEL_IDS.slice(0, Math.max(0, n - 4 * i))])), mode);

test('cada modo en que se eligen rivales tiene su orden con los 18, y el torneo y el tour los tienen a todos', () => {
  assert.deepEqual(MODES, Object.keys(SCORING).filter((id) => !byDuel(id) && !byLeague(id)));
  for (const mode of ALL) { assert.deepEqual([...ROAD[mode]].sort(), starredIn(mode).sort(), mode); assert.equal(FREE + needsIn(mode).length, 18); }
  assert.deepEqual([starredIn('torneo'), starredIn(ONLINE), FIRST], [ids, RIVALS, ROAD[ONLINE].slice(0, FREE)]);
  for (const id of ids) for (const mode of ['eliminatoria', 'invertido']) { assert.equal(needOf(id, mode), 0); assert.ok(isOpen(id, mode, undefined)); }
});

test('sin estrellas hay seis rivales, uno por forma de jugar, y están los que vienen elegidos de fábrica', () => {
  for (const mode of ALL) {
    const free = open(mode, NONE[mode]);
    assert.equal(free.length, FREE);
    assert.equal(new Set(free.map((id) => getCharacter(id, mode).plays)).size, FREE, mode);
    if (mode !== ONLINE) assert.deepEqual(openCast(cleanCast(null), mode, none), cleanCast(null));
  }
});

test('nunca se pide más de lo que dan tres niveles con los rivales ya abiertos, y hasta el octavo bastan dos', () => {
  assert.deepEqual(NEEDS, [2, 4, 7, 10, 14, 18, 22, 26, 30, 35, 40, 45]);
  assert.deepEqual(needsIn(ONLINE), [1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 20, 22]); // cada partida en línea da una, o dos: es la mitad
  for (const mode of ALL) needsIn(mode).forEach((need, i) => assert.ok(need <= (i < 8 ? 2 : 3) * (FREE + i), `el ${i + 1}º pide ${need}`));
});

test('nadie se queda atascado: con tres niveles cualquiera y de a cuantos rivales sea, ganando se abren todos', () => {
  const trios = LEVEL_IDS.map((out) => LEVEL_IDS.filter((l) => l !== out)); // sin Experto, por ejemplo
  for (const mode of ALL) for (const trio of trios) for (let seats = 1; seats <= MAX_RIVALS; seats++) {
    let stars = NONE[mode], wins = 0;
    while (nextIn(mode, stars) !== null) {
      // Sólo en esos tres niveles: en el que queden más rivales por vencer.
      const left = (l) => open(mode, stars).filter((id) => !stars[id].includes(l)), level = trio.toSorted((a, b) => left(b).length - left(a).length)[0], cast = left(level).slice(0, seats);
      assert.ok(cast.length, `${mode} ${trio}: sin rivales con ${countStars(stars)} estrellas`);
      stars = addStars(stars, newStars(stars, { players: [{}, ...cast.map((character) => ({ character, level, cpu: true }))] }, [1, 2, 3, 4], mode));
      assert.ok(++wins < 50);
    }
    assert.equal(open(mode, stars).length, 18);
    assert.equal(wins, (mode === ONLINE ? { 1: 22, 2: 11, 3: 8 } : { 1: 45, 2: 23, 3: 15 })[seats], mode);
  }
});

test('la primera victoria contra dos abre a alguien, y se avisa de cada uno una sola vez', () => {
  for (const mode of MODES) {
    let stars = NONE[mode];
    const told = [];
    for (let i = 0; nextIn(mode, stars) !== null; i++) {
      const after = addStars(stars, [0, 1].map((k) => ({ id: ROAD[mode][(2 * (i >> 1) + k) % 18], level: LEVEL_IDS[i % 2 + 2 * (i >= 36)] }))), now = openedBy(mode, stars, after);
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
    const stars = { ...NONE, [mode]: some(mode, n) }, kept = cleanKept(null, stars, totalOf(stars));
    const had = ROAD[mode].filter((id, i) => i < FREE || n >= before[i - FREE]);
    for (const id of had) assert.ok(isOpen(id, mode, stars[mode], kept), `${mode} ${n} ${id}`);
    assert.deepEqual(cleanKept(JSON.parse(JSON.stringify(kept)), stars, totalOf(stars)), kept); // al abrir otra vez, lo mismo
    const cast = [had.at(-1), had[0], null];
    assert.deepEqual(openCast(cast, mode, stars[mode], kept), cast);
  }
  const rich = (n) => ({ ...NONE, clasica: some('clasica', n), torneo: some('torneo', Math.max(0, n - 72)), invertido: none });
  for (const [n, has] of [[69, false], [70, true], [99, true], [100, true]]) {
    const kept = cleanKept(null, rich(n), totalOf(rich(n)));
    assert.equal(openDeck('faraones', n, kept.mazos).id, has ? 'faraones' : 'clasico', String(n));
  }
});

test('quien parte con las reglas nuevas no hereda las de antes', () => {
  let stars = NONE, kept = cleanKept(null, stars, totalOf(stars));
  assert.deepEqual(kept, { ...Object.fromEntries(ALL.map((m) => [m, ROAD[m].slice(0, FREE)])), mazos: ['clasico'] });
  stars = { ...stars, clasica: some('clasica', 1) };
  kept = cleanKept(JSON.parse(JSON.stringify(kept)), stars, totalOf(stars));
  assert.equal(open('clasica', stars.clasica, kept).length, FREE);
  assert.equal(nextIn('clasica', stars.clasica, kept), 1);
  const at = (n) => keepOpen(kept, { ...stars, clasica: some('clasica', 72), torneo: some('torneo', n - 72) }, totalOf({ ...stars, clasica: some('clasica', 72), torneo: some('torneo', n - 72) })).mazos;
  assert.ok(!at(129).includes(DECKS.at(-1).id));
  assert.ok(at(130).includes(DECKS.at(-1).id));
  assert.ok(!deckOpen(DECKS.at(-1), 70));
  assert.ok(keepOpen(kept, { ...stars, clasica: some('clasica', 72), torneo: some('torneo', 57) }, 129 + featStars(cleanFeats({ wins: { facil: 5 } }, {}))).mazos.includes('faraones')); // la del torneo también suma
});

test('lo anotado dañado no rompe nada ni abre lo que no existe', () => {
  const stars = NONE, fresh = cleanKept({}, stars, totalOf(stars));
  for (const bad of [null, 7, 'x', [], { clasica: 'ruby' }, { clasica: ['nadie'], otro: ['ruby'], mazos: ['ninguno'] }, { mazos: null }]) assert.deepEqual(cleanKept(bad, stars, totalOf(stars)), fresh);
});

test('nada de lo abierto se cierra después, y cada novedad se avisa una vez', () => {
  let k = 11; const int = (n) => (k = (k * 48271) % 2147483647) % n;
  for (let run = 0; run < 60; run++) {
    let stars = NONE, kept = cleanKept(null, stars, totalOf(stars));
    for (let g = 0; g < 40; g++) {
      const mode = ALL[int(ALL.length)], pool = open(mode, stars[mode], kept), next = { ...stars, [mode]: addStars(stars[mode], [0, 1, 2].map(() => ({ id: pool[int(pool.length)], level: LEVEL_IDS[int(4)] }))) };
      const told = openedBy(mode, stars[mode], next[mode], kept), now = keepOpen(kept, next, totalOf(next));
      for (const key of [...ALL, 'mazos']) assert.ok(kept[key].every((id) => now[key].includes(id)));
      assert.deepEqual(now[mode].filter((id) => !kept[mode].includes(id)), told);
      [stars, kept] = [next, now];
    }
  }
});

test('en Online se proponen rivales abiertos a los que falta ganarles en ese nivel, y nunca el mismo dos veces', () => {
  let k = 5; const random = () => (k = (k * 48271) % 2147483647) / 2147483647, pick = (list) => list[Math.floor(random() * list.length)];
  for (let i = 0; i < 2000; i++) {
    const level = pick(LEVEL_IDS), stars = cleanStars(Object.fromEntries(RIVALS.map((id) => [id, LEVEL_IDS.filter(() => random() < (i % 5) / 4)])), ONLINE), kept = { calle: random() < .5 ? ['graham'] : [] };
    const pool = open(ONLINE, stars, kept), left = pool.filter((id) => !stars[id].includes(level)), [a, b] = [pick(RIVALS), pick(RIVALS.slice(1))], next = nextRivals([a, b === a ? RIVALS[0] : b], { stars, kept, level }, random);
    assert.equal(new Set(next).size, 2);
    assert.ok(next.every((id) => pool.includes(id)));
    assert.equal(next.filter((id) => left.includes(id)).length, Math.min(2, left.length), 'primero los que dan una estrella');
  }
});
