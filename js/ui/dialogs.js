import { h } from './dom.js';
import { getRound } from '../engine/rules.js';
import { icon } from './icons.js';
import { sortCards } from '../engine/cards.js';
import { ruleOf } from '../engine/scoring.js';
import { cup, evened, shortRounds, tied } from './points.js';
import { picture, avatar } from './card-view.js';

function open(cls, title, body, button) {
  return new Promise((resolve) => {
    const dlg = h('dialog', { class: cls, 'aria-label': title },
      h('h2', {}, title), h('div.dlg-body', {}, body),
      h('form', { method: 'dialog' }, h('button.btn.solid', { autofocus: true }, button)));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Última ronda, posiciones de todos y la tabla de rondas. La persona es siempre el jugador 0. */
export function scoreTable(game, hands = null) {
  const { players, scores, rounds, phase } = game.state;
  const total = game.totals, best = scores.length ? game.winners : [], cups = game.ranking[0].cup === null ? null : game.ranking.sort((a, b) => a.player - b.player).map((x) => x.cup);
  const foot = (label, cells, mark) => h('tr', { class: mark ? 'decides' : '' }, h('th', {}, label), cells.map((t, p) => h('td', { class: mark && best.includes(p) ? 'best' : '' }, mark && best.includes(p) && icon('crown'), t)));
  const table = game.ranking, why = best.length > 1 ? '' : tied(table[0], table) ? ', por menos puntos' : evened(table[0], table) ? ', por más rondas' : '';
  const last = scores.length - 1, closer = scores[last]?.indexOf(0) ?? -1, over = phase === 'gameEnd';
  const tag = best.length > 1 ? (over ? 'Empate' : 'Van empatados') : best[0] === 0 ? (over ? '¡Ganaste!' : 'Vas ganando') : over ? 'Ganó la partida' : 'Va ganando';
  const summary = last >= 0 && h('div.summary', {},
    h('p.last-round', {}, h('span', {}, `Última ronda: ${getRound(rounds[last]).name}`),
      closer < 0 ? h('strong', {}, 'Nadie cerró') : h('strong', {}, icon('crown'), closer ? `${players[closer].name} cerró` : 'Cerraste tú')),
    h('ol.standings', {}, table.map((row) => { const { player: i, total: t, cup: c, place } = row; return h('li', { class: `${place === 1 ? 'first' : ''} ${over ? 'final' : ''}` },
      h('b.place', {}, `${place}º`),
      avatar(players[i]) ?? h('span.avatar.initial', { 'aria-hidden': 'true' }, players[i].name.trim().charAt(0).toUpperCase()),
      h('div.name', {}, h('strong', {}, players[i].name), place === 1 && h('small', {}, tag + why)),
      h('div.left-cards', {}, hands?.[i].length ? sortCards(hands[i]).map((c) => picture(c)) : ''),
      h('span.round-points', {}, `+${scores[last][i]}`, h('small', {}, 'esta ronda')),
      c === null ? h('span.total', {}, String(t), h('small', {}, evened(row, table) ? shortRounds(row.won) : 'en total')) : h('span.total', {}, cup(c), h('small', { class: tied(row, table) ? 'breaks' : '' }, `${t} pts`))); })));
  return h('div', {}, summary, h('div.scroll', {}, h('table.scores', {},
    h('thead', {}, h('tr', {}, h('th', {}, 'Ronda'), players.map((p) => h('th', {}, avatar(p), p.name)))),
    h('tbody', {}, rounds.map((id, r) => h('tr', { class: r === last ? 'last' : scores[r] ? '' : 'pending' },
      h('th', {}, getRound(id).name, r === last && h('em', {}, 'Última')), players.map((_, p) => h('td', { class: scores[r]?.[p] === 0 ? 'zero' : '' }, scores[r]?.[p] === 0 && icon('crown'), scores[r] ? String(scores[r][p]) : '–'))))),
    h('tfoot', {}, foot('Total', total.map(String), !cups), cups && foot('Moderna', cups.map(cup), true)))));
}

export const showScores = (game) => open('dlg-scores', 'Puntajes', [scoreTable(game), h('p.note', {}, ruleOf(game.state))], 'Volver a la mesa');

export const showFinalScores = (game) => open('dlg-round', 'Puntajes de la partida', scoreTable(game, game.state.hands), 'Volver');
