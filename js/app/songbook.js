// Qué canciones están abiertas. Se parte con cinco y se abren terminando partidas, en cualquier modo, ganadas o perdidas: primero muy seguido y después cada vez más espaciadas.
// El orden está en ROAD (audio/songs.js). Lo que ya se abrió no se cierra: queda anotado desde dónde viene cada persona (start) y se sigue desde ahí.
import { ROAD } from '../audio/songs.js';

export const FIRST = 5;
/** Los tramos: [cuántas canciones, cada cuántas partidas]. La primera llega al terminar la primera partida. */
const PACE = [[1, 1], [10, 2], [10, 5], [14, 10], [Infinity, 15]];
/** Con cuántas partidas se abre cada una, si se parte de cero: 1, 3, 5… */
const AT = [];
for (const [many, every] of PACE) for (let i = 0; i < many && AT.length < ROAD.length - FIRST; i++) AT.push((AT.at(-1) ?? 0) + every);

// ── Desde dónde se cuenta: { games, songs } ─────────────────────────────
// Con cuántas partidas llevaba ya cuántas canciones ganadas. Quien empieza parte de cero.
const whole = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
export const cleanStart = (x) => ({ games: whole(x?.games), songs: Math.min(whole(x?.songs), AT.length) });
/** Lo que se abría hasta la 1.85: una cada dos partidas. */
export const oldStart = (games) => cleanStart({ games, songs: Math.ceil(games / 2) });

const ZERO = cleanStart(null);
const placeOf = ({ songs }) => (songs ? AT[songs - 1] : 0); // en qué partida del camino va quien ya tiene esas canciones
export const earned = (games, start = ZERO) => Math.max(start.songs, AT.filter((n) => n - placeOf(start) <= games - start.games).length);
export const openSongs = (games, start) => ROAD.slice(0, FIRST + earned(games, start));
/** Lo que falta para la próxima: { left: partidas, part: qué parte del tramo se lleva }; null si ya están todas. */
export function nextSong(games, start = ZERO) {
  const n = earned(games, start);
  if (n >= AT.length) return null;
  const left = AT[n] - placeOf(start) + start.games - games;
  return { left, part: 1 - left / (AT[n] - (AT[n - 1] ?? 0)) };
}
