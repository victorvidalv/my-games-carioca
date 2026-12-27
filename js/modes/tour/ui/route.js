// La vuelta al mundo completa, al terminar el tour: la cámara sigue la ruta de París a Río y, al llegar a cada ciudad, muestra cómo le fue ahí a la persona. Al final se ve entera.
import { h } from '../../../ui/dom.js';
import { CRAFT, WORLD, distance, evenly, legOf, line, spot, thousands } from './atlas.js';
import { ME, standings } from '../../../engine/league.js';
import { CITIES } from '../../../talk/cities.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const TOUR_MS = 9000, WIDE_MS = 1400; // el recorrido, y lo que tarda la cámara en alejarse
const CLOSE = 520; // unidades del mapa que se ven a lo ancho mientras se recorre: unos cien grados
const soft = (v) => v * v * (3 - 2 * v);
export const tourLength = () => CITIES.slice(1).reduce((sum, c, i) => sum + distance(CITIES[i].at, c.at), 0);

/** Los nombres que caben sin pisarse ni salirse de la vista (edge: izquierda y derecha): primero los de los extremos y los más separados del resto. */
function labels(unit, edge) {
  const taken = CITIES.map((_, i) => spot(i)).map(([x, y]) => [x - 7 * unit, y - 7 * unit, x + 7 * unit, y + 7 * unit]), out = new Map();
  const lonely = (i) => Math.min(...CITIES.map((_, k) => (k === i ? Infinity : Math.hypot(spot(k)[0] - spot(i)[0], spot(k)[1] - spot(i)[1]))));
  for (const i of CITIES.map((_, k) => k).sort((a, b) => lonely(b) - lonely(a))) {
    const [x, y] = spot(i), w = (CITIES[i].name.length * 9.5 + 6) * unit;
    for (const [dx, dy, anchor] of [[0, -14, 'middle'], [0, 27, 'middle'], [13, 6, 'start'], [-13, 6, 'end']]) {
      const left = x + dx * unit - (anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0), box = [left, y + (dy - 15) * unit, left + w, y + (dy + 5) * unit];
      if (box[0] < edge[0] + 4 * unit || box[2] > edge[1] - 4 * unit || taken.some((t, k) => k !== i && t[0] < box[2] && t[2] > box[0] && t[1] < box[3] && t[3] > box[1])) continue;
      taken.push(box);
      out.set(i, [dx, dy, anchor]);
      break;
    }
  }
  return out;
}

