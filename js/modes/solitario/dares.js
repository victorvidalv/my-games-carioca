// Los retos: en cada partida, algo más que intentar, si se quiere. Nunca cambian las reglas ni impiden ganar.
// Sus números salen de la solución que se conoce de ese reparto, con holgura: siempre se pueden cumplir.
import { LEVELS } from './levels.js';

const up = (n) => Math.ceil(n / 5) * 5;
const DARES = {
  firme: { ask: () => 0, about: () => 'Gana sin deshacer', met: (g) => (g.undos ? false : null) },
  solo: { ask: () => 0, about: () => 'Gana sin pedir pistas', met: (g) => (g.hints ? false : null) },
  corto: { ask: ({ par }, room) => up(par * room), about: (n) => `Gana en ${n} movimientos o menos`, met: (g, n) => (g.made > n ? false : null), not: 'medido' },
  vueltas: { ask: ({ laps }) => laps + 1, about: (n) => (n === 1 ? 'Gana dando vuelta el mazo una sola vez' : `Gana dando vuelta el mazo ${n} veces a lo más`), met: (g, n) => (g.state.laps > n ? false : null) },
  hueco: { ask: ({ empty }, room) => empty && up(empty * room), about: (n) => `Vacía una columna antes de ${n} movimientos`, met: (g, n) => early(g.marks.empty, g.made, n) },
  ases: { ask: ({ aces }, room) => aces && up(aces * room), about: (n) => `Sube los cuatro ases antes de ${n} movimientos`, met: (g, n) => early(g.marks.aces, g.made, n) },
};
/** Algo que se logra en el camino: en qué movimiento fue, si ya fue. */
const early = (when, made, n) => (when ? when <= n : made >= n ? false : null);
const NEEDS = ['hueco', 'ases']; // éstos piden un número; sin él no hay reto

/** El reto que toca, { id, n }. facts: { par, laps, empty, aces } del reparto. turn: el que sigue en la rueda; last: el de la vez pasada, que no se repite. */
export function pickDare(facts, { mode, level, turn, last }) {
  const list = Object.entries(DARES).filter(([id, d]) => d.not !== mode && id !== last).map(([id, d]) => ({ id, n: d.ask(facts, LEVELS[level].room) })).filter(({ id, n }) => n || !NEEDS.includes(id));
  return list[turn % list.length];
}
export const isDare = (x) => Object.hasOwn(DARES, x?.id ?? '') && Number.isSafeInteger(x.n) && x.n >= 0;
export const dareText = ({ id, n }) => DARES[id].about(n);
/** true si ya se cumplió, false si ya no se puede, null si está por verse. won: la partida terminó. */
export function dareState(game, won = false) {
  const met = DARES[game.dare.id].met(game, game.dare.n);
  return met === null && won ? !NEEDS.includes(game.dare.id) : met;
}
