// Lo que cuenta para las canciones y las medallas, desde la versión que las trajo: { by: { equipo: { n, wins: { modo: ganadas }, run, best } } }.
// n: partidas terminadas ahí, ganadas o perdidas; un duelo del Torneo y una fecha del Tour son una cada uno. run: ganadas seguidas hasta ahora; best: la mejor racha.
// Cada equipo cuenta sólo las suyas, como en plays.js: así al juntar dos no se suma dos veces la misma.
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const whole = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
const cleanWins = (saved) => Object.fromEntries(Object.entries(isMap(saved) ? saved : {}).filter(([mode, n]) => /^[a-z]{1,20}$/.test(mode) && whole(n)));

export const cleanDeeds = (saved) => ({
  by: Object.fromEntries(Object.entries(isMap(saved?.by) ? saved.by : {}).filter(([id, x]) => /^\w{1,20}$/.test(id) && isMap(x) && whole(x.n))
    .map(([id, x]) => [id, { n: x.n, wins: cleanWins(x.wins), run: whole(x.run), best: Math.max(whole(x.best), whole(x.run)) }])),
});

/** Terminó una partida del modo en este equipo. won: null si ahí no se gana ni se pierde contra nadie, y entonces la racha sigue como estaba. */
export function addDeed(deeds, id, mode, won) {
  const { by } = cleanDeeds(deeds), { n, wins, run, best } = by[id] ?? { n: 0, wins: {}, run: 0, best: 0 }, now = won === null ? run : won ? run + 1 : 0;
  return { by: { ...by, [id]: { n: n + 1, wins: won ? { ...wins, [mode]: (wins[mode] ?? 0) + 1 } : wins, run: now, best: Math.max(best, now) } } };
}

/** De cada equipo queda lo más nuevo, que ya trae lo anterior. */
export function joinDeeds(a, b) {
  const [x, y] = [cleanDeeds(a).by, cleanDeeds(b).by];
  return { by: Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((id) => [id, (x[id]?.n ?? 0) >= (y[id]?.n ?? 0) ? x[id] : y[id]])) };
}

/** Entre todos sus equipos: { games, wins: { modo: ganadas }, won, best }. */
export function readDeeds(saved) {
  const all = Object.values(cleanDeeds(saved).by), wins = {};
  for (const x of all) for (const [mode, n] of Object.entries(x.wins)) wins[mode] = (wins[mode] ?? 0) + n;
  return { games: all.reduce((sum, x) => sum + x.n, 0), wins, won: Object.values(wins).reduce((a, b) => a + b, 0), best: Math.max(0, ...all.map((x) => x.best)) };
}
