// El nivel de quien juega: sale de las estrellas de todos los modos, así que nunca baja. Cada uno pide una estrella más que el anterior: al 2 se llega con 2, al 3 con 5, al 4 con 9…
// Desde el 8 todos piden lo mismo, para que siga subiendo a buen paso aunque se lleven muchas partidas.
export const TOP = 40;
const WIDEST = 8;
/** Cómo se llama a quien va en cada tramo, desde ese nivel. */
const TITLES = [[1, 'Aprendiz'], [4, 'Promesa'], [8, 'Estratega'], [13, 'As'], [20, 'Leyenda'], [30, 'Gran leyenda']];

/** Estrellas con que se llega a un nivel. */
export function starsAt(level) {
  const slow = Math.min(level, WIDEST);
  return (slow - 1) * (slow + 2) / 2 + (level - slow) * WIDEST;
}
/** { level, title, from, to, left, part }: de cuántas a cuántas estrellas va, cuántas faltan para el próximo y qué parte se lleva. En el último, to es null. */
export function levelOf(stars) {
  let level = 1;
  while (level < TOP && stars >= starsAt(level + 1)) level++;
  const from = starsAt(level), to = level < TOP ? starsAt(level + 1) : null;
  return { level, title: TITLES.findLast(([at]) => level >= at)[1], from, to, left: to === null ? 0 : to - stars, part: to === null ? 1 : (stars - from) / (to - from) };
}
