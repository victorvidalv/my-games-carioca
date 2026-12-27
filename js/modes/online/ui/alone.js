// Cada uno por su lado: las pantallas de siempre. Lo mismo que ofrece team/index.js cuando se juega por equipos, así la mesa (table.js) no distingue.
import { outcomeOf } from '../../../engine/scoring.js';
import { showScores } from '../../../ui/dialogs.js';
import { showRoundEnd } from '../../../ui/round-end.js';
import { showFinale } from '../../../ui/finale.js';

export const ALONE = {
  /** ¿Lo que hace ese puesto le sirve a la persona, que está siempre en el 0? */
  ours: (player) => player === 0,
  standings: (game) => game.ranking,
  /** El lugar de cada puesto. */
  places: (game) => game.places,
  /** Cómo le fue a la persona (scoring.js, outcomeOf). */
  outcome: ({ ranking }) => outcomeOf(ranking),
  /** Para mirar las cartas del compañero (team/peek.js) y contestarle si se baja (team/ask.js): aquí no hay. */
  peek: () => null,
  ask: () => null,
  showScores,
  showRoundEnd,
  showFinale: (game, onReveal, stars) => showFinale(game, stars, onReveal),
};
