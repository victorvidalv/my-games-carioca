// Duelo del torneo en Clásica: el cierre de ronda y los puntajes de siempre, con lo que cambia por ser un duelo. Al terminar, el cartel es de quien pasa de fase, que no siempre es quien cerró.
import { CLASSIC } from '../../../engine/names.js';
import { scoreTable } from '../../../ui/dialogs.js';
import { showRoundEnd } from '../../../ui/round-end.js';
import { count } from '../../../ui/points.js';
import { roundsIn, STAGES } from '../../../engine/rules.js';
import { ruleOf } from '../../../engine/scoring.js';
import { duelScores } from './duel-scores.js';

/** Se resuelve al seguir: a la ronda siguiente o, si el duelo terminó, al cuadro. */
export function showPointsRound(game, stage, sound) {
  const { players, phase, rounds, roundIndex } = game.state, last = roundIndex >= roundsIn(STAGES[stage], CLASSIC).length - 1;
  if (phase !== 'gameEnd') return showRoundEnd(game, sound, last ? { line: `Empate a ${count(game.totals[0])}: se juega otra ronda`, next: 'Desempatar' } : {});
  const [first, second] = game.ranking, what = stage === STAGES.length - 1 ? 'la final' : 'el duelo';
  return showRoundEnd(game, sound, {
    won: first.player, next: 'Ver el cuadro',
    title: first.player ? `${players[first.player].name} ganó ${what}` : `¡Ganaste ${what}!`,
    line: first.total === second.total ? `Empate a ${count(first.total)}: decidieron las rondas ganadas, ${first.won} contra ${second.won}` : `${count(first.total)} contra ${second.total} en ${rounds.length} rondas`,
  });
}

/** Cómo va el duelo, desde la mesa. onBoard abre el cuadro. */
export const showPointsScores = (game, stage, onBoard) => duelScores(STAGES[stage].name, [scoreTable(game)], ruleOf(game.state), onBoard);
