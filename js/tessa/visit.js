// Cuándo está Tessa en la ciudad: los sábados de 8:00 a 23:00, hora de Chile, desde que se termina la primera ciudad del Tour (Victor). No conoce la pantalla, el guardado ni el reloj: se los entregan. Lo usan js/tessa/index.js y la ficha de lo guardado.
//   Lo guardado son días del calendario, contados de corrido en la hora de Chile:
//     since    el primer día en que el juego supo que ya viene · told: el último en que se dio un aviso · sat: el sábado en que se la eligió de pareja · played: el último en que se jugó con ella · bye: el sábado en que ya se despidió
const DAY = 864e5, SATURDAY = 6, SUNDAY = 0;
export const FROM = 8, TO = 23;
export const LATE = 6; // hasta esa hora del domingo, para quien no se ha acostado sigue siendo sábado en la noche
const PARTS = ['since', 'told', 'sat', 'played', 'bye'];
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isDay = (x) => Number.isSafeInteger(x) && x > 0;

// La hora de Chile, con su cambio de horario, aunque el equipo esté en otra parte. Si el navegador no la conoce, la del equipo.
const CHILE = (() => {
  try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }); } catch { return null; }
})();
/** Qué hora es allá: { day: el día, contado de corrido; week: el de la semana, 0 el domingo; hour }. */
export function clockAt(ms) {
  const d = new Date(ms), x = CHILE && Object.fromEntries(CHILE.formatToParts(d).map((p) => [p.type, Number(p.value)]));
  const day = (x ? Date.UTC(x.year, x.month - 1, x.day) : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DAY;
  return { day, week: new Date(day * DAY).getUTCDay(), hour: x ? x.hour % 24 : d.getHours() };
}
export const dayOf = (ms) => clockAt(ms).day;
/** ¿Es la hora de la visita? */
export const isVisiting = (ms) => { const { week, hour } = clockAt(ms); return week === SATURDAY && hour >= FROM && hour < TO; };
/** Cuántos días faltan para que pase: 0 si es hoy; el sábado en la noche, cuando ya se fue, una semana. */
export const daysUntil = (ms) => { const { week, hour } = clockAt(ms); return week === SATURDAY && hour >= TO ? 7 : SATURDAY - week; };
/** El sábado que se está terminando, si ya son más de las 23:00 y todavía no amanece; o null. */
export function nightOf(ms) {
  const { day, week, hour } = clockAt(ms);
  return week === SATURDAY && hour >= TO ? day : week === SUNDAY && hour < LATE ? day - 1 : null;
}

/** Lo guardado, o lo que se entienda de él. */
export const cleanVisit = (saved) => Object.fromEntries(PARTS.filter((k) => isMap(saved) && isDay(saved[k])).map((k) => [k, saved[k]]));

/** Junta lo de dos equipos: el aviso se da una vez y lo jugado en uno vale en el otro. */
export function joinVisits(a, b) {
  const [x, y] = [cleanVisit(a), cleanVisit(b)];
  return Object.fromEntries(PARTS.filter((k) => x[k] || y[k]).map((k) => [k, k === 'since' ? Math.min(x[k] ?? Infinity, y[k] ?? Infinity) : Math.max(x[k] ?? 0, y[k] ?? 0)]));
}

/**
 * El aviso que toca en el inicio, o null. Uno por día, y la despedida.
 *   'today' está aquí · 'bye' ya son las 23:00 y se va, si ese sábado se la vio · el domingo: 'home' ya se despidieron y llegó bien, 'thanks' jugaron y se fue sin despedirse, 'missed' vino y no jugaron
 */
export function noticeFor(visit, ms) {
  const night = nightOf(ms);
  if (night) return visit.told === night && visit.bye !== night ? 'bye' : null;
  const { day, week } = clockAt(ms);
  if (visit.told === day) return null;
  if (isVisiting(ms)) return 'today';
  if (week !== SUNDAY) return null;
  if (visit.bye === day - 1) return 'home';
  if (visit.played === day - 1) return 'thanks';
  return visit.since < day ? 'missed' : null; // si recién hoy se la conoce, ayer todavía no podía venir
}
