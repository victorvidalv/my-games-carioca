import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { TESSA, pickTessa, tessaLines } from '../js/tessa/voice.js';
import { PARTNER } from '../js/tessa/partner.js';
import { BESIDE_LINES } from '../js/tessa/beside-lines.js';
import { CALL_LINES } from '../js/tessa/call.js';
import { SATURDAY_LINES } from '../js/tessa/friend.js';
import { EVENT_LINES } from '../js/week/voice.js';
import { OCCASIONS, streetLines } from '../js/modes/online/voice.js';
import { OCCASIONS as SOLO, linesOf as soloLines } from '../js/modes/solitario/voice.js';
import { OCCASIONS as PAIRS, pairEndLines, pairLines, pairPointLines, pairRoundLines } from '../js/modes/parejas/voice.js';
import { CITIES } from '../js/tessa/cities.js';
import { STORIES } from '../js/tessa/stories/index.js';
import { DATES } from '../js/engine/league.js';
import { roundLines, firstDownLines, endLines, pointLines, pickLine, duelLines, duelRoundLines, duelPointLines, leagueRoundLines, leagueEndLines, travelLines, tourEndLines, DUEL_LINES } from '../js/audio/voice.js';
import { FULL_GAME, GAME_ROUNDS, STAGES, goalOf, getRound, roundsIn } from '../js/engine/rules.js';
import { SCORING } from '../js/engine/scoring.js';

const INVERTED = ['sucia', '4t', '3e', '1t2e', '2t1e']; // las rondas de la copa invertida, que se jugó hasta la 1.52 y puede haber quedado guardada
const PLAYED = [GAME_ROUNDS, FULL_GAME.filter((id) => id !== 'real'), FULL_GAME, INVERTED]; // y las partidas de 9 y 10 rondas, hasta la 1.51
const MODES = Object.keys(SCORING);
const allRounds = [...PLAYED, ...STAGES.flatMap((x) => [x.rounds, roundsIn(x, 'clasico')])].flatMap((rounds) => MODES.flatMap((mode) => rounds.flatMap((id, i) => roundLines(id, i + 1, rounds.length, mode))));
const ends = ['win', 'lose', 'tie'].flatMap((how) => [...endLines(how), ...(how === 'tie' ? [] : endLines(how, { tiebreak: true }))]);
// Todo lo que puede oírse al abrir una ronda de duelo: las fases de ahora y la definición de los guardados hasta la 1.47.
const duelStarts = [...STAGES.map((s) => s.rounds), ['3t', '3e', 'sucia']].flatMap((rounds) => {
  const goal = goalOf(rounds);
  return rounds.flatMap((id, i) => Array.from({ length: i + 1 }, (_, mine) => [mine, i - mine]).filter((wins) => Math.max(...wins) < goal).map((wins) => ({ id, wins, goal, rounds, lines: duelRoundLines(id, wins, goal) })));
});
// En un duelo de Clásica se suman puntos: importa cuántas van y quién va adelante.
const pointStarts = STAGES.flatMap((x) => roundsIn(x, 'clasico').flatMap((id, i) => [1, 0, -1].map((lead) => ({ id, i, lead, lines: duelPointLines(id, i, lead) }))));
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
  for (const rounds of PLAYED) for (const mode of ['clasica', 'torneo', 'invertido']) rounds.forEach((id, i) => {
    const lines = roundLines(id, i + 1, rounds.length, mode);
    assert.ok(lines.length >= (rounds === GAME_ROUNDS ? 2 : 1), `${mode} ${id}: quedan ${lines.length}`);
    for (const { text } of lines) names(text, id);
  });
});

// Las del tour, con las de la clásica que comparte.
const tourLines = [...Array.from({ length: DATES }, (_, d) => GAME_ROUNDS.flatMap((id, i) => leagueRoundLines(id, i + 1, 8, d + 1))).flat(), ...[1, 2, 3].flatMap((p) => [...leagueEndLines(p), ...tourEndLines(p)]), ...tourEndLines(4), ...CITIES.flatMap((c) => [...travelLines(c.id, false), ...travelLines(c.id, true)])];
// Los momentos clave de las historias del Tour, que se oyen enteros.
const storyLines = STORIES.flatMap((s) => [...s.open, ...s.dates.flatMap((d) => (Array.isArray(d) ? d : Object.values(d).flat())), ...s.end]).filter((x) => x.at(-1).voice).map((x) => ({ text: x[1], file: `voice/t-${x.at(-1).voice}.m4a` }));

test('en el multijugador, lo que abre la partida nombra su primera ronda', () => {
  for (const occasion of ['open', 'rematch']) for (const { text } of streetLines(occasion)) names(text, GAME_ROUNDS[0]);
});

test('hay un audio por frase, sin sobrantes, y todos livianos', () => {
  const said = [...PAIRS.flatMap(pairLines), ...SOLO.flatMap(soloLines), ...allRounds, ...firstDownLines(true), ...ends, ...pointLines(true), ...pointLines(false), ...Object.values(DUEL_LINES).flat(), ...pointStarts.flatMap((x) => x.lines), ...duelStarts.flatMap((x) => x.lines), ...tourLines, ...storyLines, ...OCCASIONS.flatMap(streetLines), ...Object.keys(TESSA).flatMap(tessaLines), ...PARTNER, ...BESIDE_LINES, ...SATURDAY_LINES, ...CALL_LINES, ...EVENT_LINES];
  const used = [...new Set(said.map((x) => x.file.slice(6)))].sort();
  assert.equal(new Set(said.map((x) => `${/^voice\/([ys]-|m-.*-)/.test(x.file)} ${x.text}`)).size, used.length); // ningún audio sirve para dos frases
  const files = readdirSync('voice').sort();
  assert.deepEqual(files, used);
  const total = files.reduce((n, f) => n + statSync(`voice/${f}`).size, 0);
  assert.ok(total < 22_500_000, `${total} bytes`);
});

