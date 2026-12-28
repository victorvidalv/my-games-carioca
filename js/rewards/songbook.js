// Qué canciones están abiertas. Se parte con cinco y se abren terminando partidas, en cualquier modo, ganadas o perdidas: primero muy seguido y después cada vez más espaciadas.
// El orden está en ROAD (audio/songs.js). Lo que ya se abrió no se cierra: queda anotado desde dónde viene cada persona (start) y se sigue desde ahí.
import { ROAD } from '../audio/songs.js';

export const FIRST = 5;
/** Con cuántas partidas se abre cada una, si se parte de cero. pace: los tramos, [cuántas canciones, cada cuántas partidas]. */
function pacing(pace) {
  const at = [];
  for (const [many, every] of pace) for (let i = 0; i < many && at.length < ROAD.length - FIRST; i++) at.push((at.at(-1) ?? 0) + every);
  return at;
}
/** 1, 4, 7, 10, 16… La primera llega al terminar la primera partida. Desde la novena van siempre cada once, para que no se espacien hasta el final. */
const AT = pacing([[1, 1], [3, 3], [5, 6], [Infinity, 11]]);
/** Las de la 1.86 a la 1.96. */
const OLD_AT = pacing([[1, 1], [10, 2], [10, 5], [14, 10], [Infinity, 15]]);

// ── Desde dónde se cuenta: { games, songs, pace } ───────────────────────
// Con cuántas partidas llevaba ya cuántas canciones ganadas. Quien empieza parte de cero. pace: con qué tramos se cuenta; el de antes no lo traía.
const whole = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const PACE = 2;
export const cleanStart = (x) => ({ games: whole(x?.games), songs: Math.min(whole(x?.songs), AT.length), ...(x?.pace === PACE && { pace: PACE }) });
const startAt = (games, songs) => ({ ...cleanStart({ games, songs }), pace: PACE });

const ZERO = startAt(0, 0);
const placeOf = ({ songs }, at = AT) => (songs ? at[songs - 1] : 0); // en qué partida del camino va quien ya tiene esas canciones
export const earned = (games, start = ZERO, at = AT) => Math.max(start.songs, at.filter((n) => n - placeOf(start, at) <= games - start.games).length);
/**
 * El punto de partida de quien ya jugaba, con las canciones que tenía, y sin que la próxima quede más lejos de lo que se le había dicho.
 * start: el que traía. Hasta la 1.85 no había, y se abría una cada dos partidas.
 */
export function settle(start, games) {
  if (start?.pace === PACE) return start;
  start ??= cleanStart({ games, songs: Math.ceil(games / 2) });
  const songs = earned(games, start, OLD_AT);
  if (songs >= AT.length) return startAt(games, songs);
  const gap = AT[songs] - placeOf({ songs }), left = OLD_AT[songs] - placeOf(start, OLD_AT) + start.games - games;
  return startAt(Math.max(0, games - gap + Math.min(gap, left)), songs);
}
/** Quien ya tiene más de las que le tocan sigue desde ahí. */
export const startFrom = (start, games, songs) => (songs > earned(games, start) ? startAt(games, songs) : start);
export const openSongs = (games, start) => ROAD.slice(0, FIRST + earned(games, start));
/** Lo que falta para la próxima: { left: partidas, part: qué parte del tramo se lleva }; null si ya están todas. */
export function nextSong(games, start = ZERO) {
  const n = earned(games, start);
  if (n >= AT.length) return null;
  const left = AT[n] - placeOf(start) + start.games - games;
  return { left, part: 1 - left / (AT[n] - (AT[n - 1] ?? 0)) };
}
