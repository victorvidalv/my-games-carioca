// Cómo se dice en pocas palabras lo que pasa en la mesa.
import { cardName, keyToCard, rankLabel, SUITS } from '../../engine/cards.js';
import { cardsOf, readMove } from './rules.js';

export const nameOf = (card) => cardName(keyToCard(card));
const short = (card) => { const { rank, suit } = keyToCard(card); return `${rankLabel(rank)}${SUITS[suit].symbol}`; };

/** Una jugada como consejo: «El 7♥ va sobre el 8♠». */
export function adviceOf(state, move) {
  const m = readMove(move);
  if (m.from === 'stock') return state.stock.length ? 'Saca del mazo' : 'Da vuelta el mazo';
  const [card] = cardsOf(state, m), top = m.to === 'col' && state.cols[m.into].up.at(-1);
  if (m.to === 'home') return `El ${short(card)} sube a su casa`;
  return `El ${short(card)}${m.count > 1 ? ', con las que lleva,' : ''} va ${top === undefined ? 'a la columna vacía' : `sobre el ${short(top)}`}${m.from === 'home' ? ', aunque baje de su casa' : ''}`;
}

export function clock(ms) {
  const s = Math.floor(ms / 1000), two = (n) => String(n).padStart(2, '0');
  return s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
export const spokenClock = (ms) => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return `${m ? `${m} ${m === 1 ? 'minuto' : 'minutos'} y ` : ''}${s % 60} segundos`; };
export const moves = (n) => `${n} ${n === 1 ? 'movimiento' : 'movimientos'}`;
