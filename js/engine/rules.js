// Reglas configurables y catálogo de rondas. Para agregar una ronda basta
// con sumar una entrada a ROUNDS.
import { CLASSIC } from './names.js';
export const DEFAULT_RULES = {
  handSize: 12,
  minTrio: 3,              // cartas justas al bajarse; en la mesa después pueden crecer
  minRun: 4,
  maxJokers: 1,            // comodines por trío o escala
  fullJokers: { sucia: 1, color: 1, real: 0 }, // comodines en las escalas de 13
  wrapRuns: true,          // la escala puede dar la vuelta: Q-K-A-2
  maxReshuffles: 3,        // al agotarse, la ronda se cierra y todos cuentan
};

export const GROUP_NAMES = {
  trio: 'Trío',
  escala: 'Escala',
  sucia: 'Escala sucia',
  color: 'Escala color',
  real: 'Escala real',
};

export const ROUNDS = [
  { id: '2t', name: '2 tríos', needs: ['trio', 'trio'] },
  { id: '1t1e', name: '1 trío y 1 escala', needs: ['trio', 'escala'] },
  { id: '2e', name: '2 escalas', needs: ['escala', 'escala'] },
  { id: '3t', name: '3 tríos', needs: ['trio', 'trio', 'trio'] },
  { id: '2t1e', name: '2 tríos y 1 escala', needs: ['trio', 'trio', 'escala'] },
  { id: '1t2e', name: '1 trío y 2 escalas', needs: ['trio', 'escala', 'escala'] },
  { id: '3e', name: '3 escalas', needs: ['escala', 'escala', 'escala'] },
  { id: '4t', name: '4 tríos', needs: ['trio', 'trio', 'trio', 'trio'] },
  { id: 'sucia', name: 'Escala sucia', needs: ['sucia'] },
  { id: 'color', name: 'Escala color', needs: ['color'], optional: true },
  { id: 'real', name: 'Escala real', needs: ['real'] },
];

/** Las rondas de siempre, en orden. Hasta la 1.51 se podía elegir jugar 8, 9 o las 10. */
export const FULL_GAME = ROUNDS.filter((r) => !r.optional).map((r) => r.id);
/** Las ocho de una partida, igual en Individual, Parejas y cada fecha del Tour: quedan fuera las dos que más demoran. Las guardadas de 9 o 10 se terminan con las que tenían. */
export const GAME_ROUNDS = FULL_GAME.filter((id) => id !== '3e' && id !== 'real');
/** Rondas de un duelo del torneo. Son de las que dejan bajarse a los dos: en las de 12 o 13 cartas, quien pierde se queda siempre sin bajar. */
const DUEL = ['2t', '1t1e', '3t'];
/** Fases del torneo, de 16 jugadores a la final, que es más larga. El duelo termina apenas alguien junta las que necesita: las últimas rondas sólo se juegan si van parejos. */
export const STAGES = [
  { name: 'Primera ronda', at: 'la primera ronda', rounds: DUEL },
  { name: 'Cuartos de final', at: 'los cuartos de final', rounds: DUEL },
  { name: 'Semifinal', at: 'la semifinal', rounds: DUEL },
  // En Clásica la escala sucia pesa más que las otras cuatro juntas (deja a quien pierde con cien puntos, y ganarla era ganar la final 97 de cada 100 veces): cierra una más pareja.
  { name: 'Final', at: 'la final', rounds: [...DUEL, '2e', 'sucia'], classic: [...DUEL, '2e', '2t1e'] },
];
/** Las rondas de una fase en ese formato (TALLIES, en scoring.js). */
export const roundsIn = (stage, tally) => (tally === CLASSIC && stage.classic) || stage.rounds;
/** Rondas ganadas que bastan para llevarse un duelo: 2 de 3, 3 de 5. */
export const goalOf = (rounds) => (rounds.length >> 1) + 1;

export const getRound = (id) => ROUNDS.find((r) => r.id === id);
/** Cartas exactas que lleva cada combinación al bajarse. */
export const meldSize = (type, rules) => (type === 'trio' ? rules.minTrio : type === 'escala' ? rules.minRun : 13);
export const isFull = (type) => type === 'sucia' || type === 'color' || type === 'real';
