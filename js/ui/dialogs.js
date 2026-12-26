import { h } from './dom.js';
import { getRound } from '../engine/rules.js';
import { icon } from './icons.js';
import { sortCards } from '../engine/cards.js';
import { SCORING, scoringOf } from '../engine/scoring.js';
import { count, cup, tied } from './points.js';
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
function scoreTable(game, hands = null) {
  const { players, scores, rounds, phase } = game.state;
  const total = game.totals, best = scores.length ? game.winners : [], cups = game.ranking[0].cup === null ? null : game.ranking.sort((a, b) => a.player - b.player).map((x) => x.cup);
  const foot = (label, cells, mark) => h('tr', { class: mark ? 'decides' : '' }, h('th', {}, label), cells.map((t, p) => h('td', { class: mark && best.includes(p) ? 'best' : '' }, mark && best.includes(p) && icon('crown'), t)));
  const table = game.ranking, byCards = best.length === 1 && tied(table[0], table) ? ', por menos puntos' : '';
  const last = scores.length - 1, closer = scores[last]?.indexOf(0) ?? -1, over = phase === 'gameEnd';
  const tag = best.length > 1 ? (over ? 'Empate' : 'Van empatados') : best[0] === 0 ? (over ? '¡Ganaste!' : 'Vas ganando') : over ? 'Ganó la partida' : 'Va ganando';
  const summary = last >= 0 && h('div.summary', {},
    h('p.last-round', {}, h('span', {}, `Última ronda: ${getRound(rounds[last]).name}`),
      closer < 0 ? h('strong', {}, 'Nadie cerró') : h('strong', {}, icon('crown'), closer ? `${players[closer].name} cerró` : 'Cerraste tú')),
    h('ol.standings', {}, table.map((row) => { const { player: i, total: t, cup: c, place } = row; return h('li', { class: `${place === 1 ? 'first' : ''} ${over ? 'final' : ''}` },
      h('b.place', {}, `${place}º`),
      avatar(players[i]) ?? h('span.avatar.initial', { 'aria-hidden': 'true' }, players[i].name.trim().charAt(0).toUpperCase()),
      h('div.name', {}, h('strong', {}, players[i].name), place === 1 && h('small', {}, tag + byCards)),
      h('div.left-cards', {}, hands?.[i].length ? sortCards(hands[i]).map((c) => picture(c)) : ''),
      h('span.round-points', {}, `+${scores[last][i]}`, h('small', {}, 'esta ronda')),
      c === null ? h('span.total', {}, String(t), h('small', {}, 'en total')) : h('span.total', {}, cup(c), h('small', { class: tied(row, table) ? 'breaks' : '' }, `${t} pts`))); })));
  return h('div', {}, summary, h('div.scroll', {}, h('table.scores', {},
    h('thead', {}, h('tr', {}, h('th', {}, 'Ronda'), players.map((p) => h('th', {}, avatar(p), p.name)))),
    h('tbody', {}, rounds.map((id, r) => h('tr', { class: r === last ? 'last' : scores[r] ? '' : 'pending' },
      h('th', {}, getRound(id).name, r === last && h('em', {}, 'Última')), players.map((_, p) => h('td', { class: scores[r]?.[p] === 0 ? 'zero' : '' }, scores[r]?.[p] === 0 && icon('crown'), scores[r] ? String(scores[r][p]) : '–'))))),
    h('tfoot', {}, foot('Total', total.map(String), !cups), cups && foot('Copa', cups.map(cup), true)))));
}

export const showScores = (game) => open('dlg-scores', 'Puntajes', [scoreTable(game), h('p.note', {}, SCORING[scoringOf(game.state.scoring)].rule)], 'Volver a la mesa');

export const showFinalScores = (game) => open('dlg-round', 'Puntajes de la partida', scoreTable(game, game.state.hands), 'Volver');

/** Antes de borrar una partida guardada. Devuelve 'resume', 'new' o null si se arrepiente. */
export function askNewGame(game) {
  const { roundIndex, rounds, scoring } = game.state;
  const mine = game.ranking.find((x) => x.player === 0);
  const progress = game.state.scores.length ? `vas ${mine.place}º con ${mine.cup === null ? count(mine.total) : count(mine.cup, ' de copa')}` : 'recién empezando';
  return askErase('¿Borrar la partida guardada?', `En ${scoring === 'invertido' ? 'la copa invertida' : SCORING[scoringOf(scoring)].name} estás en la ronda ${roundIndex + 1} de ${rounds.length}, ${progress}. Si empiezas otra, esta se pierde.`, 'Seguir la guardada', 'Borrar y empezar otra');
}

/** Lo mismo con un torneo a medias. saved: { at, score, rival, level }. */
export const askNewTournament = ({ at, score, rival, level }) => askErase('¿Borrar el torneo guardado?',
  `Estás en ${at} del torneo ${level}, contra ${rival.name}${score ? ` y van ${score}` : ''}. Si empiezas otro, este se pierde.`, 'Seguir el guardado', 'Borrar y empezar otro');

/** Lo mismo con una liga a medias. saved: { place, points, played, level }. */
export const askNewLeague = ({ place, points, played, level }) => askErase('¿Borrar la liga guardada?',
  `${played ? `Llevas ${played} ${played === 1 ? 'fecha' : 'fechas'} de la liga ${level} y vas ${place}º con ${count(points)}` : `Tienes empezada una liga ${level}`}. Si empiezas otra, esta se pierde.`, 'Seguir la guardada', 'Borrar y empezar otra');

function askErase(title, text, resume, erase) {
  return new Promise((resolve) => {
    let choice = null;
    const pick = (what) => () => { choice = what; dlg.close(); };
    const dlg = h('dialog.dlg-ask', { 'aria-label': title },
      h('h2', {}, title),
      h('p', {}, text),
      h('div.ask-actions', {},
        h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: pick('resume') } }, resume),
        h('button.btn.danger.big', { type: 'button', on: { click: pick('new') } }, erase)));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
