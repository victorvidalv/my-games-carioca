// Lo que ya se abrió con estrellas, rivales y mazos: se anota para que siga abierto aunque después se pidan más.
// { <modo>: [rivales], mazos: [mazos] }
import { DECKS, isOpen as deckOpen } from './decks.js';
import { isOpen, ROAD } from './unlocks.js';

// Lo que se pedía hasta la 1.34, cuando todavía no se anotaba.
const OLD_NEEDS = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 13, 15], OLD_DECKS = { caballeros: 8, nordicos: 20, samurai: 40, faraones: 70 };

/** Agrega a lo anotado lo que está abierto con estas estrellas. stars: las de cada modo. total: la suma de todo, con las de las medallas. */
export function keepOpen(kept, stars, total, needs, deckStars = {}) {
  return {
    ...Object.fromEntries(Object.entries(ROAD).map(([mode, road]) => [mode, road.filter((id) => isOpen(id, mode, stars[mode], kept, needs))])),
    mazos: DECKS.filter((d) => deckOpen({ ...d, stars: deckStars[d.id] ?? d.stars }, total, kept.mazos)).map((d) => d.id),
  };
}

/** Al abrir el juego. Si no hay nada anotado, parte de lo que las estrellas abrían con los números de antes. */
export function cleanKept(saved, stars, total) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return keepOpen({}, stars, total, OLD_NEEDS, OLD_DECKS);
  return keepOpen(Object.fromEntries(Object.entries(saved).filter(([, ids]) => Array.isArray(ids))), stars, total);
}
