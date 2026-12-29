// El mapa del tour: por dónde pasa la ruta, sus naves y el mundo de fondo. Lo usan el viaje entre fechas (travel.js) y la ruta completa del final (route.js).
import { LAND } from './world.js';

const TALL = 1.25; // los grados de latitud, un poco más largos: en un mapa plano Europa se ve aplastada
const point = ([lon, lat]) => [lon * 5, -lat * 5 * TALL];
const WEST = 60; // los grados que se puede ir hacia la izquierda, para saltar entre ciudades vecinas; más allá, la ruta da la vuelta por la derecha
/** Cuánto se avanza de una longitud a otra. */
const ahead = (from, to) => ((to - from + WEST) % 360 + 360) % 360 - WEST;

/** Una ruta en el mapa. stops: sus paradas (tessa/routes.js). Las longitudes no vuelven atrás al cruzar el Pacífico: la ruta sigue de largo hacia la derecha, por la copia siguiente del mundo. { spots: dónde queda cada una, legs: los puntos de cada tramo, world: el fondo }. steps: en cuántos pasos va cada tramo · aside: cuántos grados de mapa hacen falta a cada lado */
export function atlasOf(stops, steps = 120, aside = 90) {
  const lons = [stops[0].at[0]];
  for (let i = 1; i < stops.length; i++) lons.push(lons[i - 1] + ahead(stops[i - 1].at[0], stops[i].at[0]));
  const spots = stops.map((c, i) => point([lons[i], c.at[1]]));
  const legs = stops.slice(0, -1).map((c, i) => evenly(curve(spots[i], spots[i + 1], c.by, c.via?.map(([lon, lat]) => point([lons[i] + ahead(c.at[0], lon), lat]))), steps));
  return { spots, legs, world: worldFor(Math.min(...lons) - aside, Math.max(...lons) + aside) };
}

/** Los puntos por donde pasa un tramo. Con escalas (via), una curva suave por todas; sin ellas, un arco más alto mientras más lejos. */
function curve(from, to, by, via) {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const p = via ? [from, ...via, to] : [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - far * (by === 'avión' ? .2 : .08)], to];
  const at = (k) => p[Math.max(0, Math.min(p.length - 1, k))], out = [];
  for (let k = 0; k < p.length - 1; k++) for (let n = 0; n < 24; n++) {
    const t = n / 24, [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    out.push([0, 1].map((x) => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)));
  }
  return [...out, to];
}
export const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** La misma curva, a paso parejo: así la nave no se apura en los tramos largos. */
function evenly(points, n) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => {
    const goal = far.at(-1) * k / n, end = far.findIndex((x) => x >= goal), i = end < 0 ? far.length - 1 : Math.max(1, end), t = (goal - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [0, 1].map((x) => points[i - 1][x] + (points[i][x] - points[i - 1][x]) * t);
  });
}

// Mirando a la derecha, con el centro en 0 y unas 20 unidades de largo.
export const CRAFT = {
  avión: '<path d="M11 0c0-1.300-1.500-1.700-3-1.700H3L-2.500-9H-5l2.600 7.300h-4.600L-9-4.200h-1.700L-9.700 0l-1 4.200H-9l2-2.500h4.600L-5 9h2.500L3 1.700h5c1.500 0 3-.4 3-1.700Z"/>',
  barco: '<path d="M-11 1.500H12L9 7.500H-8ZM-7-2.500H6L7.500.5H-8ZM-4.500-8H-1.800V-3.500H-4.500ZM.5-8H3.200V-3.500H.5Z"/>',
  tren: '<path d="M-12-5H5.500C9-5 12-1 12 2.500V4H-12ZM-10-3V0H-6.500V-3ZM-5-3V0H-1.500V-3ZM0-3V0H3.500V-3ZM5-3V0H9C8.300-1.700 7-3 5-3Z" fill-rule="evenodd"/><circle cx="-8" cy="5.500" r="1.700"/><circle cx="-2.500" cy="5.500" r="1.700"/><circle cx="3" cy="5.500" r="1.700"/><circle cx="8.500" cy="5.500" r="1.700"/>',
};
export const RAD = Math.PI / 180;
/** Kilómetros en línea recta, redondeados. */
export function distance([a, b], [c, d]) {
  const s = Math.sin((d - b) * RAD / 2) ** 2 + Math.cos(b * RAD) * Math.cos(d * RAD) * Math.sin((c - a) * RAD / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(s));
  return Math.round(km / 50) * 50;
}
export const thousands = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** El mundo, tantas veces como haga falta una al lado de la otra, para que se vea tierra a los dos lados de la ruta. */
function worldFor(west, east) {
  const from = Math.floor((west + 180) / 360), to = Math.ceil((east - 180) / 360);
  return `<g class="land">${Array.from({ length: to - from + 1 }, (_, i) => `<path d="${LAND}" transform="translate(${(from + i) * 1800}) scale(.5 ${TALL / 2})"/>`).join('')}</g>`;
}
