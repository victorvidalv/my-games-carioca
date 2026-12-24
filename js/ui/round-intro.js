// Apertura de ronda: letrero que explica qué toca, barajado a la vista y primera carta al pozo.
import { h, $ } from './dom.js';
import { picture, avatar } from './card-view.js';
import { GROUP_NAMES } from '../engine/rules.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const off = () => calm.matches || document.hidden;
const S = 0, H = 1, C = 2, D = 3;
const card = (rank, suit) => ({ rank, suit, joker: false });
const all = (suitOf) => Array.from({ length: 13 }, (_, i) => card(i + 1, suitOf(i)));

// Ejemplos distintos para que dos tríos no se vean iguales
const EXAMPLES = {
  trio: [7, 12, 3, 10].map((r) => [card(r, S), card(r, H), card(r, C)]),
  escala: [[4, H], [8, S], [2, D]].map(([from, suit]) => [0, 1, 2, 3].map((i) => card(from + i, suit))),
  sucia: [all((i) => [S, H, C, D][(i * 3 + (i >> 2)) % 4])],
  color: [all((i) => (i % 2 ? D : H))],
  real: [all(() => S)],
};
const jokers = (n) => (n ? (n === 1 ? 'Acepta 1 joker.' : `Acepta hasta ${n} jokers.`) : 'Sin jokers.');
const explain = (type, rules) => ({
  trio: `${rules.minTrio} cartas del mismo número`,
  escala: `${rules.minRun} cartas seguidas de la misma pinta`,
  sucia: `Del as al rey, de cualquier pinta. ${jokers(rules.fullJokers.sucia)}`,
  color: `Del as al rey, todas rojas o todas negras. ${jokers(rules.fullJokers.color)}`,
  real: `Del as al rey, todas de la misma pinta. ${jokers(rules.fullJokers.real)}`,
}[type]);

/** Espera una animación, con tope: si la app queda en segundo plano, la partida no se detiene. */
const ended = (a) => Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, a.effect.getComputedTiming().endTime + 300))]);

export function clearIntro() { document.querySelectorAll('.round-sign, .shuffle').forEach((el) => el.remove()); }

/** Letrero de ronda. Se cierra solo o al tocarlo. */
export function showRound({ round, number, total, rules, starter, dealer, me }, ms) {
  const seen = {};
  const groups = round.needs.map((type) => {
    const n = seen[type] = (seen[type] ?? -1) + 1;
    const cards = EXAMPLES[type][n % EXAMPLES[type].length];
    return h('div.example', { style: `--n:${cards.length}` }, h('div.example-cards', {}, cards.map((c) => picture(c))), h('b', {}, GROUP_NAMES[type]));
  });
  const el = h('div.round-sign', { role: 'status', style: `--ms:${ms}ms` },
    h('div.round-panel', {},
      h('p.round-count', {}, h('i', {}, '♠'), h('span', {}, `Ronda ${number} de ${total}`), h('i.red', {}, '♥')),
      h('h2', {}, round.name),
      h('div.examples', { class: round.needs.length > 2 ? 'many' : '' }, groups),
      h('div.meaning', {}, Object.keys(seen).map((t) => h('p', {}, h('b', {}, `${GROUP_NAMES[t]}: `), `${explain(t, rules)}${/\.$/.test(explain(t, rules)) ? '' : '.'}`)),
        round.needs.some((t) => t === 'trio' || t === 'escala') && h('p', {}, 'Un joker como máximo en cada una. Lo que sobre se agrega desde tu próximo turno.')),
      h('div.who-starts', {},
        h('span', {}, dealer === me ? 'Repartes tú' : `Reparte ${dealer.name}`),
        h('span.first', {}, starter === me ? null : avatar(starter), starter === me ? 'Comienzas tú' : `Comienza ${starter.name}`)),
      h('div.round-time', { 'aria-hidden': 'true' }, h('i')), h('small', {}, 'Toca para seguir')));
  return new Promise((done) => {
    let open = true;
    const close = () => {
      if (!open) return;
      open = false;
      clearTimeout(timer);
      el.classList.add('leaving');
      setTimeout(() => { el.remove(); done(); }, 260);
    };
    const timer = setTimeout(close, ms);
    el.addEventListener('click', close);
    document.body.append(el);
  });
}

/** Dos cortes con mezcla americana al centro de la mesa; después el mazo va a su lugar. */
export async function shuffleShow(to, onRiffle) {
  if (off() || !to) return;
  const area = $('.table').getBoundingClientRect(), w = to.width * 1.2, N = 18, MS = 1900;
  const deck = h('div.shuffle', { style: `width:${w}px;left:${area.left + area.width / 2 - w / 2}px;top:${area.top + area.height * .42 - w * .7}px` });
  const cards = Array.from({ length: N }, () => picture(null));
  deck.append(...cards);
  document.body.append(deck);
  const rest = (i) => `translate(0, ${-i * 1.1}px)`;
  cards.forEach((img, i) => {
    const side = i % 2 ? 1 : -1, frames = [{ transform: rest(i), offset: 0 }];
    for (const [k, start] of [0, .5].entries()) {
      const s = k ? -side : side; // en el segundo corte cambian de lado
      const apart = `translate(${s * 78}%, ${-i * .9}px) rotate(${s * 7}deg)`;
      const drop = start + .16 + (i / N) * .2;
      frames.push({ transform: rest(i), offset: start + .02 }, { transform: apart, offset: start + .12, easing: 'ease-in-out' }, { transform: apart, offset: drop },
        { transform: `translate(${s * 24}%, ${-i * 1.1 - 12}px) rotate(${s * 2}deg)`, offset: drop + .035 }, { transform: rest(i), offset: drop + .07 });
    }
    img.animate([...frames, { transform: rest(i), offset: 1 }], { duration: MS, fill: 'both' });
  });
  const cues = [.14, .64].map((x) => setTimeout(onRiffle, MS * x));
  await new Promise((r) => setTimeout(r, MS));
  cues.forEach(clearTimeout);
  if (!deck.isConnected) return;
  const at = deck.getBoundingClientRect();
  await ended(deck.animate([{ transform: 'none' }, { transform: `translate(${to.left - at.left}px, ${to.top - at.top}px) scale(${to.width / w})` }],
    { duration: 380, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' }));
  deck.remove();
}

/** La primera carta sale del mazo tapada, se da vuelta en el aire y cae al pozo. */
export async function flipToDiscard(from, to, first) {
  if (off() || !from || !to) return;
  const el = h('div.shuffle.flip', { style: `width:${from.width}px;left:${from.left}px;top:${from.top}px` }, picture(null), picture(first));
  document.body.append(el);
  const dx = to.left - from.left, dy = to.top - from.top;
  const at = (k, lift, turn, scale) => `perspective(1100px) translate(${dx * k}px, ${dy * k - lift}px) rotateY(${turn}deg) scale(${scale})`;
  await ended(el.animate([{ transform: at(0, 0, 0, 1) }, { transform: at(.12, 34, 0, 1.12), offset: .28 }, { transform: at(.62, 46, 100, 1.16), offset: .62 }, { transform: at(1, 0, 180, 1) }],
    { duration: 820, easing: 'ease-in-out', fill: 'forwards' }));
  el.remove();
}
