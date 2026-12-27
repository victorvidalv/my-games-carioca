// Cuántas partidas se han terminado, en todos los modos, cuánto rato se ha jugado y cuándo fue la última vez: { since, timed, by: { equipo: { n, at, time } } }.
// Cada equipo cuenta sólo las suyas, con su propio nombre. Así al juntar dos no se suma dos veces la misma, ni se pierde la que se jugó sin conexión.
// n: partidas terminadas ahí. at: la última vez que se jugó ahí, aunque la partida quedara a medias.
// time: ms con una partida abierta y en pantalla ahí (stopwatch.js).
// since y timed: desde cuándo se cuentan las partidas y el tiempo, si ya se había jugado antes. Hasta la 1.63 no se contaba nada, y hasta la 1.77, el tiempo no; lo de antes no se puede saber.
const EVERY = 60 * 1000; // la fecha no se anota en cada jugada
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isDate = (x) => Number.isSafeInteger(x) && x > 0;
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const isEntry = (x) => isMap(x) && isCount(x.n) && isDate(x.at);
const entry = ({ n, at, time }) => ({ n, at, ...(isCount(time) && { time }) });
const make = ({ since, timed }, by) => ({ ...(isDate(since) && { since }), ...(isDate(timed) && { timed }), by });

export const cleanPlays = (saved) => make(saved ?? {}, Object.fromEntries(Object.entries(isMap(saved?.by) ? saved.by : {}).filter(([id, x]) => /^\w{1,20}$/.test(id) && isEntry(x)).map(([id, x]) => [id, entry(x)])));

/** Al abrir el juego. played: si ya hay algo jugado. null mientras no haya nada que anotar. */
export function openPlays(saved, played, now) {
  if (!saved) return played ? make({ since: now, timed: now }, {}) : null;
  const plays = cleanPlays(saved), untimed = !plays.timed && (plays.since || Object.values(plays.by).some((x) => x.time === undefined)); // viene de una versión que no contaba el tiempo
  return untimed ? make({ ...plays, timed: now }, plays.by) : plays;
}

const mark = (plays, id, now, { games = 0, time = 0 }) => {
  const all = cleanPlays(plays), x = all.by[id];
  return make(all, { ...all.by, [id]: { n: (x?.n ?? 0) + games, at: now ?? x.at, time: (x?.time ?? 0) + time } });
};
/** Terminó una partida en este equipo. */
export const addPlay = (plays, id, now) => mark(plays, id, now, { games: 1 });
/** Se está jugando en este equipo. Devuelve lo mismo si ya se anotó recién. */
export const touchPlay = (plays, id, now) => (Math.abs(now - (plays?.by?.[id]?.at ?? 0)) < EVERY ? plays : mark(plays, id, now, {}));
/** Se jugó ese rato en este equipo. No cambia la fecha: esa la ponen las jugadas. */
export const addTime = (plays, id, time, now) => mark(plays, id, plays?.by?.[id] ? null : now, { time });

/** De cada equipo queda lo más nuevo, que ya trae lo anterior. */
export function joinPlays(a, b) {
  const [x, y] = [cleanPlays(a), cleanPlays(b)], newer = (p, q) => (!p || !q ? p ?? q : entry({ n: Math.max(p.n, q.n), at: Math.max(p.at, q.at), time: p.time === undefined ? q.time : Math.max(p.time, q.time ?? 0) }));
  const first = (p, q) => (p && q ? Math.min(p, q) : p ?? q);
  return make({ since: first(x.since, y.since), timed: first(x.timed, y.timed) }, Object.fromEntries([...new Set([...Object.keys(x.by), ...Object.keys(y.by)])].map((id) => [id, newer(x.by[id], y.by[id])])));
}

/** Entre todos sus equipos: { games, since, time, timed, played }. Las fechas son null si no se saben. */
export function readPlays(saved) {
  const { since = null, timed = null, by } = cleanPlays(saved), all = Object.values(by), sum = (what) => all.reduce((n, x) => n + (x[what] ?? 0), 0);
  return { games: sum('n'), since, time: sum('time'), timed, played: all.length ? Math.max(...all.map((x) => x.at)) : null };
}
