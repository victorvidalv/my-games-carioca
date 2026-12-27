// El solitario del día: uno por fecha, el mismo para todos sin que haga falta internet, y los días seguidos en que se resuelve.
// Un día es un número: los que van desde 1970, con la fecha que marca el equipo. Así un cambio de hora no suma ni quita días.
// Los resueltos se guardan en tramos, [[primer día, cuántos seguidos], …]: nunca se borran, así que la mejor racha tampoco baja.
import { DAILY } from './deals-day.js';

const DAY_MS = 864e5;
export const dayOf = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS; };
export const isDay = (n) => Number.isSafeInteger(n) && n > 15000 && n < 80000;
const HOW = { full: { weekday: 'long', day: 'numeric', month: 'long' }, week: { weekday: 'long', day: 'numeric' }, short: { day: 'numeric', month: 'short' } };
/** how: full, «domingo 27 de diciembre»; week, «domingo 27»; short, «27 dic». */
export const dateOf = (day, how = 'full') => new Intl.DateTimeFormat('es', { timeZone: 'UTC', ...HOW[how] }).format(day * DAY_MS).replace(',', '');

const LISTS = Object.entries(DAILY).map(([level, text]) => [level, text.split(' ')]);
/** El reparto de ese día: { level, seed, facts }. Se turnan un día Fácil y uno Normal. */
export function dealOf(day) {
  const [level, list] = LISTS[day % LISTS.length], [seed, par, laps, empty, aces] = list[Math.floor(day / LISTS.length) % list.length].split('.').map((x) => parseInt(x, 36));
  return { level, seed, facts: { par, laps, empty, aces } };
}

// ── Los días resueltos ───────────────────────────────────────────────────

const isSpan = (x) => Array.isArray(x) && isDay(x[0]) && Number.isSafeInteger(x[1]) && x[1] > 0 && isDay(x[0] + x[1] - 1);
/** En orden, y con los tramos que se tocan hechos uno. */
export function cleanDays(saved) {
  const out = [];
  for (const [from, n] of (Array.isArray(saved) ? saved.filter(isSpan) : []).toSorted((a, b) => a[0] - b[0])) {
    const last = out.at(-1);
    if (last && from <= last[0] + last[1]) last[1] = Math.max(last[1], from + n - last[0]); else out.push([from, n]);
  }
  return out;
}
export const joinDays = (a, b) => cleanDays([...cleanDays(a), ...cleanDays(b)]);
export const addDay = (days, day) => joinDays(days, [[day, 1]]);
export const hasDay = (days, day) => days.some(([from, n]) => day >= from && day < from + n);
/** Cuántos seguidos se llevan a esa fecha. El de hoy puede faltar todavía: hasta mañana la racha sigue. */
export function runAt(days, today) {
  const last = hasDay(days, today) ? today : today - 1, span = days.find(([from, n]) => last >= from && last < from + n);
  return span ? last - span[0] + 1 : 0;
}
export const countDays = (days) => days.reduce((sum, [, n]) => sum + n, 0);
export const bestRun = (days) => Math.max(0, ...days.map(([, n]) => n));
