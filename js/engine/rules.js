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
/** Fases del torneo, de 16 jugadores a la final. La tercera ronda sólo se juega si van 1–1. La escala real queda fuera: de a dos, en 1 de cada 5 nadie logra cerrar. */
export const STAGES = [
  { name: 'Primera ronda', at: 'la primera ronda', rounds: ['3t', '3e', 'sucia'] },
  { name: 'Segunda ronda', at: 'la segunda ronda', rounds: ['2t1e', '4t', 'sucia'] },
  { name: 'Semifinal', at: 'la semifinal', rounds: ['1t2e', '3e', 'sucia'] },
  { name: 'Final', at: 'la final', rounds: ['3e', '4t', 'sucia'] },
];
/** Rondas ganadas que bastan para llevarse un duelo. */
export const DUEL_WINS = 2;
/** Largo de una partida clásica o de copa según sus rondas. */
export const lengthOf = (rounds) => (rounds.includes('real') ? 'larga' : rounds.includes('3e') ? 'normal' : 'corta');

export const getRound = (id) => ROUNDS.find((r) => r.id === id);
/** Cartas exactas que lleva cada combinación al bajarse. */
export const meldSize = (type, rules) => (type === 'trio' ? rules.minTrio : type === 'escala' ? rules.minRun : 13);
export const isFull = (type) => type === 'sucia' || type === 'color' || type === 'real';
