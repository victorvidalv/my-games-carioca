// Los premios que la persona ya abrió: { mazos: [], medallas: [], canciones: [], personajes: [], ganadas: [], desde: { games, songs }, turno: { at, owed }, ajuste }. Lo ganado que no esté aquí queda por abrir (rewards.js).
// canciones y personajes: los que ya se le anunciaron; suenan y se puede jugar con ellos desde que se ganan. Un personaje es 'modo.id', porque en cada modo el mismo id es otra persona.
// ganadas: las medallas que se tienen, abiertas o no: se conservan aunque después se pida más (medals.js). desde: desde dónde se cuentan las canciones (songbook.js).
// turno: con cuántas partidas se celebró el último premio grande, que es uno por partida, y si quedó prometida una canción para la que sigue.
// ajuste: las estrellas que se le sumaron al cambiar lo que piden los mazos (steady.js).
// personajes no está hasta la 1.82, ni ganadas, desde y turno hasta la 1.85, ni ajuste hasta la 1.96: quien lee pone lo que había (openPeople, fillClaims).
import { readDeeds } from './deeds.js';
import { listGuests, NEEDS } from './guests.js';
import { oldMedals, readFacts } from './medals.js';
import { cleanStart, earned, FIRST, settle, startFrom } from './songbook.js';
import { needOf, ROAD } from './unlocks.js';

const KINDS = ['mazos', 'medallas', 'canciones'];
const whole = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const texts = (x) => (Array.isArray(x) ? [...new Set(x.filter((t) => typeof t === 'string'))] : []);

/** Los mazos de antes de que hubiera premios por abrir: a quien ya los tenía no se le vuelven a regalar. Los que se suman después sí llegan como premio. */
const OLD_DECKS = ['clasico', 'caballeros', 'nordicos', 'samurai', 'faraones'];

/** fresh: con qué se parte si no hay nada guardado. */
export function cleanClaims(saved, fresh = {}) {
  const from = saved || fresh;
  return {
    ...Object.fromEntries(KINDS.map((kind) => [kind, texts(from[kind])])), ...Object.fromEntries(['personajes', 'ganadas'].filter((kind) => Array.isArray(from[kind])).map((kind) => [kind, texts(from[kind])])),
    ...(from.desde && { desde: cleanStart(from.desde) }), ...(from.turno && { turno: { at: whole(from.turno.at), owed: from.turno.owed === true } }), ...(Number.isSafeInteger(from.ajuste) && { ajuste: whole(from.ajuste) }),
  };
}
/** Completa lo que una versión anterior no anotaba, con los números de entonces. raw: { stars, feats, deeds, plays }, como en readFacts, y ajuste, el que le toca si no lo tiene (bridge, steady.js). */
export const fillClaims = (claims, raw) => ({ ...claims, ganadas: claims.ganadas ?? oldMedals(readFacts(raw)), desde: settle(claims.desde, readDeeds(raw.deeds).games), turno: claims.turno ?? { at: 0, owed: false }, ajuste: claims.ajuste ?? raw.ajuste ?? 0 });
/** Lo de dos equipos juntos. games: las partidas entre los dos. */
export function joinClaims(a, b, games) {
  const [start, other] = [a.desde, b.desde], more = earned(games, start) >= earned(games, other) ? start : other, last = a.turno.at >= b.turno.at ? a.turno : b.turno;
  return { ...Object.fromEntries([...KINDS, 'personajes', 'ganadas'].map((kind) => [kind, texts([...a[kind], ...b[kind]])])), desde: more, turno: last, ajuste: Math.max(a.ajuste, b.ajuste) };
}
/** Desde dónde se cuentan las canciones: si ya se le anunciaron más de las que tocan, se sigue desde esas. */
export const startOf = ({ canciones, desde }, games) => startFrom(desde, games, canciones.length - FIRST);
/** Lo que da por abierto un avance de antes de los premios. kept: los mazos que ya tenía. */
export const oldClaims = (kept) => ({ mazos: texts(kept).filter((id) => OLD_DECKS.includes(id)) });
export const addClaims = (claims, kind, ids) => ({ ...claims, [kind]: texts([...claims[kind], ...ids]) });

/** Los personajes que se abrieron jugando, sin los de partida. kept: los que se abren con estrellas (kept.js). guests: los del Torneo y del Tour (guests.js), o nada si todavía no se contaban. */
export const openPeople = (kept, guests) => [
  ...Object.keys(ROAD).flatMap((mode) => texts(kept?.[mode]).filter((id) => needOf(id, mode)).map((id) => `${mode}.${id}`)),
  ...(guests ? Object.keys(NEEDS).flatMap((mode) => listGuests(guests, mode).filter((x) => x.open).map((x) => `${mode}.${x.id}`)) : []),
];
