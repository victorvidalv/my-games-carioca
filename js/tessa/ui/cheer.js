// Tessa se asoma por el costado de la mesa, dice algo corto y se va. No recibe toques ni tapa la mano, los botones ni a los rivales.
import { h, $ } from '../../ui/dom.js';

export function hideCheer() { $('.cheer')?.remove(); }

/** Dónde no estorba: bajo el mazo, si hay lugar; en un teléfono de pie, al lado; acostado, abajo a la derecha, donde caen las últimas combinaciones. */
function spot() {
  const pile = $('.piles').getBoundingClientRect(), { right, bottom } = $('.middle').getBoundingClientRect(), under = bottom - pile.bottom, beside = innerWidth - pile.right;
  if (under >= 100 && pile.width >= 200) return [under >= 200 ? 'by-pile tall' : 'by-pile', `left:${pile.left}px;bottom:${innerHeight - bottom + 4}px;--tall:${Math.min(116, under - 8)}px;--wide:${pile.width}px`];
  if (pile.left > 90 && beside > 90) return ['by-side', `left:${pile.right + 4}px;top:${pile.top}px;width:${beside - 10}px;height:${pile.height}px`];
  return ['by-felt', `right:${innerWidth - right}px;bottom:${innerHeight - bottom}px`];
}

/** face: su imagen (tessa.js) · ms: cuánto se queda · from: desde dónde habla, si está lejos. */
export function showCheer({ text, face, ms, from = null }) {
  hideCheer();
  const [place, style] = spot(), el = h('aside.cheer', { role: 'status', class: `${place}${from ? ' far' : ''}`, style: `${style};--ms:${ms}ms` }, h('p', {}, from, text), h('img', { src: face, alt: 'Tessa' }));
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}
