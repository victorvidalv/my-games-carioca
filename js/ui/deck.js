// Naipe inglés dibujado en SVG. Cada carta se genera una vez y se guarda como data URI.
import { rankLabel, cardKey, colorOf } from '../engine/cards.js';

const RED = '#c3142d', BLACK = '#16161a', GOLD = '#f3c13a', BLUE = '#1d4a94', SKIN = '#fbe3c8', LINE = '#1b1b22';

// Pintas en una caja de 100×100
const SUIT = [
  '<path d="M50 3C76 33 96 46 96 65c0 13-10 20-20 20-9 0-17-5-21-13 1 12 5 19 13 25H32c8-6 12-13 13-25-4 8-12 13-21 13C14 85 4 78 4 65 4 46 24 33 50 3Z"/>',
  '<path d="M50 95C20 63 4 47 4 28 4 13 15 5 27 5c11 0 19 7 23 17C54 12 62 5 73 5c12 0 23 8 23 23 0 19-16 35-46 67Z"/>',
  '<path d="M50 4a22 22 0 0 1 18 35 22 22 0 1 1-13 32c1 12 5 20 13 26H32c8-6 12-14 13-26a22 22 0 1 1-13-32A22 22 0 0 1 50 4Z"/>',
  '<path d="M50 2c10 18 22 34 37 48-15 14-27 30-37 48C40 80 28 64 13 50 28 36 40 20 50 2Z"/>',
];
const ink = (suit) => (colorOf(suit) === 'red' ? RED : BLACK);
const pip = (suit, x, y, size, flip) =>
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

const twoWay = (half) => `${half}<g transform="rotate(180 125 175)">${half}</g>`;

function face(eyes = '') {
  return `<path d="M101 82h48v24c0 16-12 26-24 26s-24-10-24-26Z" fill="${SKIN}"/>
  <path d="M106 93q6-4 12 0M132 93q6-4 12 0" fill="none"/>
  <path d="M107 99q5-4 10 0-5 3-10 0ZM133 99q5-4 10 0-5 3-10 0Z" fill="#fff" stroke-width="1.2"/>
  <circle cx="112" cy="99" r="1.8" fill="${LINE}"/><circle cx="138" cy="99" r="1.8" fill="${LINE}"/>
  <path d="M126 96l-3 13h5" fill="none"/>${eyes}`;
}

