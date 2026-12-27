import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { TESSA, pickTessa, tessaLines } from '../js/audio/tessa.js';
import { OCCASIONS, streetLines } from '../js/modes/online/voice.js';
import { OCCASIONS as PAIRS, pairLines } from '../js/modes/parejas/voice.js';
import { CITIES } from '../js/talk/cities.js';
import { DATES } from '../js/engine/league.js';
import { roundLines, firstDownLines, endLines, cupEndLines, pointLines, pickLine, duelLines, duelRoundLines, leagueRoundLines, leagueEndLines, travelLines, tourEndLines, DUEL_LINES } from '../js/audio/voice.js';
import { FULL_GAME, GAME_ROUNDS, INVERTED, STAGES, goalOf, getRound } from '../js/engine/rules.js';

const MODES = ['clasica', 'torneo'];
// En torneo la escala sucia dice otra cosa según sea o no la última: total cambia y con eso salen todas.
const allRounds = MODES.flatMap((mode) => FULL_GAME.flatMap((id, i) => [i + 1, FULL_GAME.length].flatMap((total) => roundLines(id, i + 1, total, mode))));
const invertedRounds = INVERTED.flatMap((id, i) => roundLines(id, i + 1, INVERTED.length, 'invertido'));
const cupEnds = ['torneo', 'invertido'].flatMap((mode) => ['win', 'lose', 'tie'].flatMap((how) => [{}, { stars: 1 }, { stars: 3 }, { tiebreak: true }].flatMap((facts) => cupEndLines(how, mode, facts))));
// Todo lo que puede oírse al abrir una ronda de duelo: las fases de ahora y la definición de los guardados hasta la 1.47.
const duelStarts = [...STAGES.map((s) => s.rounds), ['3t', '3e', 'sucia']].flatMap((rounds) => {
  const goal = goalOf(rounds);
  return rounds.flatMap((id, i) => Array.from({ length: i + 1 }, (_, mine) => [mine, i - mine]).filter((wins) => Math.max(...wins) < goal).map((wins) => ({ id, wins, goal, rounds, lines: duelRoundLines(id, wins, goal) })));
});
const N = { 1: 'un[ao]?', 2: 'dos', 3: 'tres', 4: 'cuatro' };

/** El texto nombra lo que pide la ronda, y nada que no pida. */
function names(text, id) {
  const { needs } = getRound(id);
  for (const type of ['trio', 'escala', 'sucia', 'real']) {
    const n = needs.filter((x) => x === type).length;
    const said = { trio: `${N[n]} tríos?`, escala: `${N[n]} escalas?`, sucia: 'escala sucia', real: 'escala real' }[type];
    if (n) assert.match(text, new RegExp(said, 'i'));
    else assert.doesNotMatch(text, { trio: /trío/i, escala: /(una|dos|tres) escala/i, sucia: /sucia/i, real: /real/i }[type]);
  }
}

test('cada anuncio nombra lo que de verdad toca en su ronda', () => {
  for (const [mode, count, rounds] of [['clasica', 3, FULL_GAME], ['torneo', 2, FULL_GAME], ['invertido', 2, INVERTED]]) rounds.forEach((id, i) => {
    const lines = roundLines(id, i + 1, rounds.length, mode);
    assert.equal(lines.length, count);
    for (const { text } of lines) names(text, id);
  });
});

// Las del tour, con las de la clásica que comparte.
const tourLines = [...Array.from({ length: DATES }, (_, d) => GAME_ROUNDS.flatMap((id, i) => leagueRoundLines(id, i + 1, 8, d + 1))).flat(), ...[1, 2, 3].flatMap((p) => [...leagueEndLines(p), ...tourEndLines(p)]), ...tourEndLines(4), ...CITIES.slice(1).flatMap((c) => travelLines(c.id))];

test('en el multijugador, lo que abre la partida nombra su primera ronda', () => {
  for (const occasion of ['open', 'rematch']) for (const { text } of streetLines(occasion)) names(text, GAME_ROUNDS[0]);
});

test('hay un audio por frase, sin sobrantes, y todos livianos', () => {
  const said = [...PAIRS.flatMap(pairLines), ...allRounds, ...invertedRounds, ...firstDownLines(true), ...['win', 'lose', 'tie'].flatMap(endLines), ...cupEnds, ...pointLines(true), ...pointLines(false), ...Object.keys(DUEL_LINES).flatMap(duelLines), ...duelStarts.flatMap((x) => x.lines), ...tourLines, ...OCCASIONS.flatMap(streetLines), ...Object.keys(TESSA).flatMap(tessaLines)];
  const used = [...new Set(said.map((x) => x.file.slice(6)))].sort();
  assert.equal(new Set(said.map((x) => `${x.file.startsWith('voice/y-')} ${x.text}`)).size, used.length); // ningún audio sirve para dos frases
  const files = readdirSync('voice').sort();
  assert.deepEqual(files, used);
  const total = files.reduce((n, f) => n + statSync(`voice/${f}`).size, 0);
  assert.ok(total < 4_800_000, `${total} bytes`);
});

