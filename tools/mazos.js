// Arma las cartas ilustradas de los mazos especiales: ases, figuras, comodín y reverso, en img/decks/<mazo>/<carta>.webp.
//   node tools/mazos.js <carpeta de ilustraciones> [mazo…]
// La carpeta trae <mazo>/{K,Q,J}{0..3}.png (bustos con corte recto abajo; palo 0..3), joker, medal, spray y show, con fondo transparente. Necesita Playwright con Chromium.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cardKey } from '../js/engine/cards.js';
import { SUIT, twoWay } from '../js/ui/pips.js';
import { STYLES, styledCard, styledCorner, styledPip, styledText } from '../js/ui/deck-styles.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [dir, ...only] = process.argv.slice(2);
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const png = (id, name) => { const data = readFileSync(`${dir}/${id}/${name}.png`); return { href: `data:image/png;base64,${data.toString('base64')}`, w: data.readUInt32BE(16), h: data.readUInt32BE(20) }; };
/** Ilustración centrada en x, con la altura h; y es su borde de arriba, o el de abajo si base. */
const put = (art, x, y, h, base) => { const w = art.w / art.h * h; return `<image href="${art.href}" x="${x - w / 2}" y="${base ? y - h : y}" width="${w}" height="${h}"/>`; };

// Lo que va detrás de cada figura (media carta) y la franja que une las dos mitades
const HALO = {
  porcelana: '<circle cx="125" cy="112" r="68" fill="#dfe9fb"/><circle cx="125" cy="112" r="73" fill="none" stroke="#6f93df" stroke-width="1.500" stroke-dasharray="1 5" stroke-linecap="round"/>',
  austral: `<circle cx="125" cy="108" r="50" fill="#e6b04c"/><g fill="#e6b04c">${range(24, (i) => `<path d="M122.500 54h5l-1.500-15h-2Z" transform="rotate(${i * 15} 125 108)"/>`)}</g>`,
  gala: `<g fill="#ecd7a0">${range(17, (i) => `<path d="M125 175L121 60h8Z" transform="rotate(${(i - 8) * 11} 125 175) translate(0 14)"/>`)}</g>`,
  medianoche: `<radialGradient id="g"><stop offset="0" stop-color="#4650a8"/><stop offset="1" stop-color="#10153a" stop-opacity="0"/></radialGradient><circle cx="125" cy="108" r="86" fill="url(#g)"/>`,
};
const BAND = {
  porcelana: `<path d="M16 171h218v8H16Z" fill="#fbfdff"/><path d="M16 171h218M16 179h218" stroke="#2f5cc0" stroke-width="1.400"/><g fill="#2f5cc0">${range(21, (i) => `<circle cx="${25 + i * 10}" cy="175" r="1.700"/>`)}</g>`,
  austral: `<path d="M14 169h222v12H14Z" fill="#4a2a14"/><g fill="#e6b04c">${range(18, (i) => `<path d="M${19 + i * 12} 175l4-4 4 4-4 4Z"/>`)}</g>`,
  gala: '<path d="M14 172h222v6H14Z" fill="#12110f" stroke="#c79a45" stroke-width="1.600"/><path d="M125 164l11 11-11 11-11-11Z" fill="#c79a45" stroke="#12110f" stroke-width="1.500"/>',
  medianoche: '<path d="M12 175h226" stroke="#e8c36c" stroke-width="2.400"/><path d="M125 166q0 9 14 9-14 0-14 9 0-9-14-9 14 0 14-9Z" fill="#ffe6a0" stroke="#10153a" stroke-width="1"/>',
};

