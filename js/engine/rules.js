// Reglas configurables y catálogo de rondas. Para agregar una ronda basta
// con sumar una entrada a ROUNDS.
export const DEFAULT_RULES = {
  handSize: 12,
  minTrio: 3,
  minRun: 4,
  maxJokers: 1,            // comodines por trío o escala
  fullJokers: { sucia: 1, color: 1, real: 0 }, // comodines en las escalas de 13
  wrapRuns: true,          // la escala puede dar la vuelta: Q-K-A-2
  layOffSameTurn: false,   // botar en la mesa en el mismo turno en que te bajas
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

export const getRound = (id) => ROUNDS.find((r) => r.id === id);
export const isFull = (type) => type === 'sucia' || type === 'color' || type === 'real';
