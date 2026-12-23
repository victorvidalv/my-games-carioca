// Animaciones de cartas. La idea central: cada carta tiene identidad ([data-cid]);
// al repintar se compara dónde estaba y dónde quedó, y viaja sola entre ambos puntos.
import { h } from './dom.js';
import { cardImage } from './deck.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const off = () => calm.matches || document.hidden;
const EASE = 'cubic-bezier(.2,.8,.25,1)';

export function snapshot(root) {
  const map = new Map();
  for (const el of root.querySelectorAll('[data-cid]')) {
    const r = el.getBoundingClientRect();
    if (r.width) map.set(el.dataset.cid, r);
  }
  return map;
}

/** Lleva cada carta desde su posición anterior. origins manda sobre la foto previa. */
export function travel(root, before, origins, delays) {
  if (off()) return;
  const jobs = [];
  for (const el of root.querySelectorAll('[data-cid]')) {
    const id = Number(el.dataset.cid);
    const from = origins.get(id) ?? before.get(el.dataset.cid);
    if (!from) continue;
    const to = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
    if (Math.hypot(dx, dy) > 2) jobs.push({ el, dx, dy, k: Math.min(1.6, from.height / to.height), delay: delays.get(id) ?? 0 });
  }
  for (const { el, dx, dy, k, delay } of jobs) {
    const far = Math.hypot(dx, dy);
    const host = el.closest('[data-item]') ?? el;
    host.classList.add('travelling');
    const done = () => host.classList.remove('travelling');
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${k})` }, {}],
      { duration: Math.min(460, 190 + far * .35), delay, easing: EASE, fill: 'backwards' }).finished.then(done, done);
  }
}

/** Da vuelta una carta: parte por el reverso y muestra la cara. */
export function turnOver(img, delay = 60) {
  if (!img || off()) return;
  const face = img.src;
  img.src = cardImage(null);
  img.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: 120, delay, easing: 'ease-in' })
    .finished.catch(() => {}).then(() => {
      img.src = face;
      img.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 160, easing: 'ease-out' });
    });
}

/** Vuela una carta suelta entre dos rectángulos (robos de los rivales). */
export function fly(from, to, card, ms = 380) {
  if (!from || !to || off()) return Promise.resolve();
  const w = from.width;
  const el = h('img.flying', { src: cardImage(card), alt: '' });
  el.style.width = `${w}px`;
  document.body.append(el);
  const at = (r, k = 1, a = 0) => `translate(${r.left + r.width / 2 - w / 2}px, ${r.top + r.height / 2 - w * .7}px) rotate(${a}deg) scale(${k})`;
  return el.animate([{ transform: at(from) }, { transform: at(to, to.height / (w * 1.4), 6), opacity: 1, offset: .9 }, { transform: at(to, to.height / (w * 1.4), 6), opacity: 0 }],
    { duration: ms, easing: EASE }).finished.catch(() => {}).then(() => el.remove());
}

/** Reparto: los abanicos de los rivales se abren carta a carta. */
export function dealFans(cards, from, wait = 0) {
  if (off() || !from) return;
  cards.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    el.animate([{ translate: `${from.left - r.left}px ${from.top - r.top}px`, opacity: 0 }, { opacity: 1, offset: .2 }, { translate: '0 0' }],
      { duration: 380, delay: wait + (i % 12) * 45, easing: EASE, fill: 'backwards' });
  });
}

/** Barajar: las capas del mazo se abren y se cierran dos veces. */
export function shuffleDeck(pile, ms) {
  if (!pile || off()) return;
  [...pile.children].forEach((el, i) => {
    const x = (i % 2 ? 1 : -1) * 26;
    el.animate([{ translate: '0' }, { translate: `${x}%`, rotate: `${x / 6}deg` }, { translate: '0' }, { translate: `${-x * .7}%`, rotate: `${-x / 8}deg` }, { translate: '0' }], { duration: ms, easing: 'ease-in-out' });
  });
}
