import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { roundLines, firstDownLines, endLines, pickLine } from '../js/audio/voice.js';
import { FULL_GAME, LENGTHS, gameRounds, lengthOf, getRound } from '../js/engine/rules.js';

const N = { 1: 'un[ao]?', 2: 'dos', 3: 'tres', 4: 'cuatro' };

test('cada anuncio nombra lo que de verdad toca en su ronda', () => {
  FULL_GAME.forEach((id, i) => {
    const { needs } = getRound(id), lines = roundLines(id, i + 1, FULL_GAME.length);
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
  const used = [...FULL_GAME.flatMap((id, i) => roundLines(id, i + 1, FULL_GAME.length)), ...firstDownLines(true), ...['win', 'lose', 'tie'].flatMap(endLines)].map((x) => x.file.slice(6)).sort();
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

test('corta, normal y larga: 8, 9 y 10 rondas', () => {
  assert.deepEqual(Object.keys(LENGTHS).map((l) => gameRounds(l).length), [8, 9, 10]);
  assert.deepEqual(gameRounds('larga'), FULL_GAME);
  assert.deepEqual(gameRounds('normal'), FULL_GAME.filter((id) => id !== 'real'));
  assert.deepEqual(gameRounds('corta'), FULL_GAME.filter((id) => id !== 'real' && id !== '3e'));
  for (const l of Object.keys(LENGTHS)) assert.equal(lengthOf(gameRounds(l)), l);
  assert.deepEqual(gameRounds(null), gameRounds('normal'));
});

test('en ningún largo la voz se equivoca de número de ronda', () => {
  const words = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];
  for (const l of Object.keys(LENGTHS)) {
    const rounds = gameRounds(l);
    rounds.forEach((id, i) => {
      const lines = roundLines(id, i + 1, rounds.length);
      assert.ok(lines.length >= 2, `${l} ${id}: quedan ${lines.length}`);
      for (const { text } of lines) {
        const t = text.toLowerCase();
        words.forEach((w, k) => { if (t.includes(`${w} ronda`)) assert.equal(k, i, `${l}: ${text}`); });
        if (t.includes('penúltima')) assert.equal(i, rounds.length - 2, `${l}: ${text}`);
        if (/ronda final|la última/.test(t)) assert.equal(i, rounds.length - 1, `${l}: ${text}`);
      }
    });
  }
});
