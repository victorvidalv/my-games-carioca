// Por dónde pasa cada tour. El primero es siempre el mismo, de París a Río; desde el segundo la ruta se arma al empezarlo, con quince de las treinta y cinco ciudades (Victor), y queda guardada en el tour: { route: [quince id] }.
// Un tour sin route es de la ruta de siempre: el primero de cada persona, y todos los que empezaron antes de la 1.103.
import { DATES } from '../engine/league.js';
import { createRng } from '../engine/rng.js';
import { CITIES } from './cities.js';

/** Las treinta y cinco, dando la vuelta al mundo hacia el este: en ese orden van en cualquier ruta, para que el mapa y el viaje tengan sentido. */
const RING = ['londres', 'paris', 'barcelona', 'berlin', 'copenhague', 'praga', 'viena', 'budapest', 'venecia', 'roma', 'dubrovnik', 'estambul', 'el-cairo', 'petra', 'bombay', 'agra', 'singapur', 'hong-kong', 'pekin', 'seul', 'tokio', 'sidney', 'auckland',
  'honolulu', 'san-francisco', 'mexico', 'nueva-york', 'quebec', 'cartagena', 'quito', 'buenos-aires', 'rio-de-janeiro', 'ciudad-del-cabo', 'marrakech', 'lisboa'];
export const FIRST_ROUTE = ['paris', 'praga', 'viena', 'venecia', 'estambul', 'el-cairo', 'bombay', 'tokio', 'sidney', 'nueva-york', 'londres', 'lisboa', 'marrakech', 'buenos-aires', 'rio-de-janeiro'];
/** Las veinte que la abuela de Tessa dejó anotadas para otra vuelta. */
export const LISTED = RING.filter((id) => !FIRST_ROUTE.includes(id));
const BY_ID = new Map(CITIES.map((c) => [c.id, c]));

// En qué se va de una a otra: en avión, salvo entre éstas.
const RAIL = new Set(['paris>praga', 'praga>viena', 'viena>venecia', 'londres>paris', 'londres>barcelona', 'paris>barcelona', 'paris>berlin', 'paris>viena', 'paris>venecia', 'berlin>copenhague', 'berlin>praga', 'berlin>viena', 'berlin>budapest', 'copenhague>praga', 'praga>budapest', 'praga>venecia',
  'viena>budapest', 'viena>roma', 'budapest>venecia', 'budapest>estambul', 'venecia>roma', 'bombay>agra', 'hong-kong>pekin', 'nueva-york>quebec']);
/** Y en barco, por dónde pasa, en longitud y latitud, para no cruzar tierra. */
const SEA = {
  'venecia>estambul': [[13.6, 44.6], [16, 42.6], [18.6, 40.3], [20.3, 37.6], [22.6, 36], [24.6, 37], [25.4, 39], [26.6, 40.3]],
  'estambul>el-cairo': [[27.2, 40.5], [25.6, 39.3], [25.4, 37.6], [27.4, 35.6], [29.4, 32.6]],
  'nueva-york>londres': [[-66, 41], [-45, 46], [-20, 49.6], [-6, 49.4], [-1, 50.4]],
  'londres>lisboa': [[1.5, 51.3], [-1.5, 50.2], [-6, 48.6], [-9.4, 44.5], [-10, 40.5]],
  'buenos-aires>rio-de-janeiro': [[-55.5, -35.6], [-52.4, -34], [-47.5, -28.5], [-44.8, -24.6]],
  'lisboa>londres': [[-10, 40.5], [-9.4, 44.5], [-6, 48.6], [-1.5, 50.2], [1.5, 51.3]],
  'lisboa>barcelona': [[-9.6, 37.6], [-8.4, 36.4], [-5.6, 35.95], [-1.8, 36.5], [.6, 38.8]],
  'londres>copenhague': [[1.8, 51.8], [4.6, 54.6], [7.6, 57.2], [10.6, 57.9], [11.5, 56.6]],
  'barcelona>roma': [[5, 41.2], [8.4, 41.3], [11.4, 41.4]],
  'venecia>dubrovnik': [[13.4, 44.6], [15.4, 43.3], [17, 42.7]],
  'roma>dubrovnik': [[12.6, 40.8], [14.4, 39.2], [15.6, 38.1], [17.4, 38.6], [18.8, 40.2]],
  'dubrovnik>estambul': [[18.6, 41], [19.4, 39.2], [20.8, 37], [22.8, 36], [24.6, 37], [25.4, 39], [26.6, 40.3]],
  'singapur>hong-kong': [[105, 3], [110, 9], [113.4, 17]],
  'sidney>auckland': [[156, -35], [167, -33.6], [173.6, -34.2], [175.2, -35.6]],
  'honolulu>san-francisco': [[-148, 27], [-134, 34]],
  'rio-de-janeiro>ciudad-del-cabo': [[-34, -28], [-10, -34], [8, -35]],
};
const legTo = (from, to) => { const key = `${from}>${to}`; return SEA[key] ? { by: 'barco', via: SEA[key] } : { by: RAIL.has(key) ? 'tren' : 'avión' }; };

