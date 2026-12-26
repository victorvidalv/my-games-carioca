// La barra de abajo del inicio: cuánto del juego y de la música está guardado. Cuando todo está, dice
// «Listo sin conexión» un momento y se retira; desde ahí lo recuerda la línea de la versión.
import { h } from './dom.js';
import { icon } from './icons.js';
import { currentInstall, onInstall, retryInstall } from '../app/offline.js';

const GOODBYE = 5000;
let parts = null, seen = false, leaving = null;

function build() {
  const title = h('strong'), note = h('span'), percent = h('b'), fill = h('i');
  const retry = h('button.btn', { type: 'button', on: { click: retryInstall } }, 'Reintentar');
  const track = h('div.load', { role: 'progressbar', 'aria-label': 'Descarga del juego', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  const bar = h('div.install', { hidden: true }, h('div.what', {}, icon('check'), title, note), percent, retry, track);
  return { bar, line: h('span'), title, note, percent, fill, retry, track };
}

function paint() {
  const { bar, line, title, note, percent, fill, retry, track } = parts, now = currentInstall();
  line.textContent = now?.ready && !seen ? ' · Listo sin conexión' : '';
  if (!now || (now.ready && !seen)) { bar.hidden = true; return; }
  seen = true;
  bar.hidden = false;
  bar.classList.toggle('ready', now.ready);
  bar.classList.toggle('stuck', now.retry);
  title.textContent = now.title;
  note.textContent = now.note;
  percent.textContent = `${now.percent} %`;
  retry.hidden = !now.retry;
  track.setAttribute('aria-valuenow', now.percent);
  fill.style.width = `${now.percent}%`;
  clearTimeout(leaving);
  if (now.ready) leaving = setTimeout(() => { seen = false; paint(); }, GOODBYE);
}

/** Los mismos dos elementos en cada pintada del inicio, para que la barra no parpadee al cambiar de modo. */
export function installBar() {
  if (!parts) { parts = build(); onInstall(paint); }
  paint();
  return parts;
}
