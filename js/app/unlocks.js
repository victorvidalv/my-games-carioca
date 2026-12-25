// Rivales por descubrir: en la Clásica, la Copa y la Copa invertida se parte con seis y los demás se abren con las estrellas de ese mismo modo.
// Se calcula siempre de las estrellas guardadas, sin anotar nada aparte: quien ya tenía estrellas ve abierto lo que le corresponde.
// El torneo queda fuera: su cuadro necesita a casi todos desde el primer día.
import { countStars } from './stars.js';

/** Los que están desde el comienzo: uno por cada forma de jugar (js/ai/styles.js). */
export const FREE = 6;
/** Estrellas que pide cada uno de los demás, en orden. Nunca más de las que se pueden ganar en un solo nivel con los que ya están abiertos. */
export const NEEDS = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 15];
/** En qué orden se conocen: primero los seis de partida. En cada modo son otras personas, y también otro orden. */
export const ROAD = {
  clasica: ['scarlett', 'charlie', 'winston', 'ruby', 'vincent', 'vivian', 'arthur', 'grace', 'oliver', 'daisy', 'audrey', 'rusty', 'johnny', 'marcus', 'ginger', 'morgan', 'naomi', 'damian'],
  torneo: ['scarlett', 'charlie', 'winston', 'vivian', 'grace', 'arthur', 'oliver', 'daisy', 'rusty', 'marcus', 'vincent', 'ginger', 'damian', 'johnny', 'audrey', 'ruby', 'morgan', 'naomi'],
  invertido: ['winston', 'charlie', 'scarlett', 'vivian', 'grace', 'vincent', 'oliver', 'daisy', 'rusty', 'arthur', 'marcus', 'ruby', 'johnny', 'naomi', 'audrey', 'damian', 'ginger', 'morgan'],
};

/** Estrellas del modo que pide un rival; 0 si está desde el comienzo. */
export const needOf = (id, scoring) => NEEDS[(ROAD[scoring]?.indexOf(id) ?? -1) - FREE] ?? 0;

/** won: estrellas por rival en ese modo. A quien ya se le ganó alguna vez no se le cierra la puerta. */
export const isOpen = (id, scoring, won) => !needOf(id, scoring) || countStars(won) >= needOf(id, scoring) || won[id].length > 0;

/** Rivales que se abren al pasar de unas estrellas a otras. */
export const openedBy = (scoring, before, after) => (ROAD[scoring] ?? []).filter((id) => !isOpen(id, scoring, before) && isOpen(id, scoring, after));

/** Cuántas estrellas faltan para el próximo; null si ya están todos. */
export function nextIn(scoring, won) {
  const left = (ROAD[scoring] ?? []).filter((id) => !isOpen(id, scoring, won)).map((id) => needOf(id, scoring) - countStars(won));
  return left.length ? Math.min(...left) : null;
}

/** Los mismos puestos, con otro rival donde había uno que todavía no se abre. Lo elegido antes de la 1.31 o una partida guardada pueden traerlo. */
export function openCast(cast, scoring, won) {
  const seats = cast.map((id) => (id && isOpen(id, scoring, won) ? id : null));
  return seats.map((id, i) => {
    if (id || !cast[i]) return id;
    return (seats[i] = ROAD[scoring].find((x) => isOpen(x, scoring, won) && !seats.includes(x)));
  });
}
