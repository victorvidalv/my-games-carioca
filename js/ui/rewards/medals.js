// Los desafíos y sus medallas: cada uno muestra la última que se ganó, qué pide la que sigue y cuánto se lleva. La recién ganada espera en un regalo.
import { h } from '../dom.js';
import { giftArt, lastMedal } from './art.js';

/** La medalla que ya se tiene o, si no hay ninguna, la que se busca. */
const tier = ({ won, medals }) => h('span.tier', { class: won ? medals[won - 1].metal.id : '' }, `${won ? 'Tienes' : 'Va por'} ${medals[Math.max(won, 1) - 1].metal.name.toLowerCase()}`);

/** challenges: rewards/medals.js. waiting: las medallas por abrir, que van primero. onOpen(id): se tocó una. */
const gift = (c, waiting) => c.medals.some((m) => waiting.includes(m.id));
export const medalGrid = (challenges, waiting, onOpen) => h('ul.challenges', {}, challenges.toSorted((a, b) => gift(b, waiting) - gift(a, waiting)).map((c) => {
  const next = c.medals.find((m) => waiting.includes(m.id)), text = `${c.name}. ${c.about}. ${c.have} de ${c.goal}`;
  if (next) return h('li', {}, h('button.challenge.waiting', { type: 'button', 'aria-label': `${c.name}: medalla de ${next.metal.name.toLowerCase()} por abrir`, on: { click: () => onOpen(next.id) } },
    giftArt(), h('strong', {}, c.name), h('small', {}, 'Ganaste una medalla'), h('em', {}, 'Toca para abrirla')));
  return h('li', {}, h('div.challenge', { class: c.done ? 'done' : '', role: 'group', 'aria-label': c.done ? `${c.name}. Las tres medallas` : text },
    tier(c), lastMedal(c), h('strong', {}, c.name), h('small', {}, c.about),
    c.done ? h('em', {}, 'Completo') : h('b', {}, String(c.have), h('small', {}, ` de ${c.goal}`))));
}));
