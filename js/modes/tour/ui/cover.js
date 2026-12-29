// La portada de un tour, desde el segundo: su número, el título de la historia, el mapa con la ruta nueva y la anterior en puntitos, y la lista de ciudades. Encima, Tessa la presenta.
import { h } from '../../../ui/dom.js';
import { atlasOf, line } from './atlas.js';
import { showTalk } from './coach-talk.js';
import { stopsOf } from '../../../tessa/routes.js';

const WORLD_WIDE = 1800; // una vuelta completa, en unidades del mapa (atlas.js)

function mapOf(stops, before) {
  const { spots, legs, world } = atlasOf(stops, 40, 300), was = before.length > 1 ? atlasOf(before, 40).legs.map(line).join('') : '', xs = spots.map((p) => p[0]), ys = spots.map((p) => p[1]);
  const t = document.createElement('template');
  // La anterior se dibuja en las tres copias del mundo, porque no parte en el mismo lugar.
  t.innerHTML = `<svg class="world" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${world}${[-1, 0, 1].map((n) => `<path class="was" transform="translate(${n * WORLD_WIDE})" d="${was}"/>`).join('')}<path class="ahead" d="${legs.map(line).join('')}"/>${spots.map(([x, y]) => `<g class="pin" data-x="${x}" data-y="${y}"><circle r="6"/></g>`).join('')}</svg>`;
  const svg = t.content.firstChild;
  /** La ruta entera cabe en el espacio que dejan el título, la lista y lo que dice Tessa. */
  const fit = () => {
    const { width, height } = svg.getBoundingClientRect();
    if (!width) return;
    const [title, list, tessa, box] = ['.cover-title', '.stop-list', '.tessa', '.talk-box'].map((x) => svg.parentNode.querySelector(x).getBoundingClientRect());
    // Con la pantalla echada, entre Tessa y la lista; de pie, entre el título y ella.
    const room = width > height ? [tessa.left + tessa.height * .8, 90, list.left - 28, box.top - 20] : [36, title.bottom + 30, list.left - 28, tessa.top - 10];
    const unit = Math.max((Math.max(...xs) - Math.min(...xs)) / (room[2] - room[0]), (Math.max(...ys) - Math.min(...ys)) / (room[3] - room[1]));
    const left = (Math.min(...xs) + Math.max(...xs)) / 2 - (room[0] + room[2]) / 2 * unit, top = (Math.min(...ys) + Math.max(...ys)) / 2 - (room[1] + room[3]) / 2 * unit;
    svg.setAttribute('viewBox', `${left} ${top} ${width * unit} ${height * unit}`);
    for (const p of svg.querySelectorAll('.pin')) p.setAttribute('transform', `translate(${p.dataset.x} ${p.dataset.y}) scale(${unit})`);
  };
  addEventListener('resize', function again() { if (svg.isConnected) fit(); else removeEventListener('resize', again); });
  return { svg, fit };
}

/** En la lista, cada ciudad dice si es nueva o cómo se salió ahí la última vez. number, title y lines: tessa/coach.js, opening. say: su voz. go: al partir. */
export function showCover(root, { league: l, number, title, lines, say, go }) {
  const stops = stopsOf(l), { svg, fit } = mapOf(stops, stopsOf({ route: l.past.route }));
  const list = h('ol.stop-list', { 'aria-label': 'La ruta' }, stops.map((c) => { const was = l.past.cities[c.id]; return h('li', { class: was ? 'back' : '' }, h('span', {}, c.name), h('small', {}, was ? [, 'ganaste', 'saliste 2º', 'saliste 3º'][was.place] ?? 'otra vez' : 'nueva')); }));
  showTalk(root, { say, lines, city: { wear: 'viaje' }, tag: `Tour ${number}`, turn: 0, scene: [svg, h('h2.cover-title', {}, title), list], last: `Partir a ${stops[0].name}`, done: go });
  fit();
}
