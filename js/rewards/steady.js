// Las estrellas por seguir jugando: una cada cinco partidas terminadas, en cualquier modo, ganadas o perdidas. Las demás se acaban; éstas no.
// Suman para el nivel y los mazos, como las de las medallas. Los personajes de cada modo se abren sólo con las que se ganan ahí.
import { DECKS } from './decks.js';

export const EVERY = 5;
/** played: partidas terminadas, como en readFacts (medals.js). */
export const steadyStars = (played) => Math.floor(played / EVERY);
/** Cuántas partidas faltan para la próxima. */
export const nextSteady = (played) => EVERY - (played % EVERY);

/**
 * Hasta la 1.96 los mazos pedían menos, porque estas estrellas no existían. A quien ya jugaba y no le alcanzan para compensarlo se le suman las que le faltan,
 * una sola vez, para que su próximo mazo no quede más lejos que ayer. kept: los mazos que tenía.
 */
export function bridge(kept, played) {
  const next = played > 0 && Array.isArray(kept) ? DECKS.find((d) => d.stars && !kept.includes(d.id)) : null;
  return next ? Math.max(0, next.stars - next.was - steadyStars(played)) : 0;
}
