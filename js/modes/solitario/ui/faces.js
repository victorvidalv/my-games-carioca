// Las cartas en chico: en un teléfono una carta mide poco más que la yema del dedo, así que ahí llevan el número y la pinta bien grandes. En una pantalla más ancha se ven las del mazo elegido.
import { colorOf, keyToCard, rankLabel, SUITS } from '../../../engine/cards.js';
import { cardImage } from '../../../ui/deck.js';

const INK = { red: '#c4161f', black: '#17191f' };
const cache = new Map();
/** Desde este ancho, en px, la carta de siempre se lee bien. */
const SMALL = 86;

function plain(card) {
  const { rank, suit } = keyToCard(card), ink = INK[colorOf(suit)], label = rankLabel(rank), pip = SUITS[suit].symbol, font = 'font-family="Georgia,\'Times New Roman\',serif" font-weight="700"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350" width="250" height="350"><rect x="2" y="2" width="246" height="346" rx="22" fill="#fffefa" stroke="#a9a290" stroke-width="4"/>
    <g fill="${ink}"><text x="${label === '10' ? 12 : 20}" y="98" font-size="${label === '10' ? 104 : 112}" ${label === '10' ? 'letter-spacing="-12"' : ''} ${font}>${label}</text><text x="232" y="88" font-size="88" text-anchor="end" font-family="Georgia,serif">${pip}</text>
    <text x="125" y="300" font-size="${rank > 10 ? 190 : 220}" text-anchor="middle" ${rank > 10 ? font : 'font-family="Georgia,serif"'}>${rank > 10 ? label : pip}</text></g></svg>`;
}
/** La cara de una carta para ese ancho, o el reverso si es null. */
export function faceFor(card, width) {
  if (card === null || width >= SMALL) return cardImage(card === null ? null : keyToCard(card));
  if (!cache.has(card)) cache.set(card, 'data:image/svg+xml,' + encodeURIComponent(plain(card)));
  return cache.get(card);
}
