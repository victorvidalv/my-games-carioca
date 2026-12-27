// Qué canciones están abiertas. Se parte con cinco y se abre una cada dos partidas terminadas, en cualquier modo, ganadas o perdidas; la primera, al terminar la primera.
// Se calcula de las partidas (deeds.js), así que no hay nada más que guardar. El orden está en ROAD (audio/songs.js).
import { ROAD } from '../audio/songs.js';

export const FIRST = 5, EVERY = 2;
const earned = (games) => Math.ceil(games / EVERY);
export const openSongs = (games) => ROAD.slice(0, FIRST + earned(games));
/** Cuántas partidas faltan para la próxima; null si ya están todas. */
export const nextSong = (games) => (openSongs(games).length < ROAD.length ? earned(games) * EVERY + 1 - games : null);
