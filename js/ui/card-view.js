import { h } from './dom.js';
import { cardImage } from './deck.js';
import { cardName, SUITS, rankLabel } from '../engine/cards.js';
import { posToRank } from '../engine/melds.js';
import { getCharacter, headshot } from '../app/characters.js';

export const picture = (card) => h('img', { src: cardImage(card), alt: card ? cardName(card) : '', draggable: false });

/** Carta de la mano: se arrastra o se toca. */
export function handCard(card, { selected, fresh }) {
  return h('div.item', { 'data-item': '' },
    h('button.card', {
      type: 'button', 'data-card': card.id, 'data-cid': card.id, 'data-drag': 'card', 'aria-label': cardName(card),
      'aria-pressed': String(selected), class: `${selected ? 'selected' : ''} ${fresh ? 'fresh' : ''}`,
    }, picture(card)));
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
