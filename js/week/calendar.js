// La semana: qué evento toca cada día, y qué hora es en Chile. Es el único lugar donde se dice el día de cada uno: para moverlo se cambia aquí.
// No conoce la pantalla, el guardado ni el reloj: la hora se la entregan. Lo usan los eventos (js/week), lo de Tessa (js/tessa) y, por medio de la app, sus cartas.
const DAY = 864e5, DAYS = 7;
export const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Qué día de la semana va cada evento: 0 el domingo, 6 el sábado. Los nombres quedan guardados y no se cambian. */
export const WEEK = { gran: 0, ruleta: 1, llamada: 3, trios: 4, visita: 6 };

/** Qué días llegan las cartas de Tessa: martes y viernes (Victor). */
export const MAIL = [2, 5];

/** De qué hora a qué hora se juega un evento, igual en todos (Victor): antes no se abre, y después sólo se termina la partida en curso, o el duelo, si es un torneo. Lo que quede a medias acaba al volver al inicio. */
export const FROM = 8, TO = 23;
/** Hasta cuándo, para las cartas y para la despedida de Tessa, sigue siendo el día anterior de quien no se ha acostado. */
export const LATE = 6;
/** Lo que se dice al salir de un evento que todavía se puede seguir. */
export const KEPT = `Puedes seguir hasta las ${TO}:00`;

// La hora de Chile, con su cambio de horario, aunque el equipo esté en otra parte. Si el navegador no la conoce, la del equipo.
const CHILE = (() => {
  try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' }); } catch { return null; }
})();
/** Qué hora es allá: { day: el día, contado de corrido; week: el de la semana, 0 el domingo; hour }. */
export function clockAt(ms) {
  const d = new Date(ms), x = CHILE && Object.fromEntries(CHILE.formatToParts(d).map((p) => [p.type, Number(p.value)]));
  const day = (x ? Date.UTC(x.year, x.month - 1, x.day) : Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DAY;
  return { day, week: weekOf(day), hour: x ? x.hour % 24 : d.getHours() };
}
/** ¿Todavía no abre el evento de hoy? */
export const isEarly = (ms) => clockAt(ms).hour < FROM;
/** ¿Es hora de eventos? */
export const inHours = (ms) => { const { hour } = clockAt(ms); return hour >= FROM && hour < TO; };
/** ¿Sigue abierto el evento de ese día? */
export const openOn = (day, ms) => dayOf(ms) === day && inHours(ms);
export const dayOf = (ms) => clockAt(ms).day;
const weekOf = (day) => new Date(day * DAY).getUTCDay();

/** El día que está viviendo la persona: la madrugada todavía es del anterior. */
export const nightDay = (ms) => { const { day, hour } = clockAt(ms); return hour < LATE ? day - 1 : day; };
const on = (day) => Object.keys(WEEK).find((id) => WEEK[id] === weekOf(day)) ?? null;
/** El evento de hoy, a cualquier hora: { id, day }, o null si hoy no hay. */
export const eventAt = (ms) => { const day = dayOf(ms), id = on(day); return id && { id, day }; };
/** El que sigue después de hoy: { id, days: cuántos faltan }. ok(id): cuáles valen. */
export function nextEvent(ms, ok = () => true) {
  const today = dayOf(ms), days = Array.from({ length: DAYS }, (_, i) => i + 1).find((n) => on(today + n) && ok(on(today + n)));
  return { id: on(today + days), days };
}

/** ¿Es día de cartas? Hasta que amanece. */
export const isMailDay = (ms) => MAIL.includes(weekOf(nightDay(ms)));
/** El correo: el primer día de cartas después de ése. */
const mailAfter = (ms) => { const today = dayOf(ms); return today + Array.from({ length: DAYS }, (_, i) => i + 1).find((n) => MAIL.includes(weekOf(today + n))); };
/** Para las cartas (js/letters). came(antes, ahora): ¿pasó el correo desde entonces? next(ms): cómo se llama el día en que vuelve a pasar. */
export const POST = { came: (since, now) => mailAfter(since) <= dayOf(now), next: (ms) => DAY_NAMES[weekOf(mailAfter(ms))] };
