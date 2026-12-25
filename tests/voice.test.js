import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { roundLines, firstDownLines, endLines, cupEndLines, pointLines, pickLine, duelLines, DUEL_LINES } from '../js/audio/voice.js';
import { FULL_GAME, INVERTED, LENGTHS, STAGES, gameRounds, lengthOf, getRound } from '../js/engine/rules.js';

const MODES = ['clasica', 'torneo'];
// En torneo la escala sucia dice otra cosa según sea o no la última: total cambia y con eso salen todas.
const allRounds = MODES.flatMap((mode) => FULL_GAME.flatMap((id, i) => [i + 1, FULL_GAME.length].flatMap((total) => roundLines(id, i + 1, total, mode))));
const invertedRounds = INVERTED.flatMap((id, i) => roundLines(id, i + 1, INVERTED.length, 'invertido'));
const cupEnds = ['torneo', 'invertido'].flatMap((mode) => ['win', 'lose', 'tie'].flatMap((how) => [{}, { stars: 1 }, { stars: 3 }, { tiebreak: true }].flatMap((facts) => cupEndLines(how, mode, facts))));
const N = { 1: 'un[ao]?', 2: 'dos', 3: 'tres', 4: 'cuatro' };

test('cada anuncio nombra lo que de verdad toca en su ronda', () => {
  for (const [mode, count, rounds] of [['clasica', 3, FULL_GAME], ['torneo', 2, FULL_GAME], ['invertido', 2, INVERTED]]) rounds.forEach((id, i) => {
    const { needs } = getRound(id), lines = roundLines(id, i + 1, rounds.length, mode);
    assert.equal(lines.length, count);
    for (const { text } of lines) for (const type of ['trio', 'escala', 'sucia', 'real']) {
      const n = needs.filter((x) => x === type).length;
      const said = { trio: `${N[n]} tríos?`, escala: `${N[n]} escalas?`, sucia: 'escala sucia', real: 'escala real' }[type];
      if (n) assert.match(text, new RegExp(said, 'i'));
      else assert.doesNotMatch(text, { trio: /trío/i, escala: /(una|dos|tres) escala/i, sucia: /sucia/i, real: /real/i }[type]);
    }
  });
});

test('hay un audio por frase, sin sobrantes, y todos livianos', () => {
  const said = [...allRounds, ...invertedRounds, ...firstDownLines(true), ...['win', 'lose', 'tie'].flatMap(endLines), ...cupEnds, ...pointLines(true), ...pointLines(false), ...Object.keys(DUEL_LINES).flatMap(duelLines)];
  const used = [...new Set(said.map((x) => x.file.slice(6)))].sort();
  assert.equal(new Set(said.map((x) => x.text)).size, used.length); // ningún audio sirve para dos frases
  const files = readdirSync('voice').sort();
  assert.deepEqual(files, used);
  const total = files.reduce((n, f) => n + statSync(`voice/${f}`).size, 0);
  assert.ok(total < 2_500_000, `${total} bytes`);
});

test('torneo: frases para cada fase y cada final, y ninguna dice en qué número de ronda va', () => {
  assert.equal(Object.values(DUEL_LINES).flat().length, 30);
  STAGES.forEach((stage, f) => {
    assert.ok(duelLines(`fase-${f}`).length >= 2);
    for (const id of stage.rounds) {
      const lines = roundLines(id, 1, 3, 'eliminatoria');
      assert.ok(lines.length, id);
      for (const { text } of lines) assert.doesNotMatch(text, /primera|segunda|tercera|cuarta|quinta|sexta|séptima|octava|novena|décima|última|penúltima|final|copa/i);
    }
  });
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
  for (const l of Object.keys(LENGTHS)) for (const mode of [...MODES, 'invertido']) {
    const rounds = gameRounds(l, mode);
    rounds.forEach((id, i) => {
      const lines = roundLines(id, i + 1, rounds.length, mode);
      assert.ok(lines.length >= 2, `${l} ${id}: quedan ${lines.length}`);
      for (const { text } of lines) {
        const t = text.toLowerCase();
        words.forEach((w, k) => { if (t.includes(`${w} ronda`)) assert.equal(k, i, `${l}: ${text}`); });
        if (/penúltima|a un paso/.test(t)) assert.equal(i, rounds.length - 2, `${l}: ${text}`);
        if (/ronda final|la última|todo por la copa|gran final de la copa|(^|[^n])última ronda/.test(t)) assert.equal(i, rounds.length - 1, `${l}: ${text}`);
      }
    });
  }
});

test('el final del torneo sólo cuenta lo que pasó', () => {
  for (const [mode, one, many] of [['torneo', /estrella azul/, /estrellas azules/], ['invertido', /estrella verde/, /estrellas verdes/]]) {
    const says = (how, facts) => cupEndLines(how, mode, facts).map((x) => x.text).join(' ');
    assert.doesNotMatch(says('win', {}), /estrella|desempate/);
    assert.match(says('win', { stars: 1 }), one);
    assert.match(says('win', { stars: 3 }), many);
    assert.match(says('win', { tiebreak: true }), /desempate/);
    assert.doesNotMatch(says('lose', {}), /desempate/);
    assert.match(says('lose', { tiebreak: true }), /desempate/);
    assert.equal(cupEndLines('tie', mode).length, 1);
  }
});

test('el invertido son siempre las mismas cinco rondas, de la más difícil a la más fácil', () => {
  for (const l of [...Object.keys(LENGTHS), null]) assert.deepEqual(gameRounds(l, 'invertido'), ['sucia', '4t', '3e', '1t2e', '2t1e']);
  assert.deepEqual(INVERTED, FULL_GAME.slice(4, 9).reverse());
});
