// El viaje entre dos fechas: un mapa con la ruta hecha y la que falta, y un avión, un barco o un tren que avanza hasta la ciudad que viene.
import { h } from '../../../ui/dom.js';
import { CRAFT, RAD, WORLD, distance, evenly, legOf, line, spot, thousands } from './atlas.js';
import { CITIES } from '../../../tessa/cities.js';
import { look } from '../../../tessa/poses.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TIME = 3600; // ms que dura el viaje

/** El mapa de un tramo: desde la ciudad i a la siguiente. Devuelve el elemento y run(), que hace el viaje. */
function mapOf(i) {
  const legs = CITIES.slice(0, -1).map((_, k) => evenly(legOf(k))), leg = legs[i], from = leg[0], to = leg.at(-1);
  // El nombre del destino va por el lado contrario al que se llega: si no, la nave lo tapa.
  const [ax, ay] = leg.at(-30), low = to[1] - ay > Math.abs(to[0] - ax) * .5;
  const t = document.createElement('template');
  const pin = (k) => { const [x, y] = spot(k); return `<g class="pin ${k <= i ? 'been' : k === i + 1 ? 'next' : ''}" data-x="${x}" data-y="${y}"><circle r="${k === i || k === i + 1 ? 6 : 3.500}"/>${k === i || k === i + 1 ? `<text y="${k === i + 1 ? (low ? 43 : -31) : spot(i + 1)[1] > y ? -13 : 27}">${CITIES[k].name}</text>` : ''}</g>`; };
  t.innerHTML = `<svg class="world" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${WORLD}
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
