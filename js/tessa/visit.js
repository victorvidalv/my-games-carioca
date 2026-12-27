// Cuándo está Tessa en la ciudad: los sábados, desde que se termina la primera ciudad del Tour (Victor). No conoce la pantalla, el guardado ni el reloj: se los entregan. Lo usa sólo js/tessa/index.js.
//   Lo guardado son días del calendario, contados de corrido en la hora del equipo:
//     since    el primer día en que el juego supo que ya viene · told: el último en que se dio un aviso · sat: el sábado en que se la eligió de pareja · played: el último en que se jugó con ella
const DAY = 864e5, SATURDAY = 6, SUNDAY = 0, LATE = 6; // hasta esa hora del domingo, para quien no se ha acostado sigue siendo sábado en la noche
const PARTS = ['since', 'told', 'sat', 'played'];
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isDay = (x) => Number.isSafeInteger(x) && x > 0;

export const dayOf = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY; };
export const isSaturday = (ms) => new Date(ms).getDay() === SATURDAY;
/** Cuántos días faltan para que pase: 0 si es hoy. */
export const daysUntil = (ms) => (SATURDAY - new Date(ms).getDay() + 7) % 7;

/** Lo guardado, o lo que se entienda de él. */
export const cleanVisit = (saved) => Object.fromEntries(PARTS.filter((k) => isMap(saved) && isDay(saved[k])).map((k) => [k, saved[k]]));

/** Junta lo de dos equipos: el aviso se da una vez y lo jugado en uno vale en el otro. */
export function joinVisits(a, b) {
  const [x, y] = [cleanVisit(a), cleanVisit(b)];
  return Object.fromEntries(PARTS.filter((k) => x[k] || y[k]).map((k) => [k, k === 'since' ? Math.min(x[k] ?? Infinity, y[k] ?? Infinity) : Math.max(x[k] ?? 0, y[k] ?? 0)]));
}

/** El aviso que toca al abrir el juego: 'today' (está aquí), 'thanks' (ayer jugaron), 'missed' (ayer vino y no jugaron) o null. Uno por día. */
export function noticeFor(visit, ms) {
  const today = dayOf(ms), date = new Date(ms);
  if (visit.told === today) return null;
  if (date.getDay() === SATURDAY) return 'today';
  if (date.getDay() !== SUNDAY || date.getHours() < LATE) return null;
  if (visit.played === today - 1) return 'thanks';
  return visit.since < today ? 'missed' : null; // si recién hoy se la conoce, ayer todavía no podía venir
}
