// Naipe inglés dibujado en SVG. Cada carta se genera una vez y se guarda como data URI.
// J, Q, K y jokers llevan ilustración: van ya armados en img/cards (los hace tools/naipes.mjs con este mismo marco).
import { rankLabel, cardKey, colorOf, createDeck } from '../engine/cards.js';

export const RED = '#c3142d', BLACK = '#16161a';

// Pintas en una caja de 100×100
const SUIT = [
  '<path d="M50 3C76 33 96 46 96 65c0 13-10 20-20 20-9 0-17-5-21-13 1 12 5 19 13 25H32c8-6 12-13 13-25-4 8-12 13-21 13C14 85 4 78 4 65 4 46 24 33 50 3Z"/>',
  '<path d="M50 95C20 63 4 47 4 28 4 13 15 5 27 5c11 0 19 7 23 17C54 12 62 5 73 5c12 0 23 8 23 23 0 19-16 35-46 67Z"/>',
  '<path d="M50 4a22 22 0 0 1 18 35 22 22 0 1 1-13 32c1 12 5 20 13 26H32c8-6 12-14 13-26a22 22 0 1 1-13-32A22 22 0 0 1 50 4Z"/>',
  '<path d="M50 2c10 18 22 34 37 48-15 14-27 30-37 48C40 80 28 64 13 50 28 36 40 20 50 2Z"/>',
];
const ink = (suit) => (colorOf(suit) === 'red' ? RED : BLACK);
export const pip = (suit, x, y, size, flip) =>
  `<g fill="${ink(suit)}" transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${size / 100}) translate(-50 -50)">${SUIT[suit]}</g>`;

const L = 82, C = 125, R = 168;
const both = (...ys) => ys.flatMap((y) => [[L, y], [R, y]]);
const PIPS = {
  2: [[C, 0], [C, 1]],
  3: [[C, 0], [C, .5], [C, 1]],
  4: both(0, 1),
  5: [...both(0, 1), [C, .5]],
  6: both(0, .5, 1),
  7: [...both(0, .5, 1), [C, .25]],
  8: [...both(0, .5, 1), [C, .25], [C, .75]],
  9: [...both(0, 1 / 3, 2 / 3, 1), [C, .5]],
  10: [...both(0, 1 / 3, 2 / 3, 1), [C, 1 / 6], [C, 5 / 6]],
};

export const twoWay = (half) => `${half}<g transform="rotate(180 125 175)">${half}</g>`;

/** As de picas ornamentado, como manda la tradición. */
function aceOfSpades() {
  const spade = (size, paint) => `<g transform="translate(125 175) scale(${size / 100}) translate(-50 -50)" ${paint}>${SUIT[0]}</g>`;
  const leaf = '<path d="M125 166c-9-7-12-16-8-24 7 3 10 13 8 24Z"/>';
  return `${spade(168, `fill="${BLACK}"`)}${spade(144, 'fill="none" stroke="#fff" stroke-width="1.5"')}
    <g fill="#fff"><g transform="translate(0 9)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a} 125 170)">${leaf}</g>`).join('')}</g></g>
    <circle cx="125" cy="179" r="10" fill="${BLACK}" stroke="#fff" stroke-width="1.8"/><g fill="#fff" transform="translate(125 179) scale(.11) translate(-50 -50)">${SUIT[0]}</g>
    <g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M125 140v-16M125 130q-8-1-9-9M125 130q8-1 9-9M92 192q-13-2-13-14 8-1 10 6M158 192q13-2 13-14-8-1-10 6"/></g>`;
}

export const jokerCorner = () => `<g font-family="Georgia,'Times New Roman',serif" font-weight="700" fill="${RED}">${[...'JOKER'].map((ch, i) => `<text x="25" y="${48 + i * 27}" font-size="27" text-anchor="middle">${ch}</text>`).join('')}</g>`;

