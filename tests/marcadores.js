// Comprueba que lo que muestran los marcadores sea lo que da la cuenta, hecha aquí aparte: en los cinco modos, con los dos formatos y con empates. En la consola:
//   (await import('/tests/marcadores.js')).run()
// Inventa partidas terminadas o a medias, abre cada pantalla (cierre de ronda, puntajes y final) y lee lo que dice. Devuelve cuántas miró, o falla diciendo cuál no cuadra.
// Con «reducir movimiento» activado, las cuentas se ven al tiro.
import { createDeck } from '/js/engine/cards.js';
import { Game } from '/js/engine/game.js';
import { createRng, shuffle } from '/js/engine/rng.js';
import { GAME_ROUNDS, STAGES, roundsIn } from '/js/engine/rules.js';
import { rosterOf } from '/js/people/characters.js';
import { showFinalScores, showScores } from '/js/ui/dialogs.js';
import { showFinale } from '/js/ui/finale.js';
import { showRoundEnd } from '/js/ui/round-end.js';
import { TEAM } from '/js/pairs/ui/index.js';
import { showDuelRound, showDuelScores } from '/js/modes/torneo/ui/duel-end.js';
import { showPointsRound, showPointsScores } from '/js/modes/torneo/ui/points-end.js';
import { CITIES } from '/js/tessa/cities.js';

const $$ = (s, el = document) => [...el.querySelectorAll(s)], text = (el) => el?.textContent.trim() ?? null, num = (el) => Number([...(el?.childNodes ?? [])].map((x) => x.textContent).join(' ').replace('−', '-').match(/-?\d+/)?.[0]); // el primer número que se lee
const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms)), sum = (l) => l.reduce((a, b) => a + b, 0);
const worth = (c) => (c.joker ? 30 : c.rank === 1 ? 20 : Math.min(10, c.rank));

/** La cuenta, escrita de otra manera que en el motor. sides: quiénes suman juntos. → [{ who, total, cup, won, place }] en el orden de sides */
function tally(scores, sides, { modern, wins, byWon }) {
  const rows = sides.map((who) => {
    const total = sum(who.map((p) => sum(scores.map((r) => r[p])))), won = scores.filter((r) => who.some((p) => (wins ? r[p] < r[1 - p] : r[p] === 0))).length;
    let cup = won; for (let left = total; left >= 100; left -= 100) cup--;
    return { who, total, won, cup };
  });
  const beats = (a, b) => (wins ? a.won > b.won : modern && a.cup !== b.cup ? a.cup > b.cup : a.total !== b.total ? a.total < b.total : byWon && a.won > b.won);
  return rows.map((a) => ({ ...a, place: 1 + rows.filter((b) => beats(b, a)).length }));
}

/** Una partida inventada, con `played` rondas. even: quiénes terminan iguales en puntos de cartas. */
function make(rng, { scoring, tally: format, n, rounds, played, even }) {
  const deck = shuffle(createDeck(2), rng), int = (k) => Math.floor(rng() * k), hands = Array.from({ length: n }, () => deck.splice(0, 1 + int(9))), closer = int(n);
  if (rng() < .85) hands[closer] = [];
  const scores = Array.from({ length: played - 1 }, () => { const w = int(n); return Array.from({ length: n }, (_, p) => (p === w ? 0 : 2 + int(rng() < .3 ? 120 : 45))); });
  scores.push(hands.map((h) => sum(h.map(worth))));
  if (even && played > 1) { // la primera ronda se ajusta para que los totales queden iguales
    const total = (p) => sum(scores.map((r) => r[p])), top = Math.max(...even.map(total));
    for (const p of even) scores[0][p] += top - total(p);
  }
  const cast = shuffle(rosterOf(scoring), rng), done = played === rounds.length;
  const game = Game.create({ players: [{ name: 'Vera', character: 'risa' }, ...cast.slice(0, n - 1).map((character, i) => ({ name: ['Uno', 'Dos', 'Tres'][i], character, cpu: true, level: 'normal' }))], rounds: [...rounds], scoring, tally: format, seed: 1 + int(9999) });
  const last = scores.at(-1), w = last.indexOf(0);
  Object.assign(game.state, { hands, scores, roundIndex: played - 1, phase: done ? 'gameEnd' : 'roundEnd', result: { winner: w < 0 ? null : w, points: last } });
  return game;
}

