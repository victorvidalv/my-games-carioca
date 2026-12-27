// Los premios que la persona ya abrió: { mazos: [], medallas: [], canciones: [], personajes: [] }. Lo ganado que no esté aquí queda por abrir (rewards.js).
// canciones y personajes: los que ya se le anunciaron; suenan y se puede jugar con ellos desde que se ganan. Un personaje es 'modo.id', porque en cada modo el mismo id es otra persona.
// personajes no está hasta la 1.82: quien lee pone los que ya había (openPeople).
import { listGuests, NEEDS } from './guests.js';
import { needOf, ROAD } from './unlocks.js';

const KINDS = ['mazos', 'medallas', 'canciones'];
const texts = (x) => (Array.isArray(x) ? [...new Set(x.filter((t) => typeof t === 'string'))] : []);

/** Los mazos de antes de que hubiera premios por abrir: a quien ya los tenía no se le vuelven a regalar. Los que se suman después sí llegan como premio. */
const OLD_DECKS = ['clasico', 'caballeros', 'nordicos', 'samurai', 'faraones'];

/** fresh: con qué se parte si no hay nada guardado. */
export function cleanClaims(saved, fresh = {}) {
  const from = saved || fresh;
  return { ...Object.fromEntries(KINDS.map((kind) => [kind, texts(from[kind])])), ...(Array.isArray(from.personajes) && { personajes: texts(from.personajes) }) };
}
/** Lo que da por abierto un avance de antes de los premios. kept: los mazos que ya tenía. */
export const oldClaims = (kept) => ({ mazos: texts(kept).filter((id) => OLD_DECKS.includes(id)) });
export const addClaims = (claims, kind, ids) => ({ ...claims, [kind]: texts([...claims[kind], ...ids]) });

/** Los personajes que se abrieron jugando, sin los de partida. kept: los que se abren con estrellas (kept.js). guests: los del Torneo y del Tour (guests.js), o nada si todavía no se contaban. */
export const openPeople = (kept, guests) => [
  ...Object.keys(ROAD).flatMap((mode) => texts(kept?.[mode]).filter((id) => needOf(id, mode)).map((id) => `${mode}.${id}`)),
  ...(guests ? Object.keys(NEEDS).flatMap((mode) => listGuests(guests, mode).filter((x) => x.open).map((x) => `${mode}.${x.id}`)) : []),
];
