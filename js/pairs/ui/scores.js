// Los puntajes por equipos: cómo va cada uno y, ronda por ronda, lo que puso cada jugador.
import { h } from '../../ui/dom.js';
import { scoreDialog, scoreSheet } from '../../ui/score-sheet.js';
import { ruleOf, sidesOf } from '../teams.js';
import { isOurs, teamName } from './words.js';

const OURS = { leads: 'Va ganando tu equipo', won: 'Ganó tu equipo', alike: 'empata', has: 'tiene', got: 'ganó', with: 'con tu equipo' };
const theirs = (name) => ({ leads: `Van ganando ${name}`, won: `Ganan ${name}`, alike: 'empatan', has: 'tienen', got: 'ganaron', with: `con ${name}` });

const body = ({ state }, hands = null) => [
  scoreSheet(state, sidesOf(state).map((x) => ({ ...x, title: teamName(state.players, x.players) })), { say: (x) => (isOurs(x) ? OURS : theirs(x.title)), of: (x) => x.players, hands }),
  h('p.note', {}, ruleOf(state)),
];
export const showScores = (game) => scoreDialog('dlg-scores', 'Puntajes por equipo', body(game), 'Volver a la mesa');
export const showFinalScores = (game) => scoreDialog('dlg-round', 'Puntajes de la partida', body(game, game.state.hands), 'Volver');
