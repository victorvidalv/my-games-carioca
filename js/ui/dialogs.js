// Los puntajes de una partida en que cada uno va por su lado. La persona es siempre el jugador 0.
import { ruleOf } from '../engine/scoring.js';
import { h } from './dom.js';
import { scoreDialog, scoreSheet, someone, YOU } from './score-sheet.js';

/** hands: lo que le quedó a cada uno, al terminar la partida. known: cuántas rondas ya se sabe cuáles son, si no son todas. */
export const scoreTable = (game, hands = null, known) => scoreSheet(game.state, game.ranking, { say: (row) => (row.player === 0 ? YOU : someone(game.state.players[row.player].name)), hands, known });

export const showScores = (game, known) => scoreDialog('dlg-scores', 'Puntajes', [scoreTable(game, null, known), h('p.note', {}, ruleOf(game.state))], 'Volver a la mesa');

export const showFinalScores = (game) => scoreDialog('dlg-round', 'Puntajes de la partida', [scoreTable(game, game.state.hands), h('p.note', {}, ruleOf(game.state))], 'Volver');
