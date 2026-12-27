// Los dibujos de los premios: la medalla, el regalo cerrado y un mazo.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { deckPair } from '../deck-shelf.js';

const svg = (text) => { const t = document.createElement('template'); t.innerHTML = text; return t.content.firstChild; };
// Borde ondulado, como el de las medallas de feria: 16 lóbulos.
const RIM = Array.from({ length: 32 }, (_, i) => { const a = i / 32 * 2 * Math.PI, r = i % 2 ? 27.500 : 31; return `${(50 + r * Math.sin(a)).toFixed(1)} ${(66 - r * Math.cos(a)).toFixed(1)}`; });
const BODY = `<svg viewBox="0 0 100 100" aria-hidden="true"><path class="tail" d="M27 2h20l10 38-17 8Z"/><path class="tail two" d="M73 2H53L43 40l17 8Z"/><path class="rim" d="M${RIM.join('L')}Z"/><circle class="face" cx="50" cy="66" r="23.500"/><path class="shine" d="M33 58a19 19 0 0 1 22-10"/></svg>`;

/** metal: 'bronce', 'plata' u 'oro'. name: el ícono del desafío. ahead: si todavía no se gana. */
export const medalArt = (metal, name, ahead = false) => h('span.medal-art', { class: `${metal} ${ahead ? 'ahead' : ''}`, 'aria-hidden': 'true' }, svg(BODY), icon(name));
/** La última medalla que se ganó en un desafío o, si no hay, la primera, apagada. */
export const lastMedal = ({ won, medals, icon: name }) => medalArt(medals[Math.max(won, 1) - 1].metal.id, name, !won);
/** La que sigue. */
export const nextMedal = ({ won, medals, icon: name }) => medalArt(medals[Math.min(won, medals.length - 1)].metal.id, name, true);

export const giftArt = () => h('span.gift-art', { 'aria-hidden': 'true' }, svg(`<svg viewBox="0 0 100 100"><g class="lid"><path class="bow" d="M50 26C40 6 20 8 24 20c2 6 14 7 26 6 12 1 24 0 26-6C80 8 60 6 50 26Z"/><rect class="top" x="12" y="26" width="76" height="18" rx="5"/><rect class="tape" x="43" y="26" width="14" height="18"/></g><rect class="box" x="18" y="44" width="64" height="46" rx="6"/><rect class="tape" x="43" y="44" width="14" height="46"/></svg>`));

export const deckArt = (id) => h('span.deck-art', { 'aria-hidden': 'true' }, deckPair(id));
