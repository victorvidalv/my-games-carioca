import { LEVELS } from '../js/ai/levels.js';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, cleanCast, seatCast } from '../js/app/characters.js';
import { cleanStars, newStars, addStars, countStars, isMastered, TOTAL_STARS } from '../js/app/stars.js';

const game = (...cpus) => ({ players: [{ name: 'Yo', cpu: false, character: 'risa' }, ...cpus.map(([character, level]) => ({ character, level, cpu: true }))] });
const ids = (won) => won.map((w) => `${w.id}:${w.level}`);

test('ganar la partida da una estrella por cada rival, en el nivel jugado', () => {
  const won = newStars(cleanStars(null), game(['scarlett', 'normal'], ['winston', 'experto']), [10, 40, 90]);
  assert.deepEqual(ids(won), ['scarlett:normal', 'winston:experto']);
  assert.equal(won[1].levelName, 'Experto');
});

test('sin el primer lugar no hay estrellas; en un empate, sólo de quien quedó atrás', () => {
  const g = game(['scarlett', 'normal'], ['winston', 'experto']);
  assert.deepEqual(newStars(cleanStars(null), g, [50, 40, 90]), []);
  assert.deepEqual(ids(newStars(cleanStars(null), g, [40, 40, 90])), ['winston:experto']);
});

test('una estrella no se repite, no regala otros niveles y las cuatro completan al rival', () => {
  let stars = cleanStars(null);
  const levels = ['experto', 'facil', 'normal', 'dificil'];
  levels.forEach((level, i) => {
    const won = newStars(stars, game(['ruby', level]), [0, 5]);
    assert.equal(won.length, 1);
    assert.equal(won[0].mastered, i === 3);
    stars = addStars(stars, won);
    assert.equal(countStars(stars), i + 1);
    assert.equal(isMastered(stars, 'ruby'), i === 3);
    assert.deepEqual(newStars(stars, game(['ruby', level]), [0, 5]), []);
  });
  assert.equal(TOTAL_STARS, 72);
});

test('lo guardado dañado no rompe nada', () => {
  for (const bad of [null, 7, 'x', [], { ruby: 'experto' }, { ruby: ['nada', 'facil', 'facil'], otro: ['facil'] }]) {
    const s = cleanStars(bad);
    assert.equal(Object.keys(s).length, 18);
    assert.ok(countStars(s) <= 1);
  }
});

test('los puestos: siempre tres, sin repetidos y con al menos un rival', () => {
  assert.equal(CHARACTERS.length, 18);
  assert.equal(new Set(CHARACTERS.map((c) => c.name)).size, 18);
  assert.deepEqual(cleanCast(['ruby', 'vivian']), ['ruby', 'vivian', null]); // guardado antes de la 1.20
  assert.deepEqual(cleanCast([null, 'naomi', 'naomi']), [null, 'naomi', null]);
  assert.deepEqual(cleanCast(['nadie', 'johnny', 'grace', 'daisy']), [null, 'johnny', 'grace']);
  for (const bad of [null, undefined, [], [null, null, null], 'ruby', {}]) assert.equal(cleanCast(bad).filter(Boolean).length, 2);
});

test('los puestos quedan como en la última partida', () => {
  assert.deepEqual(seatCast([null, 'naomi', 'ruby'], ['naomi', 'ruby']), [null, 'naomi', 'ruby']);
  assert.deepEqual(seatCast(['daisy', 'naomi', null], ['grace', 'johnny']), ['grace', 'johnny', null]);
  assert.deepEqual(seatCast(['daisy', null, null], ['vivian', 'daisy', 'arthur']), ['vivian', 'daisy', 'arthur']);
});

test('cada nivel tiene su color de mesa, completo, y la barra del sistema usa el mismo', () => {
  const css = readFileSync('css/base.css', 'utf8'), app = readFileSync('js/app/app.js', 'utf8');
  const vars = (block) => [...block.matchAll(/--([\w-]+): (#\w{6})/g)].map((m) => m[1]);
  const rows = Object.keys(LEVELS).filter((id) => id !== 'normal').map((id) => css.match(new RegExp(`\\[data-level="${id}"\\] \\{([^}]*)\\}`))?.[1]);
  assert.ok(rows.every(Boolean));
  for (const r of rows) assert.deepEqual(vars(r), vars(rows[0]));
  Object.keys(LEVELS).filter((id) => id !== 'normal').forEach((id, i) => assert.ok(app.includes(`${id}: '${rows[i].match(/--bg: (#\w{6})/)[1]}'`), id));
});
