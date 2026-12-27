// Los desafíos y sus medallas: cada uno muestra la última que se ganó, qué pide la que sigue y cuánto se lleva. La recién ganada espera en un regalo.
import { h } from '../dom.js';
import { giftArt, lastMedal } from './art.js';

/** Las tres medallas del desafío, en chico. */
const pips = (medals, waiting) => h('span.metals', { 'aria-hidden': 'true' }, medals.map((m) => h('i', { class: m.won && !waiting.includes(m.id) ? m.metal.id : '' })));

/** challenges: rewards/medals.js. waiting: las medallas por abrir. onOpen(id): se tocó una. */
export const medalGrid = (challenges, waiting, onOpen) => h('ul.challenges', {}, challenges.map((c) => {
  const next = c.medals.find((m) => waiting.includes(m.id)), text = `${c.name}. ${c.about}. ${c.have} de ${c.goal}`;
  if (next) return h('li', {}, h('button.challenge.waiting', { type: 'button', 'aria-label': `${c.name}: medalla de ${next.metal.name.toLowerCase()} por abrir`, on: { click: () => onOpen(next.id) } },
    giftArt(), h('strong', {}, c.name), h('small', {}, 'Ganaste una medalla'), h('em', {}, 'Toca para abrirla')));
  return h('li', {}, h('div.challenge', { class: c.done ? 'done' : '', role: 'group', 'aria-label': c.done ? `${c.name}. Las tres medallas` : text },
    pips(c.medals, waiting), lastMedal(c), h('strong', {}, c.name), h('small', {}, c.about),
    c.done ? h('em', {}, 'Completo') : [h('span.reward-bar', { style: `--to:${c.have / c.goal}` }), h('b', {}, String(c.have), h('small', {}, ` de ${c.goal}`))]));
}));
