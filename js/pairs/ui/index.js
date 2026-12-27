// La mesa por equipos: qué se cuenta de cada uno, el resumen de la ronda, los puntajes y el final. Las usan el modo Parejas y el juego en línea.
import { mateOf, mates, placesOf, sidesOf } from '../teams.js';
import { outcome } from './words.js';
import { Ask } from './ask.js';
import { Peek } from './peek.js';
import { showScores } from './scores.js';
import { showRoundEnd } from './round.js';
import { showFinale } from './finale.js';

export const TEAM = {
  ours: (player) => mates(player, 0),
  /** El puntaje es del equipo: se ve en la barra propia y en los rivales; sobre el compañero basta decir que lo es. */
  standings: ({ state }) => sidesOf(state).flatMap(({ players, total, cup }) => players.map((player) => ({ player, ...(player === mateOf(0) ? { total: null, cup: null, tag: 'Equipo' } : { total, cup, tag: player ? '' : 'Equipo' }) }))),
  places: ({ state }) => placesOf(state),
  outcome: ({ state }) => outcome(sidesOf(state)),
  peek: (on) => new Peek(on),
  ask: (on) => new Ask(on),
  showScores, showRoundEnd, showFinale,
};
