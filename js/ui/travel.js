// El viaje entre dos fechas: un mapa con la ruta hecha y la que falta, y un avión, un barco o un tren que avanza hasta la ciudad que viene.
import { h } from './dom.js';
import { LAND } from './world.js';
import { CITIES } from '../talk/cities.js';
import { look } from './tessa.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TIME = 3600; // ms que dura el viaje
const TALL = 1.25; // los grados de latitud, un poco más largos: en un mapa plano Europa se ve aplastada
const point = ([lon, lat]) => [lon * 5, -lat * 5 * TALL];
const SIDNEY = CITIES.findIndex((c) => c.id === 'sidney');
/** Las longitudes no vuelven atrás al cruzar el Pacífico: la ruta sigue de largo hacia la derecha, en la segunda copia del mundo. */
const eastward = (lon, i) => (i > SIDNEY ? lon + 360 : lon);
const spot = (i) => point([eastward(CITIES[i].at[0], i), CITIES[i].at[1]]);

/** Los puntos por donde pasa un tramo. Con escalas (via), una curva suave por todas; sin ellas, un arco más alto mientras más lejos. */
function legOf(i) {
  const from = spot(i), to = spot(i + 1), far = Math.hypot(to[0] - from[0], to[1] - from[1]), { via, by } = CITIES[i];
  const p = via ? [from, ...via.map(([lon, lat]) => point([eastward(lon, i), lat])), to] : [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - far * (by === 'avión' ? .2 : .08)], to];
  const at = (k) => p[Math.max(0, Math.min(p.length - 1, k))], out = [];
  for (let k = 0; k < p.length - 1; k++) for (let n = 0; n < 24; n++) {
    const t = n / 24, [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    out.push([0, 1].map((x) => .5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t * t + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t ** 3)));
  }
  return [...out, to];
}
const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** Las mismas curvas, a paso parejo: así la nave no se apura en los tramos largos. */
function evenly(points, n = 120) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => {
    const goal = far.at(-1) * k / n, i = Math.max(1, far.findIndex((x) => x >= goal)), t = (goal - far[i - 1]) / (far[i] - far[i - 1] || 1);
    return [0, 1].map((x) => points[i - 1][x] + (points[i][x] - points[i - 1][x]) * t);
  });
}

// Mirando a la derecha, con el centro en 0 y unas 20 unidades de largo.
const CRAFT = {
  avión: '<path d="M11 0c0-1.300-1.500-1.700-3-1.700H3L-2.500-9H-5l2.600 7.300h-4.600L-9-4.200h-1.700L-9.700 0l-1 4.200H-9l2-2.500h4.600L-5 9h2.500L3 1.700h5c1.500 0 3-.4 3-1.700Z"/>',
  barco: '<path d="M-11 1.500H12L9 7.500H-8ZM-7-2.500H6L7.500.5H-8ZM-4.500-8H-1.800V-3.500H-4.500ZM.5-8H3.200V-3.500H.5Z"/>',
  tren: '<path d="M-12-5H5.500C9-5 12-1 12 2.500V4H-12ZM-10-3V0H-6.500V-3ZM-5-3V0H-1.500V-3ZM0-3V0H3.500V-3ZM5-3V0H9C8.300-1.700 7-3 5-3Z" fill-rule="evenodd"/><circle cx="-8" cy="5.500" r="1.700"/><circle cx="-2.500" cy="5.500" r="1.700"/><circle cx="3" cy="5.500" r="1.700"/><circle cx="8.500" cy="5.500" r="1.700"/>',
};
const RAD = Math.PI / 180;
/** Kilómetros en línea recta, redondeados. */
export function distance([a, b], [c, d]) {
  const s = Math.sin((d - b) * RAD / 2) ** 2 + Math.cos(b * RAD) * Math.cos(d * RAD) * Math.sin((c - a) * RAD / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(s));
  return Math.round(km / 50) * 50;
}
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

