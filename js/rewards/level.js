// El nivel de quien juega: sale de las estrellas de todos los modos, así que nunca baja. Cada uno pide una estrella más que el anterior: al 2 se llega con 2, al 3 con 5, al 4 con 9…
export const TOP = 20;
/** Cómo se llama a quien va en cada tramo, desde ese nivel. */
const TITLES = [[1, 'Aprendiz'], [4, 'Promesa'], [8, 'Estratega'], [12, 'As'], [16, 'Leyenda']];

/** Estrellas con que se llega a un nivel. */
export const starsAt = (level) => (level - 1) * (level + 2) / 2;
/** { level, title, from, to, left, part }: de cuántas a cuántas estrellas va, cuántas faltan para el próximo y qué parte se lleva. En el último, to es null. */
export function levelOf(stars) {
  let level = 1;
  while (level < TOP && stars >= starsAt(level + 1)) level++;
  const from = starsAt(level), to = level < TOP ? starsAt(level + 1) : null;
  return { level, title: TITLES.findLast(([at]) => level >= at)[1], from, to, left: to === null ? 0 : to - stars, part: to === null ? 1 : (stars - from) / (to - from) };
}