/** Una ruta que se puede jugar: quince ciudades que existen, sin repetir. */
export const isRoute = (route) => Array.isArray(route) && route.length === DATES && new Set(route).size === DATES && route.every((id) => BY_ID.has(id));

const OUTFITS = { paris: 'tejido', bombay: 'viaje' }; // en las rutas nuevas, para que de una ciudad a otra cambie más de ropa
const made = new Map();
/** Las paradas de un tour, en orden de fecha: cada ciudad (cities.js) con by, en qué se sigue a la próxima, y via, por dónde pasa el barco. En la última, Tessa va de gala. */
export function stopsOf(l) {
  const route = l?.route ?? FIRST_ROUTE, key = `${!l?.route}${route.join()}`;
  if (!made.has(key)) made.set(key, route.map((id, i) => ({ ...BY_ID.get(id), ...(l?.route && OUTFITS[id] && { wear: OUTFITS[id] }), ...(i < route.length - 1 ? legTo(id, route[i + 1]) : { wear: 'gala' }) })));
  return made.get(key);
}

const R = Math.PI / 180;
/** Kilómetros en línea recta. */
export function distance([a, b], [c, d]) {
  const s = Math.sin((d - b) * R / 2) ** 2 + Math.cos(b * R) * Math.cos(d * R) * Math.sin((c - a) * R / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}
const FAR = RING.map((a) => RING.map((b) => distance(BY_ID.get(a).at, BY_ID.get(b).at)));

const TRIES = 2500, FRESH = 10; // rutas que se comparan, y cuántas ciudades nuevas trae cada una mientras queden
const LONG = 11500, AGAIN = 30, SAME = 8; // km desde los que un tramo cansa, y cuánto pesan repetir el comienzo o el final de otro tour y tres ciudades seguidas con el mismo traje

/**
 * La de una historia que vuelve a casa (home, stories/): parte en París, donde se conocieron, y sigue por las ciudades donde mejor le ha ido a quien juega.
 * dear: { ciudad: el lugar que saca ahí en promedio, de 1 a 3 }.
 */
export function homeRoute(dear, seed) {
  const rng = createRng(seed), rank = Object.fromEntries(RING.map((id) => [id, (dear[id] ?? 4) + rng() * .3])), from = RING.indexOf('paris');
  const best = RING.filter((id) => id !== 'paris').sort((a, b) => rank[a] - rank[b]).slice(0, DATES - 1);
  return ['paris', ...[...RING.slice(from), ...RING.slice(0, from)].filter((id) => best.includes(id))];
}

/** Arma la ruta de un tour nuevo. past: las de los anteriores, de la más antigua a la más reciente. Trae ciudades que no se conocen y, de las que sí, las menos vistas y las que hace más no se visitan. */
export function newRoute(past, seed) {
  const rng = createRng(seed), seen = RING.map(() => 0), last = RING.map(() => 0), at = (id) => RING.indexOf(id);
  past.forEach((route, t) => route.forEach((id) => { seen[at(id)]++; last[at(id)] = t + 1; }));
  const all = RING.map((_, i) => i), unknown = all.filter((i) => !seen[i]), known = all.filter((i) => seen[i]), starts = past.map((r) => at(r[0])), ends = past.map((r) => at(r.at(-1)));
  const wears = RING.map((id) => BY_ID.get(id).wear), take = Math.max(Math.min(FRESH, unknown.length), DATES - known.length);
  let best = null, least = Infinity;
  for (let n = 0; n < TRIES; n++) {
    const left = [...unknown], some = Array.from({ length: take }, () => left.splice(Math.floor(rng() * left.length), 1)[0]);
    const old = known.map((i) => [i, seen[i] * 3 - (past.length + 1 - last[i]) + rng() * 3]).sort((a, b) => a[1] - b[1]).slice(0, DATES - take).map(([i]) => i);
    const round = [...some, ...old].sort((a, b) => a - b), cut = Math.floor(rng() * DATES), route = [...round.slice(cut), ...round.slice(0, cut)];
    let cost = (starts.includes(route[0]) ? AGAIN : 0) + (ends.includes(route.at(-1)) ? AGAIN : 0);
    for (let i = 1; i < DATES; i++) {
      const km = FAR[route[i - 1]][route[i]];
      cost += km / 1000 + Math.max(0, km - LONG) / 200 + (i > 1 && wears[route[i]] === wears[route[i - 1]] && wears[route[i]] === wears[route[i - 2]] ? SAME : 0);
    }
    if (cost < least) { least = cost; best = route; }
  }
  return best.map((i) => RING[i]);
}