test('torneo: frases para cada fase y cada final, y ninguna dice en qué número de ronda va', () => {
  STAGES.forEach((_, f) => ['copa', 'clasico'].forEach((tally) => assert.ok(duelLines(`fase-${f}`, tally).length >= 4)));
  assert.ok(duelLines('fase-3', 'copa').some((x) => /se lleve tres/.test(x.text)) && !duelLines('fase-3', 'clasico').some((x) => /se lleve tres/.test(x.text)), 'en Clásica no se gana por juntar rondas');
  for (const tally of ['copa', 'clasico']) roundsIn(STAGES.at(-1), tally).forEach((id, i) => {
    const lines = roundLines(id, i + 1, 3, 'eliminatoria');
    assert.ok(lines.length, id);
    for (const { text } of lines) assert.doesNotMatch(text, /primera|segunda|tercera|cuarta|quinta|sexta|séptima|octava|novena|décima|última|penúltima|final|copa|punto/i);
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

test('torneo: en Clásica, lo que abre una ronda es cierto para cómo va la suma, y nunca habla de rondas que falten para ganar', () => {
  assert.ok(pointStarts.some((x) => x.lines.length));
  for (const { id, i, lead, lines } of pointStarts) for (const { text } of lines) {
    names(text, id);
    assert.ok(!/empieza|partimos|abrir/i.test(text) || i === 0, text);
    assert.ok(!/ventaja|arriba/i.test(text) || lead > 0, text);
    assert.ok(!/abajo|remontar/i.test(text) || lead < 0, text);
    assert.doesNotMatch(text, /es tuyo|fue tuya|uno a uno|dos a|una más|hay que ganarla|se define|deciden/i);
  }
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

test('la voz no se equivoca de número de ronda, tampoco en las guardadas de 9 y 10 ni en la copa invertida', () => {
  const words = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];
  for (const rounds of PLAYED) for (const mode of ['clasica', 'torneo', 'invertido']) rounds.forEach((id, i) => {
    for (const { text } of roundLines(id, i + 1, rounds.length, mode)) {
      const t = text.toLowerCase(), say = `${rounds.length} rondas: ${text}`;
      words.forEach((w, k) => { if (t.includes(`${w} ronda`)) assert.equal(k, i, say); });
      if (/comenzamos|partimos|empezar/.test(t)) assert.equal(i, 0, say);
      if (/penúltima/.test(t)) assert.equal(i, rounds.length - 2, say);
      if (/casi terminamos/.test(t)) assert.ok(i >= rounds.length - 2, say);
      if (/ronda final|la última|se juega todo|(^|[^n])última ronda/.test(t)) assert.equal(i, rounds.length - 1, say);
    }
  });
});

test('lo que dice Luisa sirve en los dos formatos: ni la copa que ya no existe, ni puntos por ronda donde no los hay', () => {
  const pairs = GAME_ROUNDS.flatMap((id, i) => pairRoundLines(id, i + 1, 8));
  for (const { text } of [...allRounds, ...ends, ...pairs, ...['win', 'lose', 'tie'].flatMap((how) => pairEndLines(how)), ...Object.values(DUEL_LINES).flat()]) assert.doesNotMatch(text, /copa|punto en juego|sumas un punto|punto para/i, text);
  assert.ok(ends.filter((x) => /desempate/.test(x.text)).length === 2 && endLines('win').every((x) => !/desempate/.test(x.text)));
});

test('ningún modo dice lo que es de otro', () => {
  const files = (lines) => new Set(lines.map((x) => x.file)), rounds = (of) => GAME_ROUNDS.flatMap((id, i) => of(id, i + 1, 8));
  const own = { pareja: files(PAIRS.flatMap(pairLines)), torneo: files([...Object.values(DUEL_LINES).flat(), ...duelStarts.flatMap((x) => x.lines), ...pointStarts.flatMap((x) => x.lines)]), calle: files(OCCASIONS.flatMap(streetLines)), tour: files(tourLines.filter((x) => /voice\/m/.test(x.file))) };
  const says = {
    pareja: [...rounds(pairRoundLines), ...['win', 'lose', 'tie'].flatMap((how) => [{}, { stars: 2 }].flatMap((f) => pairEndLines(how, f))), ...pairPointLines(true), ...pairPointLines(false)],
    torneo: STAGES.flatMap((x) => ['copa', 'clasico'].flatMap((t) => roundsIn(x, t).flatMap((id, i) => roundLines(id, i + 1, x.rounds.length, 'eliminatoria')))),
    tour: tourLines, solo: [...rounds((id, n, all) => roundLines(id, n, all, 'clasica')), ...ends, ...pointLines(true), ...pointLines(false)],
  };
  for (const [mode, lines] of Object.entries(says)) for (const [of, mine] of Object.entries(own)) if (of !== mode) assert.deepEqual(lines.filter((x) => mine.has(x.file)).map((x) => x.text), [], `en ${mode} se oye algo de ${of}`);
  // «Tu equipo» y «pareja» sólo se dicen donde hay una.
  for (const [mode, lines] of Object.entries(says)) if (mode !== 'pareja') for (const { text } of lines) assert.doesNotMatch(text, /equipo|pareja|dupla/i, mode);
});

test('Tessa tiene 92 exclamaciones, cortas, y no repite una hasta que pasan otras quince', () => {
  const all = Object.keys(TESSA).flatMap(tessaLines);
  assert.equal(new Set(all.map((x) => x.id)).size, 92);
  for (const { text } of all) assert.ok(text.length <= 32, text);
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
