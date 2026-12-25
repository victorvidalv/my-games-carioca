import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, cleanCast, MAX_RIVALS } from '../js/app/characters.js';
import { FREE, isOpen, needOf, NEEDS, nextIn, openCast, openedBy, ROAD } from '../js/app/unlocks.js';
import { addStars, cleanStars, countStars, newStars } from '../js/app/stars.js';
import { cleanSetups, keepSetup, openSetups, setupOf } from '../js/app/setups.js';
import { byDuel, SCORING } from '../js/engine/scoring.js';
import { getStyle } from '../js/ai/styles.js';

const ids = CHARACTERS.map((c) => c.id), MODES = Object.keys(ROAD), none = cleanStars(null);
const open = (mode, stars) => ROAD[mode].filter((id) => isOpen(id, mode, stars));

test('cada modo con estrellas por rival tiene su orden con los 18, y el torneo los tiene a todos', () => {
  assert.deepEqual(MODES, Object.keys(SCORING).filter((id) => !byDuel(id)));
  for (const mode of MODES) assert.deepEqual([...ROAD[mode]].sort(), [...ids].sort(), mode);
  assert.equal(FREE + NEEDS.length, ids.length);
  for (const id of ids) { assert.equal(needOf(id, 'eliminatoria'), 0); assert.ok(isOpen(id, 'eliminatoria', undefined)); }
});

test('sin estrellas hay seis rivales, uno por forma de jugar, y están los que vienen elegidos de fábrica', () => {
  for (const mode of MODES) {
    const free = open(mode, none);
    assert.equal(free.length, FREE);
    assert.equal(new Set(free.map((id) => JSON.stringify(getStyle(id)))).size, FREE, mode);
    assert.deepEqual(openCast(cleanCast(null), mode, none), cleanCast(null));
  }
});

test('nadie se queda atascado: con cualquier nivel y de a cuantos rivales sea, ganando se abren todos', () => {
  for (const mode of MODES) for (const level of ['facil', 'normal', 'dificil', 'experto']) for (let seats = 1; seats <= MAX_RIVALS; seats++) {
    let stars = none, wins = 0;
    while (nextIn(mode, stars) !== null) {
      // Siempre en el mismo nivel, con rivales a los que todavía no se les gana ahí.
      const cast = open(mode, stars).filter((id) => !stars[id].includes(level)).slice(0, seats);
      assert.ok(cast.length, `${mode} ${level}: sin rivales con ${countStars(stars)} estrellas`);
      stars = addStars(stars, newStars(stars, { players: [{}, ...cast.map((character) => ({ character, level, cpu: true }))] }, [1, 2, 3, 4]));
      assert.ok(++wins < 40);
    }
    assert.equal(open(mode, stars).length, 18);
    assert.equal(wins, { 1: 15, 2: 8, 3: 5 }[seats]);
  }
});

test('la primera victoria siempre abre a alguien, y se avisa de cada uno una sola vez', () => {
  for (const mode of MODES) {
    let stars = none;
    const told = [];
    for (let i = 0; nextIn(mode, stars) !== null; i++) {
      const after = addStars(stars, [{ id: ROAD[mode][i], level: 'facil' }]), now = openedBy(mode, stars, after);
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
  assert.deepEqual(open('clasica', stars), [...ROAD.clasica.slice(0, FREE + 3), last]);
  assert.equal(nextIn('clasica', stars), 1);
  assert.deepEqual(open('torneo', none).length, FREE); // las de un modo no abren a los de otro
});

test('los puestos nunca quedan con un rival cerrado, repetido ni con menos gente', () => {
  let k = 7; const int = (n) => (k = (k * 48271) % 2147483647) % n;
  for (let i = 0; i < 3000; i++) {
    const mode = MODES[i % 3], cast = cleanCast(Array.from({ length: 3 }, () => (int(4) ? ids[int(18)] : null)));
    const stars = cleanStars(Object.fromEntries(ids.filter(() => !int(9)).map((id) => [id, ['facil']]))), now = openCast(cast, mode, stars), seated = now.filter(Boolean);
    assert.deepEqual(now.map(Boolean), cast.map(Boolean));
    assert.equal(new Set(seated).size, seated.length);
    assert.ok(seated.every((id) => isOpen(id, mode, stars)));
    cast.forEach((id, at) => { if (id && isOpen(id, mode, stars)) assert.equal(now[at], id); });
    assert.deepEqual(openCast(now, mode, stars), now);
  }
});

test('los menús recordados antes de esto se corrigen en su modo, y el torneo conserva a su primer rival', () => {
  const s = { scoring: 'torneo', cast: ['naomi', 'morgan', null], level: 'normal', length: 'corta', modes: { eliminatoria: { cast: ['naomi', null, null] }, clasica: { cast: [null, 'damian', 'ruby'] } } };
  cleanSetups(s);
  openSetups(s, { clasica: cleanStars({ damian: ['facil'] }), torneo: none, invertido: none });
  assert.deepEqual(s.cast, ['scarlett', 'charlie', null]);
  assert.deepEqual(s.modes.torneo.cast, s.cast);
  assert.deepEqual(s.modes.clasica.cast, [null, 'damian', 'ruby']);
  assert.deepEqual(s.modes.eliminatoria.cast, ['naomi', null, null]);
  Object.assign(s, setupOf(s, 'clasica')); keepSetup(s);
  assert.deepEqual(s.cast, [null, 'damian', 'ruby']);
});
