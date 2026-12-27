// El sobre, en partes: la espalda, la solapa que se levanta y el frente con su sello de lacre. El dibujo es de css/letters.css.
import { h } from '../../ui/dom.js';

const drawn = (cls, viewBox, inside) => { const t = document.createElement('template'); t.innerHTML = `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true">${inside}</svg>`; return t.content.firstChild; };
/** inside: lo que va adentro y sale al abrirlo. */
export const envelope = (...inside) => h('span.envelope', { 'aria-hidden': 'true' },
  drawn('e-back', '0 0 300 200', '<rect width="300" height="200" rx="10"/>'),
  inside,
  drawn('e-front', '0 0 300 200', '<path class="side" d="M0 10v180q0 10 10 10h280q10 0 10-10V10L150 118Z"/><path class="fold" d="M4 197L128 102M296 197L172 102"/>'),
  drawn('e-flap', '0 0 300 200', '<path d="M4 3Q8 0 14 0h272q6 0 10 3L163 116q-13 11-26 0Z"/>'),
  drawn('e-seal', '0 0 60 60', '<path class="wax" d="M30 3q8 0 11 4 9 0 11 8 6 5 4 13 3 9-4 14-2 9-11 10-5 6-13 4-9 2-13-4-9-2-10-10-6-6-3-14-1-9 6-13 3-8 11-8 4-4 11-4Z"/><path class="mark" d="M16 31a14 13 0 0 1 28 0q-4-4-7 0-3-4-7 0-4-4-7 0-3-4-7 0ZM30 18v-3M30 31v11q0 4 4 4 3 0 3-3"/>'));
