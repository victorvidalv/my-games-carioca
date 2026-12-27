// Los puntajes por equipos: cómo va cada uno y, ronda por ronda, lo que puso cada jugador.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { avatar } from '../../../ui/card-view.js';
import { cup } from '../../../ui/points.js';
import { getRound } from '../../../engine/rules.js';
import { ruleOf, sidesOf } from '../../teams.js';
import { isOurs, outcome, teamName } from './words.js';

function body(game) {
  const { state } = game, { players, scores, rounds, phase } = state, sides = sidesOf(state), { how, tiebreak } = outcome(sides), last = scores.length - 1, over = phase === 'gameEnd', cups = sides[0].cup !== null;
  const said = how === 'tie' ? (over ? 'Empate' : 'Van empatados') : `${over ? '¡Ganó' : 'Va ganando'} tu equipo${over ? '!' : ''}`, tag = how === 'lose' ? (over ? 'Ganan la partida' : 'Van ganando') : said;
  const closer = scores[last]?.indexOf(0) ?? -1, columns = sides.toSorted((a, b) => isOurs(b) - isOurs(a)); // las columnas de cada equipo, juntas y las propias primero
  const cells = columns.flatMap((x) => x.players), each = game.totals, best = (x) => x.place === 1 && last >= 0;
  const foot = (label, value, mark) => h('tr', { class: mark ? 'decides' : '' }, h('th', {}, label), columns.map((x) => h('td', { colspan: 2, class: mark && best(x) ? 'best' : '' }, mark && best(x) && icon('crown'), value(x))));
  return h('div', {},
    last >= 0 && h('div.summary', {},
      h('p.last-round', {}, h('span', {}, `Última ronda: ${getRound(rounds[last]).name}`), h('strong', {}, closer >= 0 && icon('crown'), closer < 0 ? 'Nadie cerró' : closer ? `${players[closer].name} cerró` : 'Cerraste tú')),
      h('ol.standings.sides', {}, sides.map((x) => h('li', { class: `${x.place === 1 ? 'first' : ''} ${over ? 'final' : ''}` },
        h('b.place', {}, `${x.place}º`), h('div.duo', {}, x.players.map((i) => avatar(players[i]))),
        h('div.name', {}, h('strong', {}, teamName(players, x.players)), x.place === 1 && h('small', {}, tag + (tiebreak ? ', por menos puntos' : ''))),
        h('span.round-points', {}, `+${x.players.reduce((sum, i) => sum + scores[last][i], 0)}`, h('small', {}, 'esta ronda')),
        h('span.total', {}, cups ? [cup(x.cup), h('small', { class: tiebreak ? 'breaks' : '' }, `${x.total} pts`)] : [String(x.total), h('small', {}, 'en total')]))))),
    h('div.scroll', {}, h('table.scores.by-team', {},
      h('thead', {}, h('tr', {}, h('th', {}, 'Ronda'), cells.map((i) => h('th', {}, avatar(players[i]), players[i].name)))),
      h('tbody', {}, rounds.map((id, r) => h('tr', { class: r === last ? 'last' : scores[r] ? '' : 'pending' },
        h('th', {}, getRound(id).name, r === last && h('em', {}, 'Última')), cells.map((i) => h('td', { class: scores[r]?.[i] === 0 ? 'zero' : '' }, scores[r]?.[i] === 0 && icon('crown'), scores[r] ? String(scores[r][i]) : '–'))))),
      h('tfoot', {}, h('tr', {}, h('th', {}, 'Cada uno'), cells.map((i) => h('td', {}, String(each[i])))), foot('Equipo', (x) => String(x.total), !cups), cups && foot('Copa', (x) => cup(x.cup), true)))));
}

function open(cls, title, content, button) {
  const dlg = h('dialog', { class: cls, 'aria-label': title }, h('h2', {}, title), h('div.dlg-body', {}, content), h('form', { method: 'dialog' }, h('button.btn.solid', { autofocus: true }, button)));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}
export const showScores = (game) => open('dlg-scores', 'Puntajes por equipo', [body(game), h('p.note', {}, ruleOf(game.state))], 'Volver a la mesa');
export const showFinalScores = (game) => open('dlg-round', 'Puntajes de la partida', body(game), 'Volver');
