// Apertura de ronda: letrero con lo que toca, barajado a la vista y primera carta al pozo.
import { h, $ } from './dom.js';
import { picture } from './card-view.js';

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

/** Espera una animación, con tope: si la app queda en segundo plano, la partida no se detiene. */
const ended = (a) => Promise.race([a.finished.catch(() => {}), new Promise((r) => setTimeout(r, a.effect.getComputedTiming().endTime + 300))]);

export function clearIntro() { document.querySelectorAll('.round-sign, .shuffle').forEach((el) => el.remove()); }

/** Letrero de ronda: sólo lo que toca. label: en qué va la partida. art: un dibujo en vez del ejemplo. Sigue solo cuando el botón se llena, o al tocarlo. */
export function showRound({ round, label, art }, ms) {
  const seen = {};
  const groups = round.needs.map((type) => {
    const n = seen[type] = (seen[type] ?? -1) + 1;
    return h('div.example', { style: `--n:${EXAMPLES[type][0].length}` }, EXAMPLES[type][n % EXAMPLES[type].length].map((c, i, all) => {
      const img = picture(c);
      img.style.setProperty('--k', i - (all.length - 1) / 2);
      return img;
    }));
  });
  const go = h('button.go-on', { type: 'button' }, h('i', { 'aria-hidden': 'true' }), h('span', {}, 'Continuar'));
  const el = h('div.round-sign', { style: `--ms:${ms}ms` },
    h('div.round-panel', {},
      h('p.round-count', {}, label),
      h('h2', { role: 'status' }, round.name),
      art ?? h('div.examples', { class: round.needs.length > 2 ? 'many' : '', 'aria-hidden': 'true' }, groups),
      go));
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
    go.focus({ preventScroll: true });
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
