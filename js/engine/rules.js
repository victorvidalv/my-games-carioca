// Reglas configurables y catálogo de rondas. Para agregar una ronda basta
// con sumar una entrada a ROUNDS.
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

/** Rondas de la partida más larga, en orden. */
export const FULL_GAME = ROUNDS.filter((r) => !r.optional).map((r) => r.id);

/** Largo de la partida: cada uno se salta las rondas que más demoran. La escala real sola es cerca del 40 % de la larga. */
export const LENGTHS = {
  corta: { name: 'Corta', skip: ['3e', 'real'] },
  normal: { name: 'Normal', skip: ['real'] },
  larga: { name: 'Larga', skip: [] },
};
/** Torneo invertido: siempre las mismas cinco, de la más difícil a la más fácil. Sin la escala real, que sola duraría más que las otras juntas. */
export const INVERTED = ['sucia', '4t', '3e', '1t2e', '2t1e'];
export const gameRounds = (length, scoring) => (scoring === 'invertido' ? [...INVERTED] : FULL_GAME.filter((id) => !(LENGTHS[length] ?? LENGTHS.normal).skip.includes(id)));
/** Rondas de un duelo del torneo. Son de las que dejan bajarse a los dos: en las de 12 o 13 cartas, quien pierde se queda siempre sin bajar. */
const DUEL = ['2t', '1t1e', '3t'];
/** Fases del torneo, de 16 jugadores a la final, que es más larga. El duelo termina apenas alguien junta las que necesita: las últimas rondas sólo se juegan si van parejos. */
export const STAGES = [
  { name: 'Primera ronda', at: 'la primera ronda', rounds: DUEL },
  { name: 'Cuartos de final', at: 'los cuartos de final', rounds: DUEL },
  { name: 'Semifinal', at: 'la semifinal', rounds: DUEL },
  { name: 'Final', at: 'la final', rounds: [...DUEL, '2e', 'sucia'] },
];
/** Rondas ganadas que bastan para llevarse un duelo: 2 de 3, 3 de 5. */
export const goalOf = (rounds) => (rounds.length >> 1) + 1;
/** Largo de una partida clásica o de copa según sus rondas. */
export const lengthOf = (rounds) => (rounds.includes('real') ? 'larga' : rounds.includes('3e') ? 'normal' : 'corta');

export const getRound = (id) => ROUNDS.find((r) => r.id === id);
/** Cartas exactas que lleva cada combinación al bajarse. */
export const meldSize = (type, rules) => (type === 'trio' ? rules.minTrio : type === 'escala' ? rules.minRun : 13);
export const isFull = (type) => type === 'sucia' || type === 'color' || type === 'real';
