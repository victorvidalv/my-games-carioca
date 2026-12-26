// Cuántas partidas se han terminado, en todos los modos, y cuándo se jugó por última vez: { since, by: { equipo: { n, at } } }.
// Cada equipo cuenta sólo las suyas, con su propio nombre. Así al juntar dos no se suma dos veces la misma, ni se pierde la que se jugó sin conexión.
// n: partidas terminadas ahí. at: la última vez que se jugó ahí, aunque la partida quedara a medias.
// since: desde cuándo se cuenta, si ya se había jugado antes. Hasta la 1.63 no se contaban, y cuántas fueron no se puede saber.
const EVERY = 60 * 1000; // la fecha no se anota en cada jugada
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isDate = (x) => Number.isSafeInteger(x) && x > 0;
const isEntry = (x) => isMap(x) && Number.isSafeInteger(x.n) && x.n >= 0 && isDate(x.at);
const make = (since, by) => ({ ...(isDate(since) && { since }), by });

export const cleanPlays = (saved) => make(saved?.since, Object.fromEntries(Object.entries(isMap(saved?.by) ? saved.by : {}).filter(([id, x]) => /^\w{1,20}$/.test(id) && isEntry(x)).map(([id, { n, at }]) => [id, { n, at }])));

/** Al abrir el juego. played: si ya hay algo jugado. null mientras no haya nada que anotar. */
export const openPlays = (saved, played, now) => (saved ? cleanPlays(saved) : played ? make(now, {}) : null);

const mark = (plays, id, more, now) => {
  const { since, by } = cleanPlays(plays), { n = 0 } = by[id] ?? {};
  return make(since, { ...by, [id]: { n: n + more, at: now } });
};
/** Terminó una partida en este equipo. */
export const addPlay = (plays, id, now) => mark(plays, id, 1, now);
/** Se está jugando en este equipo. Devuelve lo mismo si ya se anotó recién. */
export const touchPlay = (plays, id, now) => (Math.abs(now - (plays?.by?.[id]?.at ?? 0)) < EVERY ? plays : mark(plays, id, 0, now));

/** De cada equipo queda lo más nuevo, que ya trae lo anterior. */
export function joinPlays(a, b) {
  const [x, y] = [cleanPlays(a), cleanPlays(b)], newer = (p, q) => (!p || !q ? p ?? q : { n: Math.max(p.n, q.n), at: Math.max(p.at, q.at) });
  const since = x.since && y.since ? Math.min(x.since, y.since) : x.since ?? y.since;
  return make(since, Object.fromEntries([...new Set([...Object.keys(x.by), ...Object.keys(y.by)])].map((id) => [id, newer(x.by[id], y.by[id])])));
}

/** Entre todos sus equipos: { games, since, played }. since y played son null si no se sabe. */
export function readPlays(saved) {
  const { since = null, by } = cleanPlays(saved), all = Object.values(by);
  return { games: all.reduce((sum, x) => sum + x.n, 0), since, played: all.length ? Math.max(...all.map((x) => x.at)) : null };
}