test('torneo: frases para cada fase y cada final, y ninguna dice en qué número de ronda va', () => {
  STAGES.forEach((_, f) => assert.ok(duelLines(`fase-${f}`).length >= 4));
  STAGES.at(-1).rounds.forEach((id, i) => {
    const lines = roundLines(id, i + 1, 3, 'eliminatoria');
    assert.ok(lines.length, id);
    for (const { text } of lines) assert.doesNotMatch(text, /primera|segunda|tercera|cuarta|quinta|sexta|séptima|octava|novena|décima|última|penúltima|final|copa/i);
    // Si se repite por empate ya no es la que abre.
    for (const { text } of roundLines(id, i + 2, 4, 'eliminatoria')) assert.doesNotMatch(text, /partimos|empezar|comenzamos/i);
  });
});

test('torneo: cada inicio de ronda tiene varias frases, todas ciertas para ese marcador', () => {
  for (const { id, wins: [mine, theirs], goal, rounds, lines } of duelStarts) {
    const where = `${id} ${mine}–${theirs} a ${goal}`, now = STAGES.some((s) => s.rounds === rounds), last = mine === goal - 1 && theirs === mine;
    if (now) assert.ok(lines.length >= 2, `${where}: hay ${lines.length}`);
    for (const { text } of lines) {
      const only = (says, when) => { if (says.test(text)) assert.ok(when, `${where}: ${text}`); };
      names(text, id);
      only(/empieza|partimos|abrir/i, mine + theirs === 0);
      only(/uno a uno/i, mine === 1 && theirs === 1);
      only(/dos a dos/i, mine === 2 && theirs === 2);
      only(/dos a uno/i, mine === 2 && theirs === 1);
      only(/iguales|empatado|nadie cede|parejo/i, mine === theirs);
      only(/vas arriba|ventaja|fue tuya/i, mine > theirs);
      only(/vas abajo|remontar|rindas|todavía/i, mine < theirs);
      only(/se define|deciden?|definición|mañana/i, last);
      only(/es tuyo|a una ronda|un paso|una más|ganas el torneo/i, mine === goal - 1 && !last);
      only(/hay que ganarla|ahora o nunca|no caer|todo o nada|sigue viva/i, theirs === goal - 1 && !last);
      only(/final|trofeo|torneo/i, goal === 3);
      only(/última ronda/i, id === '2e');
    }
  }
  assert.deepEqual(duelRoundLines('3t', [0, 0], 2), []);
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

test('las partidas son siempre de 8 rondas', () => {
  assert.deepEqual(GAME_ROUNDS, FULL_GAME.filter((id) => id !== 'real' && id !== '3e'));
  assert.equal(GAME_ROUNDS.length, 8);
});

// Las de 9 y 10 rondas se podían elegir hasta la 1.51, y puede quedar alguna guardada.
const PLAYED = { ocho: GAME_ROUNDS, nueve: FULL_GAME.filter((id) => id !== 'real'), diez: FULL_GAME };
test('la voz no se equivoca de número de ronda, tampoco en las guardadas de 9 y 10', () => {
  const words = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];
  for (const [l, all] of Object.entries(PLAYED)) for (const mode of [...MODES, 'invertido']) {
    const rounds = mode === 'invertido' ? INVERTED : all;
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

test('la copa invertida que quede guardada conserva sus cinco rondas, de la más difícil a la más fácil', () => {
  assert.deepEqual(INVERTED, ['sucia', '4t', '3e', '1t2e', '2t1e']);
  assert.deepEqual(INVERTED, FULL_GAME.slice(4, 9).reverse());
});

test('Tessa tiene 89 exclamaciones, cortas, y no repite una hasta que pasan otras quince', () => {
  const all = Object.keys(TESSA).flatMap(tessaLines);
  assert.equal(new Set(all.map((x) => x.id)).size, 89);
  for (const { text } of all) assert.ok(text.length <= 26, text);
  const used = [], ways = Object.keys(TESSA);
  let quiet = 0, r = 7;
  for (let i = 0; i < 2000; i++) {
    const line = pickTessa(ways[(r = (r * 48271) % 2147483647) % ways.length], used, () => ((i * 37) % 100) / 100);
    if (!line) { quiet++; continue; }
    assert.ok(!used.slice(-15).includes(line.id), line.text);
    used.push(line.id);
  }
  assert.ok(quiet > 0 && used.length > 500);
});
