// Los cuatro niveles y los tres modos del Solitario.
// La dificultad está en el reparto, y es medida: ease es qué parte de las veces lo gana, a la primera, alguien que juega sin pensar mucho (casual.js); los que quedan entre esos dos números son los de ese nivel (deals.js). Todos tienen solución.
//   take    cuántas cartas se sacan del mazo
//   slack   en Movimientos limitados, cuántos se dan por cada uno que tomó la mejor solución encontrada
//   pace    en Contrarreloj, cuántos segundos se dan por cada uno de esos movimientos
//   room    lo mismo que slack, para los retos (dares.js)
export const LEVELS = {
  facil: { name: 'Fácil', take: 1, ease: [.85, 1], slack: 1.8, pace: 6, room: 1.6, about: 'De a una carta. Los repartos más amables.' },
  normal: { name: 'Normal', take: 1, ease: [.35, .7], slack: 1.6, pace: 5, room: 1.5, about: 'De a una carta. Hay que mirar antes de mover.' },
  dificil: { name: 'Difícil', take: 3, ease: [.15, .5], slack: 1.5, pace: 6, room: 1.4, about: 'De a tres cartas. El orden del mazo importa.' },
  experto: { name: 'Experto', take: 3, ease: [0, .03], slack: 1.4, pace: 5, room: 1.35, about: 'De a tres cartas y repartos cerrados: se ganan planeando.' },
};
export const MODES = {
  libre: { name: 'Clásico', icon: 'cards', about: 'Sin límites, a tu ritmo' },
  medido: { name: 'Movimientos limitados', icon: 'steps', about: 'Gana antes de que se te acaben' },
  reloj: { name: 'Contrarreloj', icon: 'clock', about: 'Gana antes de que se acabe el tiempo' },
};
export const DEFAULT = { mode: 'libre', level: 'facil' };
export const cleanChoice = (x) => ({ mode: Object.hasOwn(MODES, x?.mode) ? x.mode : DEFAULT.mode, level: Object.hasOwn(LEVELS, x?.level) ? x.level : DEFAULT.level });

const up = (n, step) => Math.ceil(n / step) * step;
/** De cuánto se dispone: movimientos, ms o null. par: en cuántos movimientos se sabe que se gana ese reparto. */
export const limitOf = (mode, level, par) => (mode === 'medido' ? up(par * LEVELS[level].slack, 5) : mode === 'reloj' ? up(par * LEVELS[level].pace, 30) * 1000 : null);
