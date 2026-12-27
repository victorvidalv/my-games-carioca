// Lo que se lleva jugado de Solitario, tal como se guarda: { by: { equipo: cuenta }, best: { 'modo.nivel': { time, moves } }, at: { nivel: reparto en que va }, choice, dare: el último reto, days: qué solitarios del día se resolvieron (daily.js) }.
//   cuenta: { n: partidas terminadas o dejadas, won: { 'modo.nivel': ganadas }, clean: sin pistas ni deshacer, dares: retos cumplidos, run: seguidas sin dejar ninguna, best: la mejor de ésas, fast: ms de la más corta }
// Cada equipo cuenta sólo las suyas, como en js/rewards/plays.js: así al juntar dos no se suma dos veces la misma.
import { addDay, cleanDays, joinDays } from './daily.js';
import { DEALS } from './deals.js';
import { cleanChoice, LEVELS, MODES } from './levels.js';

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const whole = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);
export const keyOf = ({ mode, level }) => `${mode}.${level}`;
const KEYS = Object.keys(MODES).flatMap((mode) => Object.keys(LEVELS).map((level) => keyOf({ mode, level })));
const pick = (saved, keys, clean) => Object.fromEntries(keys.map((k) => [k, clean(isMap(saved) && Object.hasOwn(saved, k) ? saved[k] : undefined)]).filter(([, x]) => x));
const cleanBest = (x) => { const time = whole(x?.time), moves = whole(x?.moves); return time && moves ? { time, moves } : null; };
const cleanCount = (x) => ({ n: whole(x.n), won: pick(x.won, KEYS, whole), clean: whole(x.clean), dares: whole(x.dares), run: whole(x.run), best: Math.max(whole(x.best), whole(x.run)), fast: whole(x.fast) });

export const cleanSolo = (saved) => ({
  by: Object.fromEntries(Object.entries(isMap(saved?.by) ? saved.by : {}).filter(([id, x]) => /^\w{1,20}$/.test(id) && isMap(x)).map(([id, x]) => [id, cleanCount(x)])),
  best: pick(saved?.best, KEYS, cleanBest),
  at: pick(saved?.at, Object.keys(LEVELS), whole),
  choice: cleanChoice(saved?.choice),
  dare: typeof saved?.dare === 'string' ? saved.dare.slice(0, 20) : '',
  days: cleanDays(saved?.days),
});

const mine = (solo, id) => solo.by[id] ?? cleanCount({});
/** Se dejó una partida a medias: se corta la seguidilla. */
export function addLeft(saved, id) {
  const solo = cleanSolo(saved), x = mine(solo, id);
  return { ...solo, by: { ...solo.by, [id]: { ...x, n: x.n + 1, run: 0 } } };
}
/** Se ganó. game: { mode, level, time, made, clean, dareState, day: si era el de un día, cuál }. */
export function addWon(saved, id, game) {
  const solo = cleanSolo(saved), x = mine(solo, id), key = keyOf(game), old = solo.best[key], run = x.run + 1, time = Math.max(1, Math.round(game.time));
  return {
    ...solo,
    by: { ...solo.by, [id]: { n: x.n + 1, won: { ...x.won, [key]: (x.won[key] ?? 0) + 1 }, clean: x.clean + (game.clean ? 1 : 0), dares: x.dares + (game.dareState ? 1 : 0), run, best: Math.max(x.best, run), fast: x.fast ? Math.min(x.fast, time) : time } },
    best: { ...solo.best, [key]: { time: Math.min(old?.time ?? Infinity, time), moves: Math.min(old?.moves ?? Infinity, game.made) } },
    days: game.day ? addDay(solo.days, game.day) : solo.days,
  };
}
/** Qué récord se batió: { time, moves }. La primera vez no hay nada que batir. */
export function beaten(saved, game) {
  const old = cleanSolo(saved).best[keyOf(game)];
  return { time: !!old && Math.round(game.time) < old.time, moves: !!old && game.made < old.moves };
}

const each = (a, b, fn) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, fn(a[k], b[k])]));
const least = (x, y) => (x && y ? Math.min(x, y) : x || y);
/** Junta lo de dos equipos: nada baja. */
export function joinSolo(a, b) {
  const [x, y] = [cleanSolo(a), cleanSolo(b)], most = (p = 0, q = 0) => Math.max(p, q);
  const count = (p, q) => (!p || !q ? p ?? q : { n: most(p.n, q.n), won: each(p.won, q.won, most), clean: most(p.clean, q.clean), dares: most(p.dares, q.dares), run: (q.n > p.n ? q : p).run, best: most(p.best, q.best), fast: least(p.fast, q.fast) });
  return { by: each(x.by, y.by, count), best: each(x.best, y.best, (p, q) => (!p || !q ? p ?? q : { time: least(p.time, q.time), moves: least(p.moves, q.moves) })), at: each(x.at, y.at, most), choice: x.choice, dare: x.dare, days: joinDays(x.days, y.days) };
}

/** Entre todos sus equipos: { games, won, wins: { 'modo.nivel': n }, clean, dares, run, streak, fast, best }. */
export function readSolo(saved) {
  const { by, best } = cleanSolo(saved), all = Object.values(by), sum = (what) => all.reduce((n, x) => n + x[what], 0);
  const wins = all.reduce((out, x) => each(out, x.won, (p = 0, q = 0) => p + q), {}), fasts = all.map((x) => x.fast).filter(Boolean);
  return { games: sum('n'), won: Object.values(wins).reduce((a, b) => a + b, 0), wins, clean: sum('clean'), dares: sum('dares'), run: Math.max(0, ...all.map((x) => x.run)), streak: Math.max(0, ...all.map((x) => x.best)), fast: fasts.length ? Math.min(...fasts) : 0, best };
}

const lists = {};
const listOf = (level) => (lists[level] ??= DEALS[level].split(' '));
/** El reparto que sigue en ese nivel, y en cuál queda. Se recorren todos antes de repetir. first: por dónde parte quien nunca ha jugado ese nivel, para que no todos vean los mismos. */
export function nextDeal(saved, level, first) {
  const solo = cleanSolo(saved), list = listOf(level), at = solo.at[level] || 1 + first % list.length, [seed, par, laps, empty, aces] = list[at % list.length].split('.').map((x) => parseInt(x, 36));
  return { seed, facts: { par, laps, empty, aces }, turn: at, solo: { ...solo, at: { ...solo.at, [level]: at + 1 } } };
}
