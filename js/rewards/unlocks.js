// Rivales por descubrir: en Individual, Parejas y Online se parte con seis y los demás se abren con las estrellas de ese mismo modo.
// Se calcula de las estrellas guardadas. Lo que ya se abrió queda anotado (kept.js) y no se cierra aunque después se pidan más.
// El torneo y el tour quedan fuera: ahí los rivales no se eligen y se necesitan casi todos desde el primer día.
import { INDIVIDUAL, ONLINE, PAIRS } from '../engine/names.js';
import { SCORING } from '../engine/scoring.js';
import { countStars } from './stars.js';

/** Los que están desde el comienzo: cada uno con otra forma de jugar (js/ai/styles.js). */
export const FREE = 6;
/** Estrellas que pide cada uno de los demás, en orden. Siempre se alcanzan con los que ya están abiertos ganando en tres de los cuatro niveles; hasta el octavo, en dos. */
export const NEEDS = [2, 4, 7, 10, 14, 18, 22, 26, 30, 35, 40, 45];
/** Los modos que piden otra cosa. En Online hay que juntarse a jugar y cada victoria da una estrella, o dos: se pide la mitad. */
const OWN_NEEDS = { [ONLINE]: [1, 2, 3, 5, 7, 9, 11, 13, 15, 17, 20, 22] };
export const needsIn = (mode) => OWN_NEEDS[mode] ?? NEEDS;
/** En qué orden se conocen: primero los seis de partida. En cada modo son otras personas, y también otro orden. */
export const ROAD = {
  [INDIVIDUAL]: ['scarlett', 'charlie', 'winston', 'ruby', 'vincent', 'vivian', 'arthur', 'grace', 'oliver', 'daisy', 'audrey', 'rusty', 'johnny', 'marcus', 'ginger', 'morgan', 'naomi', 'damian'],
  [PAIRS]: ['scarlett', 'charlie', 'winston', 'vivian', 'grace', 'arthur', 'oliver', 'daisy', 'rusty', 'marcus', 'vincent', 'ginger', 'damian', 'johnny', 'audrey', 'ruby', 'morgan', 'naomi'],
  [ONLINE]: ['howard', 'roxanne', 'kenneth', 'lorraine', 'warren', 'meredith', 'trevor', 'harriet', 'gloria', 'douglas', 'tabitha', 'chester', 'wendy', 'philip', 'imogen', 'spencer', 'amelia', 'graham'],
};

/** Cómo se llama el modo; Online va aparte de los del juego (APART, en skins.js). */
export const modeName = (mode) => SCORING[mode]?.name ?? 'Online';

/** Estrellas del modo que pide un rival; 0 si está desde el comienzo. */
export const needOf = (id, scoring, needs = needsIn(scoring)) => needs[(ROAD[scoring]?.indexOf(id) ?? -1) - FREE] ?? 0;

/** won: estrellas por rival en ese modo. kept: lo que ya se abrió, por modo. A quien ya se le ganó alguna vez tampoco se le cierra la puerta. */
export function isOpen(id, scoring, won, kept = {}, needs = needsIn(scoring)) {
  const need = needOf(id, scoring, needs);
  return !need || countStars(won) >= need || won[id].length > 0 || !!kept[scoring]?.includes(id);
}

/** Rivales que se abren al pasar de unas estrellas a otras. */
export const openedBy = (scoring, before, after, kept) => (ROAD[scoring] ?? []).filter((id) => !isOpen(id, scoring, before, kept) && isOpen(id, scoring, after, kept));

/** Cuántas estrellas faltan para el próximo; null si ya están todos. */
export function nextIn(scoring, won, kept) {
  const left = (ROAD[scoring] ?? []).filter((id) => !isOpen(id, scoring, won, kept)).map((id) => needOf(id, scoring) - countStars(won));
  return left.length ? Math.min(...left) : null;
}

/** Los mismos puestos, con otro rival donde había uno que todavía no se abre. Lo elegido antes de la 1.33 o una partida guardada pueden traerlo. */
export function openCast(cast, scoring, won, kept) {
  const seats = cast.map((id) => (id && isOpen(id, scoring, won, kept) ? id : null));
  return seats.map((id, i) => {
    if (id || !cast[i]) return id;
    return (seats[i] = ROAD[scoring].find((x) => isOpen(x, scoring, won, kept) && !seats.includes(x)));
  });
}
/** Los puestos vacíos, con los primeros que haya abiertos. Siempre alcanzan: con seis se parte. */
export function fillCast(cast, scoring, won, kept) {
  const seats = [...cast];
  seats.forEach((id, i) => { if (!id) seats[i] = ROAD[scoring].find((x) => isOpen(x, scoring, won, kept) && !seats.includes(x)); });
  return seats;
}
