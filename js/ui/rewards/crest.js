// El nivel, en un círculo: el número al centro y, alrededor, cuánto falta para el próximo.
import { h } from '../dom.js';

/** level y part: de rewards/level.js. */
export function crest({ level, part }) {
  const number = h('b', {}, String(level)), el = h('span.crest', { 'aria-hidden': 'true', style: `--part:${part}` }, number);
  return { el, show: (now) => { number.textContent = String(now.level); el.style.setProperty('--part', now.part); } };
}
