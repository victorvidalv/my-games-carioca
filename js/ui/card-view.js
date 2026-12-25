import { h } from './dom.js';
import { icon } from './icons.js';
import { cardImage } from './deck.js';
import { cardName, SUITS, rankLabel } from '../engine/cards.js';
import { posToRank, jokerSpots, jokerStands } from '../engine/melds.js';
import { getCharacter, headshot } from '../app/characters.js';

/** deck: el mazo, si no es el que está en uso. */
export const picture = (card, deck) => h('img', { src: cardImage(card, deck), alt: card ? cardName(card) : '', draggable: false });

/** Carta de la mano: se arrastra o se toca. */
export function handCard(card, { selected, fresh, useful = null, note = null }) {
  return h('div.item', { 'data-item': '' },
    h('button.card', {
      type: 'button', 'data-card': card.id, 'data-cid': card.id, 'data-drag': 'card', 'aria-label': note ? `${cardName(card)}, ${note.label}` : useful ? `${cardName(card)}, ${useful === 'now' ? 'calza en la mesa' : 'calzará en la mesa cuando puedas agregar'}` : cardName(card),
      'aria-pressed': String(selected), class: `${selected ? 'selected' : ''} ${fresh ? 'fresh' : ''}`,
    }, picture(card), note && h('span.stands-for', { 'aria-hidden': 'true' }, note.movable && icon('swap'), note.text), useful && h('span.fits-mark', { 'aria-hidden': 'true', class: useful }, icon('table'))));
}

/** Etiqueta del joker en armado: qué carta reemplaza y si se puede mover con un toque. */
export function jokerNote(type, cards, rules) {
  const as = jokerStands(type, cards);
  if (!as) return null;
  const text = rankLabel(as.rank) + (as.suit !== undefined ? SUITS[as.suit].symbol : '');
  const movable = jokerSpots(type, cards, rules).at.length > 1;
  return { text, movable, label: `vale ${text}${movable ? ', toca para cambiarlo de lugar' : ''}` };
}

/** Carta sobre la mesa; el comodín muestra a quién reemplaza. */
export function meldCards(meld) {
  return meld.cards.map((c, i) => {
    let tag = null;
    if (c.joker && meld.start) tag = rankLabel(posToRank(meld.start + i)) + (meld.suit !== undefined ? SUITS[meld.suit].symbol : '');
    else if (c.joker) tag = rankLabel(meld.rank);
    return h('div.laid', { 'data-cid': c.id }, picture(c), tag && h('span.stands-for', {}, tag));
  });
}

/** Ícono redondo de un rival. */
export function avatar(player) {
  const c = getCharacter(player.character);
  return c ? h('span.avatar', { style: `--c:${c.color}`, 'aria-hidden': 'true' }, h('img', { src: headshot(c.id), alt: '' })) : null;
}

/** Abanico tapado: una carta por cada carta que tiene el rival. */
export function backFan(count) {
  const mid = (count - 1) / 2, spread = Math.min(5, 46 / Math.max(count, 1));
  return h('div.fan-backs', { 'aria-hidden': 'true', style: `--n:${count}` }, Array.from({ length: count }, (_, i) => {
    const a = (i - mid) * spread;
    return h('div.back', { style: `--a:${a.toFixed(1)}deg;--y:${(a * a * .012).toFixed(1)}px` }, picture(null));
  }));
}