/** Media tela repetida para los reversos: [fondo, tinta, dibujo]. */
const BACK = {
  porcelana: ['#1f4aa8', '#fbfdff', `<pattern id="p" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="translate(17 13)"><path d="M0 0h36v36H0Z" fill="#fbfdff"/><g fill="none" stroke="#2f5cc0" stroke-width="1.800"><path d="M0 0h36v36H0Z"/><circle r="11"/><circle cx="36" r="11"/><circle cy="36" r="11"/><circle cx="36" cy="36" r="11"/></g>
    <g fill="#2f5cc0">${range(4, (i) => `<path d="M18 17c-6-5-6-11 0-15 6 4 6 10 0 15Z" transform="rotate(${i * 90} 18 18)"/>`)}</g><g fill="#7fa0e4">${range(4, (i) => `<path d="M18 17c-3-3-3-7 0-9 3 2 3 6 0 9Z" transform="rotate(${45 + i * 90} 18 18)"/>`)}</g><circle cx="18" cy="18" r="2.600" fill="#fbfdff" stroke="#2f5cc0"/></pattern>`],
  austral: ['#8f2c17', '#f4e4c4', `<pattern id="p" width="37" height="54" patternUnits="userSpaceOnUse" patternTransform="translate(14 13)"><path d="M0 0h37v54H0Z" fill="#a5341b"/><path d="M0 0h37v7H0ZM0 27h37v7H0Z" fill="#17452f"/><path d="M0 7h37v2H0ZM0 25h37v2H0ZM0 34h37v2H0ZM0 52h37v2H0Z" fill="#e6b04c"/>
    <path d="M16 10h5v4h5v6h-5v4h-5v-4h-5v-6h5Z" fill="#f4e4c4"/><path d="M0 38l9 6-9 6ZM37 38l-9 6 9 6ZM18.500 38l9 6-9 6-9-6Z" fill="#e6b04c"/><path d="M18.500 41l4.500 3-4.500 3-4.500-3Z" fill="#4a2a14"/></pattern>`],
  gala: ['#12110f', '#d4a94f', `<pattern id="p" width="37" height="37" patternUnits="userSpaceOnUse" patternTransform="translate(14 13)"><path d="M0 0h37v37H0Z" fill="#0b3f2f"/>${[[0, 37], [37, 37], [18.5, 18.5], [18.5, 55.5], [0, 0], [37, 0]].sort((a, b) => a[1] - b[1]).map(([x, y]) => `<g fill="#0b3f2f" stroke="#d4a94f" stroke-width="1.700">${[18.5, 13, 7.5].map((r) => `<path d="M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0Z"/>`).join('')}</g>`).join('')}</pattern>`],
  medianoche: ['#0c1030', '#e8c36c', `<pattern id="p" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="translate(15 21)"><path d="M0 0h44v44H0Z" fill="#171d4d"/><path d="M22 0L44 22 22 44 0 22Z" fill="none" stroke="#cda14a" stroke-width="1.300"/><path d="M22 11q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11Z" fill="#e8c36c"/><g fill="#8d95d6"><circle r="3"/><circle cx="44" r="3"/><circle cy="44" r="3"/><circle cx="44" cy="44" r="3"/></g></pattern>`],
};

function back(id) {
  const [ground, ink, pattern] = BACK[id], medal = png(id, 'medal'), { edge } = STYLES[id];
  const art = put(medal, 125, 107, 136), turned = `<clipPath id="u"><path d="M40 100h170v75H40Z"/></clipPath>${twoWay(`<g clip-path="url(#u)">${art}</g>`)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350" width="250" height="350"><defs>${pattern}</defs><rect x="1" y="1" width="248" height="348" rx="15" fill="${ink}" stroke="${edge}" stroke-width="2"/>
    <rect x="8" y="8" width="234" height="334" rx="10" fill="${ground}"/><rect x="14" y="13" width="222" height="324" rx="6" fill="url(#p)" stroke="${ink}" stroke-width="2.500"/>
    <circle cx="125" cy="175" r="80" fill="${ground}" stroke="${ink}" stroke-width="3"/><circle cx="125" cy="175" r="73" fill="${id === 'austral' ? '#f4e4c4' : ground}" stroke="${ink}" stroke-width="1.200"/>${id === 'medianoche' ? art : turned}</svg>`;
}

function court(id, rank, suit) {
  const figure = put(png(id, 'JQK'[rank - 11] + suit), 129, 175, 152, true), card = { rank, suit };
  return styledCard(id, twoWay(`<clipPath id="h"><path d="M12 12h226v163H12Z"/></clipPath><g clip-path="url(#h)">${HALO[id]}${figure}</g>`) + BAND[id], styledCorner(id, card));
}

/** As: la pinta grande entre dos ramas. El de picas es la carta de presentación del mazo. */
function ace(id, suit) {
  const spray = png(id, 'spray');
  const middle = suit === 0
    ? put(png(id, 'show'), 125, 94, 162) + twoWay(styledPip(id, 0, 125, 58, 46))
    : twoWay(put(spray, 125, 36, 74)) + styledPip(id, suit, 125, 175, 104);
  return styledCard(id, middle, styledCorner(id, { rank: 1, suit }));
}

function joker(id) {
  const { red } = STYLES[id], word = [...'JOKER'].map((c, i) => styledText(id, c, 27, 20 + i * 25, 19, red, { most: 22 })).join('');
  return styledCard(id, HALO[id].replace(/<svg/g, '').replace(/^/, '<g transform="translate(0 66)">').concat('</g>') + put(png(id, 'joker'), 128, 76, 198), word);
}

const browser = await chromium.launch(), page = await browser.newPage();
for (const id of only.length ? only : Object.keys(STYLES)) {
  const cards = { back: back(id), [cardKey({ joker: true })]: joker(id) };
  for (let suit = 0; suit < SUIT.length; suit++) for (const rank of [1, 11, 12, 13]) cards[cardKey({ rank, suit })] = rank === 1 ? ace(id, suit) : court(id, rank, suit);
  mkdirSync(`img/decks/${id}`, { recursive: true });
  let total = 0;
  for (const [name, svg] of Object.entries(cards)) {
    const out = await page.evaluate(async (svg) => {
      const img = new Image();
      img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      await img.decode();
      const draw = (from, w, h) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(from, 0, 0, w, h); return c; };
      return draw(draw(img, 750, 1050), 375, 525).toDataURL('image/webp', .76).split(',')[1];
    }, svg);
    const data = Buffer.from(out, 'base64');
    total += data.length;
    writeFileSync(`img/decks/${id}/${name}.webp`, data);
  }
  console.log(id, Object.keys(cards).length, 'cartas', Math.round(total / 1024), 'KB');
}
await browser.close();