/** league: el tour terminado. go: al seguir. arrive(): suena al llegar a cada ciudad. */
export function showRoute(root, { league: l, go, arrive = () => {} }) {
  const { form, wins } = standings(l).find((r) => r.id === ME), last = CITIES.length - 1;
  const legs = CITIES.slice(0, -1).map((_, i) => evenly(legOf(i), 60)), all = legs.flat();
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  // Cada tramo dura según la raíz de su largo: los cortos alcanzan a verse y los largos no se eternizan.
  const cost = legs.map((leg) => Math.sqrt(leg.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - leg[i - 1][0], p[1] - leg[i - 1][1]) : 0), 0)) + 6), sum = cost.reduce((a, b) => a + b);
  const t = document.createElement('template');
  t.innerHTML = `<svg class="world" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${WORLD}<path class="ahead" d="${legs.map(line).join('')}"/><path class="done"/>${CITIES.map((c, i) => { const [x, y] = spot(i); return `<g class="pin m${form[i]}" data-x="${x}" data-y="${y}"><circle r="7"/><text>${c.name}</text></g>`; }).join('')}<g class="craft"></g></svg>`;
  const svg = t.content.firstChild, done = svg.querySelector('.done'), craft = svg.querySelector('.craft'), pins = [...svg.querySelectorAll('.pin')];
  const stops = CITIES.map((c, i) => h('li', { class: `m${form[i]}`, 'aria-label': `${c.name}: ${form[i]}º lugar` }, h('i.medal-place', { class: `m${form[i]}`, 'aria-hidden': 'true' }, `${form[i]}º`), h('span', {}, c.name)));
  const screen = h('section.route', { 'aria-label': 'Tu vuelta al mundo' }, h('div.route-map', {}, svg),
    h('header', {}, h('h1', { role: 'status' }, 'Tu vuelta al mundo'), h('p', {}, `${thousands(tourLength())} km · ${wins} ${wins === 1 ? 'fecha ganada' : 'fechas ganadas'}`)),
    h('ol.stops', {}, stops), h('button.btn.solid.big', { type: 'button', on: { click: go } }, 'Continuar'));
  let seen = -1, finished = false;

  /** part: cuánto de la ruta va hecho. wide: 0 la cámara va con la nave, 1 se ve entera. */
  const draw = (part, wide) => {
    const { width, height } = svg.getBoundingClientRect();
    if (!width) return;
    let left = part * sum, i = 0;
    while (i < legs.length - 1 && left > cost[i]) left -= cost[i++];
    const v = Math.min(1, left / cost[i]), k = Math.min(legs[i].length - 1, Math.round(v * (legs[i].length - 1))), [x, y] = legs[i][k], city = part >= 1 ? last : i;
    const full = Math.max((box[2] - box[0]) / (width - 90), (box[3] - box[1]) / Math.max(60, height - 90)), near = Math.min(full, CLOSE / Math.max(width, 480)), unit = near * (full / near) ** wide;
    const cx = x + ((box[0] + box[2]) / 2 - x) * wide, cy = y + ((box[1] + box[3]) / 2 - y) * wide;
    svg.setAttribute('viewBox', `${cx - width * unit / 2} ${cy - height * unit / 2} ${width * unit} ${height * unit}`);
    done.setAttribute('d', [...legs.slice(0, i), legs[i].slice(0, k + 1)].map(line).join(''));
    const { by } = CITIES[i], [px, py] = legs[i][Math.max(0, k - 2)], [nx, ny] = legs[i][Math.min(legs[i].length - 1, k + 2)];
    if (craft.dataset.by !== by) { craft.dataset.by = by; craft.innerHTML = CRAFT[by]; }
    craft.setAttribute('transform', `translate(${x} ${y}) scale(${unit * 1.9}) ${by === 'avión' ? `rotate(${Math.atan2(ny - py, nx - px) * 180 / Math.PI})` : nx < px ? 'scale(-1 1)' : ''}`);
    craft.style.opacity = 1 - wide;
    const names = wide === 1 ? labels(unit, [cx - width * unit / 2, cx + width * unit / 2]) : null;
    pins.forEach((p, n) => {
      p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y}) scale(${unit})`);
      p.classList.toggle('seen', n <= city);
      const text = p.lastChild, at = names ? names.get(n) : n === city || n === city + 1 ? [0, -14, 'middle'] : null;
      text.style.display = at ? '' : 'none';
      if (at) { text.setAttribute('x', at[0]); text.setAttribute('y', at[1]); text.style.textAnchor = at[2]; }
    });
    stops.forEach((li, n) => li.classList.toggle('seen', n <= city));
    if (city !== seen) { if (seen >= 0 && !finished) arrive(form[city]); seen = city; }
  };
  const finish = () => { finished = true; draw(1, 1); screen.classList.add('arrived'); };
  svg.parentNode.addEventListener('click', () => { if (!finished) finish(); });
  root.replaceChildren(screen);
  screen.querySelector('.btn').focus({ preventScroll: true, focusVisible: false });
  addEventListener('resize', function fit() { if (!svg.isConnected) removeEventListener('resize', fit); else if (finished) draw(1, 1); });
  if (calm.matches) return finish();
  const start = performance.now();
  const step = (time) => {
    if (!svg.isConnected || finished) return;
    const now = Math.max(0, time - start - 500);
    if (now >= TOUR_MS + WIDE_MS) return finish();
    draw(Math.min(1, now / TOUR_MS), soft(Math.max(0, (now - TOUR_MS) / WIDE_MS)));
    requestAnimationFrame(step);
  };
  draw(0, 0);
  requestAnimationFrame(step);
}
