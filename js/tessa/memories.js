// Lo que Tessa recuerda de los tours anteriores. Al empezar uno se saca del álbum (album.js) y queda guardado con él, en l.past: así dice lo mismo aunque el álbum cambie.
//   { place: en qué lugar terminó el tour anterior, o null · over: si se jugó entero · route: sus ciudades · left: cuántas de la lista de la abuela van a quedar sin conocer
//     cities: por cada ciudad de este tour donde ya estuvieron, la última vez: { ago: hace cuántos tours, place, rival, closed, final }. Lo que no se sabe no está, y Tessa no lo dice }
import { DATES } from '../engine/league.js';
import { AGAIN, ANYWHERE, LAST_TOUR } from './again-lines.js';
import { FIRST_ROUTE, LISTED } from './routes.js';

/** Las rutas de los tours del álbum, de la más antigua a la más reciente. Si el primero no quedó anotado, igual se sabe por dónde fue: era siempre la misma. */
const known = (album) => (album.some((t) => t.n === 1) ? album : [{ n: 1, place: null, dates: FIRST_ROUTE.map((city) => ({ city })) }, ...album]);
export const routesOf = (album) => known(album).map((t) => t.dates.map((d) => d.city));
/** Qué lugar ha sacado la persona en cada ciudad, en promedio: { ciudad: de 1 a 3 }. Las que no se saben no están. */
export function dearOf(album) {
  const all = {};
  for (const { city, place } of album.flatMap((t) => t.dates)) if (place) (all[city] ??= []).push(place);
  return Object.fromEntries(Object.entries(all).map(([city, places]) => [city, places.reduce((a, b) => a + b) / places.length]));
}

export function pastOf(album, route) {
  const tours = known(album), last = tours.at(-1), cities = {}, seen = new Set(tours.flatMap((t) => t.dates.map((d) => d.city)));
  tours.forEach((t, i) => t.dates.forEach((d, n) => {
    if (!route.includes(d.city)) return;
    // De esa mesa se nombra a quien se le ganó; si no se ganó, a quien salió primero.
    const rival = d.with?.find((x) => x[1] === (d.place === 1 ? 2 : 1))?.[0] ?? null;
    cities[d.city] = { ago: tours.length - i, place: d.place ?? null, rival, closed: d.closed ?? null, final: n === DATES - 1 };
  }));
  return { place: last.place, over: last.dates.length === DATES, route: last.dates.map((d) => d.city), left: LISTED.filter((id) => !seen.has(id) && !route.includes(id)).length, cities };
}
/** Lo guardado sirve para contarlo. */
export const isPast = (p) => !!p && Array.isArray(p.route) && Number.isInteger(p.left) && !!p.cities && typeof p.cities === 'object';

const COUNT = ['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
/** Lo que puede decir al volver a una ciudad, con las palabras que lleva cada frase; o null si es la primera vez que van. nameOf(id): el nombre de un rival. */
export function recollect(l, city, nameOf) {
  const was = l.past?.cities[city];
  if (!was) return null;
  const own = (was.place && AGAIN[city]?.[was.place] || []).filter((x) => !x[2] || was.final);
  return { own, more: ANYWHERE[was.place ?? 0], names: { vez: was.ago === 1 ? 'la vuelta pasada' : 'la última vez', rival: was.rival && nameOf(was.rival), cerradas: COUNT[was.closed ?? 0] || null } };
}

const ONES = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno'], TENS = ['', 'décimo', 'vigésimo', 'trigésimo', 'cuadragésimo', 'quincuagésimo', 'sexagésimo', 'septuagésimo', 'octogésimo', 'nonagésimo'];
/** «quinto», «undécimo», «vigésimo tercer»: antes de «lugar». */
export const ordinal = (n) => ({ 11: 'undécimo', 12: 'duodécimo', 13: 'decimotercer', 14: 'decimocuarto', 15: 'decimoquinto', 16: 'decimosexto', 17: 'decimoséptimo', 18: 'decimoctavo', 19: 'decimonoveno' })[n] ?? [TENS[Math.floor(n / 10)], ONES[n % 10]].filter(Boolean).join(' ');
/** En femenino, para «vuelta»: «segunda», «tercera»… */
export const turn = (n) => (n > 99 ? 'enésima' : ordinal(n)).replace(/primer$/, 'primera').replace(/tercer$/, 'tercera').replaceAll(/o(?= |$)/g, 'a');

/** Cómo terminó el tour anterior. */
export function lastTour({ place, over }) {
  const kind = !over ? 'cut' : place === 1 ? 'won' : place && place <= 3 ? 'podium' : place ? 'placed' : 'unknown';
  return { lines: LAST_TOUR[kind], names: { puesto: place ? ordinal(place) : null } };
}