/** Abre una pantalla, la lee y la cierra. */
async function look(open, read) {
  const shut = open();
  await wait(25);
  const dlg = $$('dialog').at(-1);
  try { return await read(dlg); } finally { for (const d of $$('dialog')) { d.dispatchEvent(new Event('close')); d.remove(); } await Promise.race([shut, wait(5)]); }
}

export async function run(times = 40, seed = 1) {
  const rng = createRng(seed), seen = {}, wrong = [];
  const each = (kind) => { seen[kind] = (seen[kind] ?? 0) + 1; };
  const same = (where, game, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) wrong.push(`${where}: se lee ${JSON.stringify(got)} y es ${JSON.stringify(want)} · ${JSON.stringify(game.state.scores)}`); };
  const order = (rows) => rows.toSorted((a, b) => a.place - b.place);

  for (let k = 0; k < times; k++) for (const modern of [false, true]) {
    const format = modern ? 'copa' : 'clasico', played = 1 + Math.floor(rng() * 8), all = k % 2 ? 8 : played;
    // Cada uno por su lado: Individual con uno, dos o tres rivales, Online y el Tour.
    for (const [mode, scoring, n] of [['Individual', 'clasica', 2 + k % 3], ['Online', k % 2 ? 'torneo' : 'clasica', 3 + k % 2], ['Tour', 'invertido', 3]]) {
      const even = k % 3 === 0 ? [0, 1] : k % 3 === 1 && n > 2 ? [1, 2] : null, game = make(rng, { scoring, tally: format, n, rounds: GAME_ROUNDS, played: all, even });
      const sides = game.state.players.map((_, p) => [p]), rows = tally(game.state.scores, sides, { modern, byWon: scoring === 'invertido' && !modern }), sorted = order(rows), where = `${mode} ${format}`, main = (x) => (modern ? x.cup : x.total), name = (x) => game.state.players[x.who[0]].name;
      const list = (dlg, li, value) => $$(li, dlg).map((el) => [text(el.querySelector('strong')), num(el.querySelector('.place, .plinth > b')), num(value(el))]);
      await look(() => showRoundEnd(game, () => {}), (dlg) => {
        same(`${where}, cierre de ronda`, game, list(dlg, '.tally li', (el) => el.querySelector(modern ? '.total .cup' : '.total')), sorted.map((x) => [name(x), x.place, main(x)]));
        const added = (x) => game.state.scores.at(-1)[x.who[0]];
        if (!modern) same(`${where}, lo sumado`, game, $$('.tally li', dlg).map((el) => num(el.querySelector('.sum'))), sorted.map(added));
        else { // qué pasó, cuánto valió y, sólo si va igualado, lo que suman sus cartas
          const was = tally(game.state.scores.slice(0, -1), sides, { modern }), crossed = (x) => Math.floor(x.total / 100) > Math.floor((x.total - added(x)) / 100);
          same(`${where}, lo que pasó`, game, $$('.tally li', dlg).map((el) => { const says = text(el.querySelector('.name small')), past = says.match(/los (\d+)/); return [/la ronda$/.test(says) ? 0 : num(el.querySelector('.name small')), past && Number(past[1])]; }), sorted.map((x) => [added(x), crossed(x) ? Math.floor(x.total / 100) * 100 : null]));
          same(`${where}, lo que valió`, game, $$('.tally li', dlg).map((el) => (text(el.querySelector('.sum')) === 'igual' ? 0 : num(el.querySelector('.sum')))), sorted.map((x) => x.cup - was[x.who[0]].cup));
          same(`${where}, cartas`, game, $$('.tally li', dlg).map((el) => (el.querySelector('.total small') ? num(el.querySelector('.total small')) : null)), sorted.map((x) => (rows.some((y) => y !== x && y.cup === x.cup) ? x.total : null)));
        }
        same(`${where}, coronas`, game, $$('.tally li.first', dlg).length, rows.filter((x) => x.place === 1).length);
      });
      for (const open of [showScores, showFinalScores]) await look(() => open(game), (dlg) => {
        const heads = $$('thead tr:first-child th', dlg), says = text(dlg.querySelector('.leads')), first = sorted.filter((x) => x.place === 1);
        same(`${where}, puntajes`, game, $$('.main td', dlg).map((td, i) => [text(heads[i].querySelector('strong')), num(heads[i].querySelector('.place')), num(td)]), sorted.map((x) => [name(x), x.place, main(x)]));
        same(`${where}, corona de la tabla`, game, $$('.main td', dlg).map((td) => !!td.querySelector('.icon path[d*="M4 18h16"]')), sorted.map((x) => x.place === 1));
        same(`${where}, cada ronda`, game, $$('tbody tr:not(.pending)', dlg).map((tr) => $$('td', tr).map(num)), game.state.scores.map((r) => sorted.map((x) => r[x.who[0]])));
        if (modern) same(`${where}, cartas de la tabla`, game, $$('.also td', dlg).map(num), sorted.map((x) => x.total));
        same(`${where}, quién va primero: ${says}`, game, [/mpat(e|ados)\b/.test(says), first.length > 1 || (first[0].who[0] === 0 ? /^(Vas ganando|Ganaste)/ : new RegExp(`^${name(first[0])} (va ganando|ganó)`)).test(says), /menos puntos|más rondas/.test(says)], [first.length > 1, true, first.length === 1 && main(sorted[0]) === main(sorted[1])]);
      });
      if (all === 8) await look(() => showFinale(game, [], () => {}, scoring === 'invertido' ? { league: { city: CITIES[0], points: [3, 1, 0][rows[0].place - 1] } } : {}), (dlg) => {
        const won = rows[0].place === 1, first = rows.filter((x) => x.place === 1), title = text(dlg.querySelector('h2')), line = text(dlg.querySelector('.finale-head p'));
        same(`${where}, podio`, game, $$('.podium li', dlg).map((el) => [text(el.querySelector('strong')), num(el.querySelector('.plinth > b')), num(el.querySelector(modern ? '.plinth .cup' : '.plinth span'))]).sort(), rows.map((x) => [name(x), x.place, main(x)]).sort());
        same(`${where}, celebra`, game, [dlg.classList.contains('won'), /Ganaste|Empat/.test(title)], [won, won || (scoring !== 'invertido' && first.length > 1)]);
        if (/desemp|Empate a|Empataste/.test(line)) same(`${where}, empate dicho: ${line}`, game, rows.some((x) => rows.some((y) => x !== y && main(x) === main(y))), true);
        const by = !/Empate a/.test(line) && /ventaja|Quedaste a|a \d+ puntos?$/.test(line) && Number(line.match(/(\d+) puntos?/)[1]), foe = won ? sorted[1] : sorted[0];
        if (by) same(`${where}, distancia: ${line}`, game, by, Math.abs(main(foe) - main(rows[0])));
        same(`${where}, estrellas del tour`, game, scoring === 'invertido' ? num(dlg.querySelector('.league-points b')) : null, scoring === 'invertido' ? [3, 1, 0][rows[0].place - 1] : null);
      });
      each(where);
    }

    // De a dos contra dos: Parejas y Online por equipos.
    {
      const game = make(rng, { scoring: 'torneo', tally: format, n: 4, rounds: GAME_ROUNDS, played: all }), { scores } = game.state;
      if (k % 3 === 0 && all > 1) { const gap = sum(scores.map((r) => r[0] + r[2] - r[1] - r[3])); scores[0][gap > 0 ? 1 : 0] += Math.abs(gap); }
      const rows = tally(scores, [[0, 2], [1, 3]], { modern }), sorted = order(rows), where = `Parejas ${format}`, main = (x) => (modern ? x.cup : x.total), first = (x) => (x.who[0] === 0 ? 'Tú y Dos' : 'Uno y Tres');
      const read = (dlg, li) => $$(li, dlg).map((el) => [text(el.querySelector('.name strong')), num(el.querySelector('.place')), num(el.querySelector(modern ? '.total .cup' : '.total'))]);
      await look(() => TEAM.showRoundEnd(game, () => {}), (dlg) => {
        same(`${where}, cierre de ronda`, game, read(dlg, '.tally li').sort(), sorted.map((x) => [first(x), x.place, main(x)]).sort());
        same(`${where}, lo sumado`, game, $$('.tally li', dlg).map((el) => num(el.querySelector('.sum'))).sort(), sorted.map((x) => sum(x.who.map((p) => scores.at(-1)[p]))).sort());
      });
      await look(() => TEAM.showScores(game), (dlg) => {
        const heads = $$('thead tr:first-child th', dlg), says = text(dlg.querySelector('.leads')), tie = sorted[1].place === 1;
        same(`${where}, puntajes`, game, $$('.main td', dlg).map((td, i) => [text(heads[i].querySelector('strong')), num(heads[i].querySelector('.place')), num(td)]).sort(), sorted.map((x) => [first(x), x.place, main(x)]).sort());
        same(`${where}, cada ronda`, game, $$('tbody tr:not(.pending)', dlg).map((tr) => sum($$('td', tr).map(num))), scores.map(sum));
        same(`${where}, qué equipo va primero: ${says}`, game, [/^(Van empatados|Empate)/.test(says), /^(Va ganando|Ganó) tu equipo/.test(says)], [tie, !tie && sorted[0].who[0] === 0]);
      });
      if (all === 8) await look(() => TEAM.showFinale(game, () => {}), (dlg) => {
        const title = text(dlg.querySelector('h2')), tie = rows[1].place === rows[0].place;
        same(`${where}, final`, game, [dlg.classList.contains('won'), title], [rows[0].place === 1, tie ? '¡Empate!' : rows[0].place === 1 ? '¡Ganó tu equipo!' : 'Ganan Uno y Tres']);
      });
      each(where);
    }

    // Los duelos del torneo.
    const stage = k % 4, list = roundsIn(STAGES[stage], format), goal = Math.ceil(list.length / 2), where = `Torneo ${format}`;
    let game;
    do {
      game = make(rng, { scoring: 'eliminatoria', tally: format, n: 2, rounds: list, played: 1 + Math.floor(rng() * list.length), even: !modern && k % 2 ? [0, 1] : null });
      const s = game.state, [a, b] = s.scores.at(-1);
      if (modern) { const wins = tally(s.scores, [[0], [1]], { wins: true }), top = Math.max(...wins.map((x) => x.won)), before = tally(s.scores.slice(0, -1), [[0], [1]], { wins: true }); if (Math.max(...before.map((x) => x.won)) >= goal) { game = null; continue; } s.phase = top >= goal ? 'gameEnd' : 'roundEnd'; s.result = { winner: a === b ? null : a < b ? 0 : 1, points: [a, b], closed: a === 0 || b === 0 }; }
    } while (!game);
    const { state: s } = game, over = s.phase === 'gameEnd', rows = tally(s.scores, [[0], [1]], modern ? { wins: true } : { byWon: true }), what = stage === 3 ? 'la final' : 'el duelo', sorted = order(rows);
    if (!modern && over && rows.every((x) => x.place === 1)) s.phase = 'roundEnd'; // iguales en todo: se juega otra, y no hay a quién celebrar
    const ends = s.phase === 'gameEnd', champion = rows.findIndex((x) => x.place === 1);
    await look(() => (modern ? showDuelRound(game, stage) : showPointsRound(game, stage, () => {})), (dlg) => {
      const title = text(dlg.querySelector('h2'));
      if (ends) same(`${where}, quién pasa`, game, title, champion ? `Uno ganó ${what}` : `¡Ganaste ${what}!`);
      else same(`${where}, no se adelanta`, game, /duelo|la final/.test(title), false);
      if (modern) same(`${where}, marcador`, game, text(dlg.querySelector('.tally-score')), `${rows[0].won}–${rows[1].won}`);
      else same(`${where}, cierre`, game, $$('.tally li', dlg).map((el) => [text(el.querySelector('strong')), num(el.querySelector('.place')), num(el.querySelector('.total'))]), sorted.map((x) => [s.players[x.who[0]].name, x.place, x.total]));
    });
    await look(() => (modern ? showDuelScores : showPointsScores)(game, stage, () => {}), (dlg) => {
      if (modern) same(`${where}, puntajes`, game, text(dlg.querySelector('.tally-score')), `${rows[0].won}–${rows[1].won}`);
      else same(`${where}, puntajes`, game, $$('.main td', dlg).map(num), sorted.map((x) => x.total));
    });
    each(where);
  }
  if (wrong.length) throw new Error(`${wrong.length} no cuadran:\n${wrong.slice(0, 12).join('\n')}`);
  return seen;
}
