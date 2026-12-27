// Cada uno por su lado: las pantallas de siempre. Lo mismo que ofrece team/index.js cuando se juega por equipos, así la mesa (table.js) no distingue.
import { tied } from '../../../ui/points.js';
import { showScores } from '../../../ui/dialogs.js';
import { showRoundEnd } from '../../../ui/round-end.js';
import { showFinale } from '../../../ui/finale.js';

export const ALONE = {
  /** ¿Lo que hace ese puesto le sirve a la persona, que está siempre en el 0? */
  ours: (player) => player === 0,
  standings: (game) => game.ranking,
  /** Cómo le fue a la persona: { won, how: 'win' | 'lose' | 'tie', tiebreak: la copa se decidió por los puntos de cartas }. */
  outcome({ winners, ranking }) {
    const won = winners.includes(0), mine = ranking.find((r) => r.player === 0);
    return { won, how: winners.length > 1 ? 'tie' : won ? 'win' : 'lose', tiebreak: mine.cup === ranking[0].cup && tied(mine, ranking) };
  },
  /** Para mirar las cartas del compañero (team/peek.js) y contestarle si se baja (team/ask.js): aquí no hay. */
  peek: () => null,
  ask: () => null,
  showScores,
  showRoundEnd,
  showFinale: (game, onReveal) => showFinale(game, [], onReveal),
};
