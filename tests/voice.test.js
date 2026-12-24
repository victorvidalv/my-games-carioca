import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { roundLines, firstDownLines, endLines, pickLine } from '../js/audio/voice.js';
import { FULL_GAME, SHORT_GAME, gameRounds, getRound } from '../js/engine/rules.js';

const N = { 1: 'un[ao]?', 2: 'dos', 3: 'tres', 4: 'cuatro' };

test('cada anuncio nombra lo que de verdad toca en su ronda', () => {
  FULL_GAME.forEach((id, i) => {
    const { needs } = getRound(id), lines = roundLines(i + 1);
    assert.equal(lines.length, 3);
    for (const { text } of lines) for (const type of ['trio', 'escala', 'sucia', 'real']) {
      const n = needs.filter((x) => x === type).length;
      const said = { trio: `${N[n]} tríos?`, escala: `${N[n]} escalas?`, sucia: 'escala sucia', real: 'escala real' }[type];
      if (n) assert.match(text, new RegExp(said, 'i'));
      else assert.doesNotMatch(text, { trio: /trío/i, escala: /(una|dos|tres) escala/i, sucia: /sucia/i, real: /real/i }[type]);
    }
  });
});

test('hay un audio por frase, sin sobrantes, y todos livianos', () => {
  const used = [...FULL_GAME.flatMap((_, i) => roundLines(i + 1)), ...firstDownLines(true), ...['win', 'lose', 'tie'].flatMap(endLines)].map((x) => x.file.slice(6)).sort();
  const files = readdirSync('voice').sort();
  assert.deepEqual(files, used);
  const total = files.reduce((n, f) => n + statSync(`voice/${f}`).size, 0);
  assert.ok(total < 700_000, `${total} bytes`);
});

test('no repite la última y no apura a quien se acaba de bajar', () => {
  const lines = firstDownLines(true);
  let last = null;
  for (let i = 0; i < 300; i++) {
    const { file } = pickLine(lines, last);
    assert.notEqual(file, last);
    last = file;
  }
  assert.ok(firstDownLines(false).every((x) => !/ya se bajaron/.test(x.text)));
});

test('la partida corta es la completa sin la escala real, y su última ronda no se anuncia como penúltima', () => {
  assert.deepEqual([...SHORT_GAME, 'real'], FULL_GAME);
  assert.deepEqual([gameRounds(false), gameRounds(true), gameRounds(undefined)], [SHORT_GAME, FULL_GAME, SHORT_GAME]);
  const n = SHORT_GAME.length, short = roundLines(n, true), full = roundLines(n, false);
  assert.ok(short.length === 2 && full.length === 3);
  for (const { text, file } of short) { assert.ok(!/pen[uú]ltima/i.test(text), text); assert.ok(full.some((x) => x.file === file)); }
  assert.equal(roundLines(FULL_GAME.length, true).length, 3);
});