function court(rank, suit) {
  const warm = colorOf(suit) === 'red';
  const A = warm ? RED : BLUE, B = warm ? BLUE : RED;
  const hair = warm ? GOLD : '#fff';
  const dots = (list, fill) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${fill}" stroke-width="1"/>`).join('');

  const robe = `
    <path d="M47 176v-26c10-18 32-26 54-28l24 20 24-20c22 2 44 10 54 28v26Z" fill="${A}"/>
    <path d="M47 176v-26c6-10 14-16 24-20l22 46ZM203 176v-26c-6-10-14-16-24-20l-22 46Z" fill="${B}"/>
    <path d="M71 130l9-3 24 49H93ZM179 130l-9-3-24 49h11Z" fill="${GOLD}"/>
    <path d="M55 176l10-34M66 176l6-22M195 176l-10-34M184 176l-6-22" stroke="${GOLD}" fill="none" stroke-width="2.5"/>
    <path d="M101 122l24 20 24-20 6 8-24 46h-12L95 130Z" fill="${GOLD}"/>
    <path d="M108 134l17 14 17-14-13 42h-8Z" fill="#fff"/>
    ${dots([[125, 156], [125, 167]], B)}${dots([[104, 137], [111, 151], [146, 137], [139, 151]], A)}`;

  let head, prop;
  if (rank === 13) {
    head = `<path d="M100 82c-15 4-18 22-10 34 4 5 10 2 9-4ZM150 82c15 4 18 22 10 34-4 5-10 2-9-4Z" fill="${hair}"/>
      ${face()}
      <path d="M101 100c4 10 14 10 24 9 10 1 20 1 24-9 2 24-10 42-24 46-14-4-26-22-24-46Z" fill="${hair}"/>
      <path d="M111 118q4 14 10 20M139 118q-4 14-10 20M125 124v16" fill="none"/>
      <path d="M118 115q7 5 14 0" stroke="${RED}" stroke-width="3" fill="none"/>
      <path d="M98 78l-9-30 17 13 7-17 12 15 12-15 7 17 17-13-9 30Z" fill="${GOLD}"/>
      <path d="M97 74h56v9H97Z" fill="${A}"/>${dots([[108, 78.5], [125, 78.5], [142, 78.5]], '#fff')}
      ${dots([[89, 47], [113, 43], [137, 43], [161, 47]], B)}`;
    prop = `<path d="M181 50l6-9 6 9v78h-12Z" fill="#e6ebf2"/><path d="M187 50v76" fill="none"/>
      <path d="M171 128h32v7h-32Z" fill="${GOLD}"/><path d="M183 135h8v20h-8Z" fill="${B}"/>
      <path d="M176 139h20q4 5 0 11h-20q-5-5 0-11Z" fill="${SKIN}"/><path d="M178 144h16" fill="none"/>`;
  } else if (rank === 12) {
    head = `<path d="M99 76c-20 12-21 42-13 58 8 5 17 0 17-8l-2-44ZM151 76c20 12 21 42 13 58-8 5-17 0-17-8l2-44Z" fill="${hair}"/>
      <path d="M94 90q-5 18 0 38M156 90q5 18 0 38" fill="none"/>
      ${face()}
      <path d="M119 118q3-3 6-1 3-2 6 1-6 6-12 0Z" fill="${RED}" stroke-width="1"/>
      <circle cx="108" cy="111" r="3.5" fill="#f3a79b" stroke="none"/><circle cx="142" cy="111" r="3.5" fill="#f3a79b" stroke="none"/>
      <path d="M101 88q4-10 24-10t24 10l2-14H99Z" fill="${hair}"/>
      <path d="M100 76l-5-20 14 9 5-14 11 12 11-12 5 14 14-9-5 20q-25-8-50 0Z" fill="${GOLD}"/>
      ${dots([[95, 55], [114, 50], [136, 50], [155, 55]], A)}`;
    prop = `<path d="M185 152q5-30 0-52" fill="none" stroke="#2c7a45" stroke-width="4"/>
      <path d="M186 124q12-12 15 0-8 8-15 0Z" fill="#2c7a45" stroke-width="1.2"/>
      ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="185" cy="80" rx="7.5" ry="11" fill="${B}" transform="rotate(${a} 185 91)"/>`).join('')}
      <circle cx="185" cy="91" r="6" fill="${GOLD}"/>
      <path d="M174 139h20q4 5 0 11h-20q-5-5 0-11Z" fill="${SKIN}"/><path d="M177 144h15" fill="none"/>`;
  } else {
    head = `<path d="M99 80c-13 8-14 30-9 42 5 6 13 3 13-4V82ZM151 80c13 8 14 30 9 42-5 6-13 3-13-4V82Z" fill="${hair}"/>
      <path d="M95 92v24M155 92v24" fill="none"/>
      ${face()}
      <path d="M118 118q7 4 14 0" stroke="${RED}" stroke-width="2.6" fill="none"/>
      <path d="M93 80c-3-18 10-32 32-32s36 12 33 32q-33-9-65 0Z" fill="${A}"/>
      <path d="M92 80q33-10 66 0l1-9q-34-10-68 0Z" fill="${GOLD}"/>
      <path d="M148 58c8-16 20-16 24-10-3 9-12 14-22 16Z" fill="${B}"/><path d="M150 61q10-3 18-11" fill="none"/>`;
    prop = `<path d="M184 48h6v112h-6Z" fill="${GOLD}"/>
      <path d="M187 40l7 14-7 9-7-9Z" fill="#e6ebf2"/>
      <path d="M190 64q14 0 12 20-6-7-12-6ZM184 64q-14 0-12 20 6-7 12-6Z" fill="${B}"/>
      <path d="M176 139h20q4 5 0 11h-20q-5-5 0-11Z" fill="${SKIN}"/><path d="M178 144h16" fill="none"/>`;
  }
  const half = `<g clip-path="url(#h)" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${robe}${head}${prop}</g>${pip(suit, 68, 62, 30)}`;
  return `<clipPath id="h"><path d="M47 34h156v141H47Z"/></clipPath>
    <rect x="47" y="34" width="156" height="282" fill="#fffdf6"/>
    ${twoWay(half)}
    <path d="M47 175h156" stroke="${LINE}" stroke-width="2"/>
    <rect x="47" y="34" width="156" height="282" fill="none" stroke="${BLUE}" stroke-width="2.2"/>`;
}

function joker() {
  const word = [...'JOKER'].map((ch, i) => `<text x="25" y="${48 + i * 27}" font-size="27" text-anchor="middle">${ch}</text>`).join('');
  const corner = `<g font-family="Georgia,'Times New Roman',serif" font-weight="700" fill="${RED}">${word}</g>`;
  const bell = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${GOLD}"/><path d="M${x - 5} ${y + 2}h10" fill="none"/>`;
  return `${twoWay(corner)}
  <g stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 6)">
    <path d="M72 262c4-42 24-62 53-62s49 20 53 62Z" fill="${BLUE}"/><path d="M125 200c29 0 49 20 53 62h-53Z" fill="${RED}"/>
    <path d="M78 206l19 34 14-26 14 32 14-32 14 26 19-34-47-14Z" fill="${GOLD}"/>
    ${bell(97, 243)}${bell(125, 249)}${bell(153, 243)}
    <path d="M92 134h66v36c0 24-16 40-33 40s-33-16-33-40Z" fill="${SKIN}"/>
    <path d="M100 152q8-7 16 0M134 152q8-7 16 0" fill="none"/>
    <circle cx="108" cy="160" r="3.2" fill="${LINE}"/><circle cx="142" cy="160" r="3.2" fill="${LINE}"/>
    <circle cx="125" cy="172" r="6" fill="${RED}"/><path d="M106 183q19 20 38 0-19 7-38 0Z" fill="${RED}"/>
    <path d="M90 142C84 104 64 98 46 122c4-46 48-60 74-22l5 40Z" fill="${RED}"/>
    <path d="M160 142c6-38 26-44 44-20-4-46-48-60-74-22l-5 40Z" fill="${BLUE}"/>
    <path d="M98 140c0-40 10-62 27-86 17 24 27 46 27 86Z" fill="${GOLD}"/>
    <path d="M88 136h74v12H88Z" fill="#fff"/>
    ${bell(46, 126)}${bell(204, 126)}${bell(125, 50)}
  </g>`;
}

