// El dibujo chico de cada evento, para el inicio y la semana.
import { h } from '../../ui/dom.js';
import { PAIRS } from '../../engine/names.js';
import { headshot } from '../../people/characters.js';
import { TESSA_ID } from '../../tessa/index.js';

const DRAWN = {
  ruleta: `<svg viewBox="0 0 48 48" aria-hidden="true">${['#1f9a68', '#d14b58', '#3568b8', '#e0a63a', '#7650b4', '#1590a6', '#d2672f', '#a34386'].map((c, i) => `<path fill="${c}" transform="rotate(${i * 45} 24 24)" d="M24 24L16.500 5.900A19.600 19.600 0 0 1 31.500 5.900Z"/>`).join('')}<circle cx="24" cy="24" r="20.500" fill="none" stroke="#f0c75e" stroke-width="3.500"/><circle cx="24" cy="24" r="5.500" fill="#fffaf0"/></svg>`,
  remontada: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#b8432f"/><path fill="#ffffff52" d="M9.500 30h8v8.500a20 20 0 0 1-8-8.500ZM20 24h8v18.500a20 20 0 0 1-8 0Z"/><path fill="#ffd766" d="M35 9l8.500 11h-5v18.300a20 20 0 0 1-7 3.300V20h-5Z"/></svg>',
};

/** Los que no tienen dibujo son de Tessa, y va su cara. */
export function eventIcon(id) {
  if (!DRAWN[id]) return h('span.event-icon.hers', {}, h('img', { src: headshot(TESSA_ID, PAIRS), alt: '' }));
  const t = document.createElement('template');
  t.innerHTML = DRAWN[id];
  return h('span.event-icon', { class: id }, t.content.firstChild);
}