/** El mapa de un tramo: desde la ciudad i a la siguiente. Devuelve el elemento y run(), que hace el viaje. */
function mapOf(i) {
  const legs = CITIES.slice(0, -1).map((_, k) => evenly(legOf(k))), leg = legs[i], from = leg[0], to = leg.at(-1);
  // El nombre del destino va por el lado contrario al que se llega: si no, la nave lo tapa.
  const [ax, ay] = leg.at(-30), low = to[1] - ay > Math.abs(to[0] - ax) * .5;
  const t = document.createElement('template');
  const pin = (k) => { const [x, y] = spot(k); return `<g class="pin ${k <= i ? 'been' : k === i + 1 ? 'next' : ''}" data-x="${x}" data-y="${y}"><circle r="${k === i || k === i + 1 ? 6 : 3.500}"/>${k === i || k === i + 1 ? `<text y="${k === i + 1 ? (low ? 43 : -31) : spot(i + 1)[1] > y ? -13 : 27}">${CITIES[k].name}</text>` : ''}</g>`; };
  t.innerHTML = `<svg class="world" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="land"><path d="${LAND}" transform="scale(.5 ${TALL / 2})"/><path d="${LAND}" transform="translate(1800) scale(.5 ${TALL / 2})"/></g>
    <path class="ahead" d="${legs.slice(i).map(line).join('')}"/><path class="done" d="${legs.slice(0, i).map(line).join('')}"/><path class="done now"/>${CITIES.map((_, k) => pin(k)).join('')}<g class="craft ${CITIES[i].by === 'avión' ? 'flies' : ''}">${CRAFT[CITIES[i].by]}</g></svg>`;
  const svg = t.content.firstChild, now = svg.querySelector('.now'), craft = svg.querySelector('.craft'), pins = [...svg.querySelectorAll('.pin')];
  const xs = leg.map((p) => p[0]), ys = leg.map((p) => p[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];

  /** part: cuánto del viaje va hecho, de 0 a 1. wide: cuánto más lejos mira la cámara. */
  const draw = (part, wide) => {
    const { width, height } = svg.getBoundingClientRect();
    if (!width) return;
    // El tramo entero cabe entre el título y lo que dice Tessa, con aire para los nombres de las ciudades.
    const [head, foot] = ['header', '.travel-foot'].map((x) => svg.parentNode.querySelector(x).getBoundingClientRect()), top = head.bottom + 50, room = Math.max(70, foot.top - (low ? 56 : 38) - top);
    const unit = Math.max(150 / width, (Math.max(...xs) - Math.min(...xs)) * 1.5 / width, (Math.max(...ys) - Math.min(...ys)) / room, 90 / height) * wide;
    svg.setAttribute('viewBox', `${mid[0] - width * unit / 2} ${mid[1] - (top + room / 2) * unit} ${width * unit} ${height * unit}`);
    const at = Math.min(leg.length - 1, Math.round(part * (leg.length - 1))), [x, y] = leg[at], [px, py] = leg[Math.max(0, at - 2)], [nx, ny] = leg[Math.min(leg.length - 1, at + 2)], back = nx < px;
    now.setAttribute('d', line(leg.slice(0, at + 1)));
    const size = unit * Math.max(2, Math.min(2.6, width / 420)), turn = CITIES[i].by === 'avión' ? `rotate(${Math.atan2(ny - py, nx - px) / RAD})` : back ? 'scale(-1 1)' : '';
    craft.setAttribute('transform', `translate(${x} ${y}) scale(${size}) ${turn}`);
    for (const p of pins) p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y}) scale(${unit})`);
  };
  const run = (ended) => {
    if (calm.matches) { draw(1, 1); return ended(); }
    const start = performance.now(), soft = (v) => v * v * (3 - 2 * v);
    const step = (time) => {
      if (!svg.isConnected) return;
      const v = Math.max(0, Math.min(1, (time - start) / TIME)); // el primer cuadro puede traer una hora anterior a start
      draw(soft(Math.max(0, Math.min(1, (v - .16) / .78))), 1 + 1.1 * (1 - soft(Math.min(1, v / .4))));
      if (v < 1) requestAnimationFrame(step); else ended();
    };
    draw(0, 2.1);
    requestAnimationFrame(step);
  };
  addEventListener('resize', function fit() { if (svg.isConnected) draw(1, 1); else removeEventListener('resize', fit); });
  return { svg, run };
}

/** date: la fecha que viene, desde 1. says: lo que dice Tessa. go: al llegar, o antes si no se quiere esperar. */
export function showTravel(root, { date, says, go }) {
  const from = CITIES[date - 1], to = CITIES[date], { svg, run } = mapOf(date - 1);
  const screen = h('section.travel', { 'aria-label': `Viaje de ${from.name} a ${to.name}` }, svg,
    h('header', {}, h('h1', {}, `De ${from.name} a ${to.name}`), h('p', {}, `${thousands(distance(from.at, to.at))} km en ${from.by} · Ciudad ${date + 1} de ${CITIES.length}`)),
    h('div.travel-foot', {}, h('div.coach', { role: 'note' }, h('img', { src: look(says.mood, from.wear), alt: '' }), h('p', {}, h('b', {}, 'Tessa'), says.text)),
      h('button.btn.solid.big', { type: 'button', on: { click: go } }, 'Continuar')));
  root.replaceChildren(screen);
  screen.querySelector('.btn').focus({ preventScroll: true, focusVisible: false });
  new Image().src = `img/tour/${to.id}.webp`;
  run(() => screen.classList.add('arrived'));
}