function back() {
  const c = '#a5182c';
  return `<defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="translate(5 15)">
      <path d="M10 0L20 10 10 20 0 10Z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="10" cy="10" r="2.6" fill="#fff"/><circle r="2" fill="#fff"/><circle cx="20" r="2" fill="#fff"/><circle cy="20" r="2" fill="#fff"/><circle cx="20" cy="20" r="2" fill="#fff"/></pattern></defs>
    <rect x="15" y="15" width="220" height="320" rx="9" fill="${c}"/>
    <rect x="25" y="25" width="200" height="300" rx="4" fill="url(#p)" stroke="#fff" stroke-width="3"/>
    <g fill="${c}" stroke="#fff" stroke-width="3"><circle cx="125" cy="175" r="52"/><circle cx="125" cy="175" r="42" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/></g>
    ${[0, 1, 2, 3].map((s) => `<g fill="#fff" transform="rotate(${s * 90} 125 175) translate(125 155) scale(.24) translate(-50 -50)">${SUIT[s]}</g>`).join('')}`;
}

function faceArt(card) {
  if (card.joker) return joker();
  const { rank, suit } = card;
  const label = rankLabel(rank);
  const corner = `<text x="28" y="51" text-anchor="middle" font-size="${label === '10' ? 48 : 54}" ${label === '10' ? 'letter-spacing="-5"' : ''} font-weight="700" font-family="'Times New Roman',Times,serif" fill="${ink(suit)}">${label}</text>${pip(suit, 28, 74, 30)}`;
  let body;
  if (rank === 1) body = pip(suit, 125, 175, suit === 0 ? 150 : 96) + (suit === 0 ? '<circle cx="125" cy="172" r="17" fill="none" stroke="#fff" stroke-width="2.5"/><g fill="#fff" transform="translate(125 172) scale(.18) translate(-50 -50)">' + SUIT[0] + '</g>' : '');
  else if (rank > 10) body = court(rank, suit);
  else body = PIPS[rank].map(([x, y]) => pip(suit, x, 62 + y * 226, 46, y > .5)).join('');
  return body + twoWay(corner);
}

const cache = new Map();
const uri = (art) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350" width="250" height="350"><rect x="1" y="1" width="248" height="348" rx="15" fill="#fffefa" stroke="#b9b3a4" stroke-width="2"/>${art}</svg>`);

/** Imagen de una carta; null = reverso. */
export function cardImage(card) {
  const key = card ? cardKey(card) : 'back';
  if (!cache.has(key)) cache.set(key, uri(card ? faceArt(card) : back()));
  return cache.get(key);
}
