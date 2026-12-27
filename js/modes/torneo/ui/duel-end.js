// Duelo del torneo: cierre de cada ronda y marcador. Sólo importan las rondas ganadas; los puntos se ven cuando deciden, que es si nadie cierra.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { picture, avatar } from '../../../ui/card-view.js';
import { confetti } from '../../../ui/finale.js';
import { winnerPanel } from '../../../ui/round-end.js';
import { pips, versus } from '../../../ui/points.js';
import { sortCards } from '../../../engine/cards.js';
import { getRound, STAGES } from '../../../engine/rules.js';
import { duelWinner, duelWins } from '../../../engine/scoring.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Los dos frente a frente, con sus rondas ganadas. */
function scoreboard({ goal, state: { players, scores } }) {
  const wins = duelWins(scores);
  const side = (p) => h('div.corner', { class: wins[p] > wins[1 - p] ? 'ahead' : '' }, avatar(players[p]), h('strong', {}, players[p].name), pips(wins[p], goal));
  return h('div.scoreboard', { role: 'img', 'aria-label': `${players[0].name} ${wins[0]}, ${players[1].name} ${wins[1]}` }, side(0), h('b.tally-score', {}, versus(...wins)), side(1));
}

/** Una línea por ronda jugada: qué se jugó, quién se la llevó y cómo. pending: también las que faltan. */
function roundList({ goal, state: { players, scores, rounds } }, pending = false) {
  const how = (row) => {
    const w = duelWinner(row);
    if (w === null) return [h('span', {}, `Empate a ${row[0]}: se repite`)];
    return [avatar(players[w]), h('span', {}, row[w] === 0 ? (w ? `${players[w].name} cerró` : 'Cerraste tú') : `${w ? players[w].name : 'Tú'}, por menos puntos: ${row[w]} contra ${row[1 - w]}`)];
  };
  const left = pending ? rounds.slice(scores.length) : [], best = Math.max(...duelWins(scores));
  // Ganando todas las que vienen, ¿alcanza alguien a terminar antes? Entonces esa ronda puede no jugarse.
  const when = (i) => (best + i < goal ? 'Por jugar' : i === left.length - 1 ? `Sólo si van ${versus(goal - 1, goal - 1)}` : 'Si nadie ha ganado antes');
  return h('ol.duel-rounds', {}, scores.map((row, r) => h('li', { class: duelWinner(row) === 0 ? 'mine' : '' }, h('strong', {}, getRound(rounds[r]).name), h('div', {}, how(row)))),
    left.map((id, i) => h('li.pending', {}, h('strong', {}, getRound(id).name), h('div', {}, when(i)))));
}

/** Con qué se quedó cada uno en la mano. */
const leftovers = ({ players, hands, result }) => h('div.leftovers', {}, players.map((p, i) => hands[i].length > 0 && h('div', {}, avatar(p),
  h('div.left-cards', {}, sortCards(hands[i]).map((c) => picture(c))), !result.closed && h('b', {}, `${result.points[i]} pts`))));

/** Se resuelve al seguir: a la ronda siguiente o, si el duelo terminó, al cuadro. */
export function showDuelRound(game, stage) {
  const { state: s } = game, { winner, closed } = s.result, over = s.phase === 'gameEnd', wins = duelWins(s.scores);
  const name = winner === null ? '' : s.players[winner].name, round = getRound(s.rounds[s.roundIndex]).name;
  const what = stage === STAGES.length - 1 ? 'la final' : 'el duelo';
  const title = winner === null ? 'Empate' : over ? (winner ? `${name} ganó ${what}` : `¡Ganaste ${what}!`) : winner ? `${name} ganó la ronda` : '¡Ganaste la ronda!';
  const line = winner === null ? 'Nadie cerró y quedaron iguales: se repite la ronda' : !closed ? `Nadie cerró ${round.toLowerCase()}: gana quien quedó con menos puntos`
    : over ? `${versus(wins[winner], wins[1 - winner])}${stage === STAGES.length - 1 ? `, al mejor de ${STAGES[stage].rounds.length}` : ` en ${STAGES[stage].at}`}` : `${winner ? 'Cerró' : 'Cerraste'} ${round.toLowerCase()}`;
  return new Promise((resolve) => {
    const dlg = h('dialog.round-end.duel-end', { 'aria-label': title },
      winnerPanel(game, { title, line, star: true }),
      h('div.duel-box', {}, scoreboard(game), roundList(game), leftovers(s),
        h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, over ? 'Ver el cuadro' : 'Siguiente ronda')));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    if (winner !== null && !calm.matches) dlg.prepend(confetti(winner ? 14 : over ? 70 : 40));
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Cómo va el duelo, desde la mesa. onBoard abre el cuadro. */
export function showDuelScores(game, stage, onBoard) {
  const title = STAGES[stage].name;
  const dlg = h('dialog.dlg-scores.duel-scores', { 'aria-label': `${title}: marcador` }, h('h2', {}, title),
    h('div.dlg-body', {}, scoreboard(game), roundList(game, true)),
    h('p.note', {}, 'Gana la ronda quien cierra. Si nadie cierra, quien tenga menos puntos en la mano.'),
    h('div.ask-actions', {},
      h('button.btn.solid', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Volver a la mesa'),
      h('button.btn.other', { type: 'button', on: { click: () => { dlg.close(); onBoard(); } } }, icon('bracket'), 'Ver el cuadro')));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}
