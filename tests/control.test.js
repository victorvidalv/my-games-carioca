// Lo del control que se puede probar sin pantalla: leer los botones y a qué se llega con la cruceta. Jugar con él, en una pantalla: node tests/control.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { inColumns, inLine, nearest } from '../js/control/cerca.js';
import { Reader } from '../js/control/lector.js';

const ORDER = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'up', 'down', 'left', 'right'];
const pad = (down = [], axes = [0, 0, 0, 0]) => ({ connected: true, axes, buttons: ORDER.map((x) => ({ pressed: down.includes(x), value: Number(down.includes(x)) })) });
/** Lo que se apretó en cada momento de la lista [milisegundos, botones, palancas]. */
const play = (steps) => { const r = new Reader(); return steps.map(([at, down, axes]) => r.read([null, pad(down, axes)], at).pressed); };

test('un botón cuenta una vez, al apretarlo', () => {
  assert.deepEqual(play([[0], [16, ['A']], [32, ['A']], [900, ['A']], [916], [932, ['A', 'X']]]), [[], ['A'], [], [], [], ['A', 'X']]);
});
test('lo que ya venía apretado al conectarlo no cuenta', () => {
  assert.deepEqual(play([[0, ['A', 'Menu', 'left']], [16, ['A', 'Menu', 'left']], [32], [48, ['A']]]), [[], [], [], ['A']]);
});
test('la cruceta apretada espera un poco y después sigue sola', () => {
  assert.deepEqual(play([[0], [10, ['right']], [200, ['right']], [351, ['right']], [400, ['right']], [470, ['right']], [480], [490, ['right']]]).map((x) => x.length), [0, 1, 0, 1, 0, 1, 0, 1]);
});
test('la palanca vale como cruceta, y un temblor no la repite', () => {
  assert.deepEqual(play([[0], [10, [], [.3, 0]], [20, [], [.8, .2]], [30, [], [.45, 0]], [40, [], [.6, 0]], [50, [], [.1, 0]], [60, [], [0, -.9]]]), [[], [], ['right'], [], [], [], ['up']]);
});
test('Menú corto es del juego; largo, del navegador de la consola', () => {
  assert.deepEqual(play([[0], [10, ['Menu']], [150]]), [[], [], ['Menu']]);
  assert.deepEqual(play([[0], [10, ['Menu']], [900, ['Menu']], [916]]), [[], [], [], []]);
});
test('la palanca derecha desliza; sin control no pasa nada', () => {
  const r = new Reader();
  assert.equal(r.read([pad([], [0, 0, 0, .1])], 0).scroll, 0);
  assert.equal(r.read([pad([], [0, 0, 0, -.7])], 16).scroll, -.7);
  assert.deepEqual(new Reader().read([null, null], 0), { pressed: [], scroll: 0, stick: false });
});

const at = (left, top, wide = 100, tall = 40) => ({ left, top, right: left + wide, bottom: top + tall });
test('la cruceta va a lo que está al frente antes que a lo que está cerca pero corrido', () => {
  const boxes = [at(0, 120), at(200, 200), at(400, 0)];
  assert.equal(nearest(at(0, 0), boxes, 'down'), 0);
  assert.equal(nearest(at(0, 0), boxes, 'right'), 2);
  assert.equal(nearest(at(0, 0), boxes, 'left'), -1);
  assert.equal(nearest(at(0, 0), [at(130, 60)], 'right'), 0, 'corrido, pero es lo único');
});
test('de una fila a otra se cae a lo que está más derecho', () => {
  assert.equal(inLine(at(210, 0), [at(0, 90), at(200, 90), at(400, 90)]), 1);
});
test('en las columnas del Solitario: a los lados, la columna vecina; arriba y abajo, la misma', () => {
  const card = (x, y) => at(x, y, 100, 140), cards = [card(0, 0), card(0, 30), card(0, 60), card(120, 0), card(120, 30), card(240, 0)];
  assert.equal(inColumns(cards[1], cards, 'right'), 4);
  assert.equal(inColumns(cards[2], cards, 'right'), 4);
  assert.equal(inColumns(cards[1], cards, 'up'), 0);
  assert.equal(inColumns(cards[1], cards, 'down'), 2);
  assert.equal(inColumns(cards[5], cards, 'left'), 3);
});
