// El mapa del tour: por dónde pasa la ruta, sus naves y el mundo de fondo. Lo usan el viaje entre fechas (travel.js) y la ruta completa del final (route.js).
import { LAND } from './world.js';
import { CITIES } from '../../../tessa/cities.js';

const TALL = 1.25; // los grados de latitud, un poco más largos: en un mapa plano Europa se ve aplastada
const point = ([lon, lat]) => [lon * 5, -lat * 5 * TALL];
const SIDNEY = CITIES.findIndex((c) => c.id === 'sidney');
/** Las longitudes no vuelven atrás al cruzar el Pacífico: la ruta sigue de largo hacia la derecha, en la segunda copia del mundo. */
const eastward = (lon, i) => (i > SIDNEY ? lon + 360 : lon);
export const spot = (i) => point([eastward(CITIES[i].at[0], i), CITIES[i].at[1]]);

/** Los puntos por donde pasa un tramo. Con escalas (via), una curva suave por todas; sin ellas, un arco más alto mientras más lejos. */
export function legOf(i) {
  const from = spot(i), to = spot(i + 1), far = Math.hypot(to[0] - from[0], to[1] - from[1]), { via, by } = CITIES[i];
  const p = via ? [from, ...via.map(([lon, lat]) => point([eastward(lon, i), lat])), to] : [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - far * (by === 'avión' ? .2 : .08)], to];
  const at = (k) => p[Math.max(0, Math.min(p.length - 1, k))], out = [];
  for (let k = 0; k < p.length - 1; k++) for (let n = 0; n < 24; n++) {
    const t = n / 24, [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    out.push([0, 1].map((x) => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)));
  }
  return [...out, to];
}
export const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** Las mismas curvas, a paso parejo: así la nave no se apura en los tramos largos. */
export function evenly(points, n = 120) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => {
    const goal = far.at(-1) * k / n, i = Math.max(1, far.findIndex((x) => x >= goal)), t = (goal - far[i - 1]) / (far[i] - far[i - 1] || 1);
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
/** El mundo dos veces, una al lado de la otra: la ruta cruza el Pacífico y sigue hacia la derecha. */
export const WORLD = `<g class="land"><path d="${LAND}" transform="scale(.5 ${TALL / 2})"/><path d="${LAND}" transform="translate(1800) scale(.5 ${TALL / 2})"/></g>`;