function back() {
  const c = '#a3172b', w = '#fffaf0';
  const petals = (n, d) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${i * 360 / n} 125 175)"/>`).join('');
  const corner = `<path d="M31 31h44c-3 26-18 41-44 44Z" fill="${c}" stroke="${w}" stroke-width="2.5"/><path d="M37 37l22 9-13 13Z" fill="${w}"/><path d="M38 64q17-6 26-26" fill="none" stroke="${w}" stroke-width="2"/>`;
  return `<defs><pattern id="p" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="translate(4 10)">
      <path d="M11 0L22 11 11 22 0 11Z" fill="none" stroke="${w}" stroke-width="1.7"/><g fill="${w}"><circle cx="11" cy="7.300" r="2.300"/><circle cx="11" cy="14.700" r="2.300"/><circle cx="7.300" cy="11" r="2.300"/><circle cx="14.700" cy="11" r="2.300"/><circle r="2.200"/><circle cx="22" r="2.200"/><circle cy="22" r="2.200"/><circle cx="22" cy="22" r="2.200"/></g></pattern></defs>
    <rect x="14" y="14" width="222" height="322" rx="9" fill="${c}"/>
    <rect x="21" y="21" width="208" height="308" rx="5" fill="none" stroke="${w}" stroke-width="1.6"/>
    <rect x="29" y="29" width="192" height="292" rx="3" fill="url(#p)" stroke="${w}" stroke-width="3"/>
    ${twoWay(`${corner}<g transform="translate(250 0) scale(-1 1)">${corner}</g>`)}
    <circle cx="125" cy="175" r="63" fill="${c}" stroke="${w}" stroke-width="3"/>
    <g fill="none" stroke="${w}" stroke-width="2">${petals(16, 'M113 121q12-16 24 0')}</g>
    <circle cx="125" cy="175" r="47" fill="${w}"/>
    <g fill="${c}">${petals(8, 'M125 173c-11-15-11-29 0-42 11 13 11 27 0 42Z')}</g>
    <circle cx="125" cy="175" r="13" fill="${w}" stroke="${c}" stroke-width="2.5"/>
    ${[0, 1, 2, 3].map((n) => `<g fill="${c}" transform="rotate(${n * 90} 125 175) translate(125 168.5) scale(.08) translate(-50 -50)">${SUIT[n]}</g>`).join('')}`;
}

export function corner(rank, suit) {
  const label = rankLabel(rank);
  return `<text x="${rank > 11 ? 26 : 28}" y="51" text-anchor="middle" font-size="${label === '10' ? 48 : rank > 11 ? 50 : 54}" ${label === '10' ? 'letter-spacing="-5"' : ''} font-weight="700" font-family="'Times New Roman',Times,serif" fill="${ink(suit)}">${label}</text>${pip(suit, 28, 74, 30)}`;
}

function faceArt({ rank, suit }) {
  const body = rank > 1 ? PIPS[rank].map(([x, y]) => pip(suit, x, 62 + y * 226, 50, y > .5)).join('')
    : suit === 0 ? aceOfSpades() : pip(suit, 125, 175, 108);
  return body + twoWay(corner(rank, suit));
}

export const cardSvg = (art) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350" width="250" height="350"><rect x="1" y="1" width="248" height="348" rx="15" fill="#fffefa" stroke="#b9b3a4" stroke-width="2"/>${art}</svg>`;

/** Un dibujo distinto para cada uno de los cuatro jokers del mazo. */
export const JOKERS = ['arlequina', 'carmesi', 'esmeralda', 'luna'];
const JOKER_IDS = createDeck().filter((c) => c.joker).map((c) => c.id);
const picture = (name) => `img/cards/${name}.webp`;
const pictureOf = (card) => (card.joker ? picture(`joker-${JOKERS[Math.max(0, JOKER_IDS.indexOf(card.id))]}`) : card.rank > 10 ? picture(`${rankLabel(card.rank)}${'shcd'[card.suit]}`) : null);

const cache = new Map();
const uri = (art) => 'data:image/svg+xml,' + encodeURIComponent(cardSvg(art));

/** Imagen de una carta; null = reverso. */
export function cardImage(card) {
  const ready = card && pictureOf(card);
  if (ready) return ready;
  const key = card ? cardKey(card) : 'back';
  if (!cache.has(key)) cache.set(key, uri(card ? faceArt(card) : back()));
  return cache.get(key);
}

/** Deja las ilustraciones cargadas desde el comienzo, para que ninguna carta aparezca en blanco. */
let kept = null;
export function preloadCards() {
  kept ??= createDeck().map(pictureOf).filter((src, i, all) => src && all.indexOf(src) === i).map((src) => {
    const img = Object.assign(new Image(), { src });
    img.decode().catch(() => {});
    return img;
  });
}
