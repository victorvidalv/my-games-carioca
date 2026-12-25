// Los cuatro mazos especiales. Cada uno tiene su papel, sus tintas, sus números, sus pintas y sus adornos.
// Las cartas del 2 al 10 se dibujan aquí. Ases, figuras, comodín y reverso llevan ilustración: tools/mazos.js los arma con este mismo dibujo y los deja en img/decks/<mazo>.
import { rankLabel, colorOf } from '../engine/cards.js';
import { SUIT, PIPS, twoWay } from './pips.js';
import { GLYPHS } from './deck-glyphs.js';

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const star = (x, y, r, fill) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y} ${x} ${y} ${x} ${y + r} ${x} ${y} ${x - r} ${y} ${x} ${y} ${x} ${y - r}Z" fill="${fill}"/>`;

// paper: fondo; edge: borde; red y black: tintas; bold: grosor extra de los números finos;
// mark(palo, tinta): lo que cada pinta lleva dentro, en una caja de 100×100; trim: marco y adornos, bajo las pintas (media carta, se repite girada).
export const STYLES = {
  porcelana: {
    paper: '#fbfdff', edge: '#8fa8d6', red: '#d5382b', black: '#173a94', bold: 1.5,
    mark: (suit) => `<g fill="none" stroke="#fbfdff" stroke-width="4.500" stroke-linecap="round">${[
      '<path d="M50 24v44M50 44c-12 0-20 7-23 17M50 44c12 0 20 7 23 17"/>',
      '<path d="M50 34v42M50 54c-4-14-13-22-25-23M50 54c4-14 13-22 25-23"/>',
      '<path d="M50 18v14M25 62h12M75 62H63M50 46v22"/><circle cx="50" cy="55" r="5" fill="#fbfdff" stroke="none"/>',
      '<path d="M50 24v52M50 54c-3-8-9-12-17-13M50 54c3-8 9-12 17-13"/>',
    ][suit]}</g>`,
    trim: `<rect x="6" y="6" width="238" height="338" rx="10.500" fill="none" stroke="#2f5cc0" stroke-width="1.600"/><rect x="9.500" y="9.500" width="231" height="331" rx="8" fill="none" stroke="#2f5cc0" stroke-width=".7"/>
      <g fill="none" stroke="#2f5cc0" stroke-width="2" stroke-linecap="round"><path d="M240 58c-13-2-19-12-14-20 5-7 14-3 12 4M192 10c2 13 12 19 20 14 7-5 3-14-4-12M236 14c-10 2-18 10-20 20"/></g>
      <g fill="#6f93df"><path d="M219 31c-9-2-13-8-12-16 8 0 13 5 12 16ZM219 31c2 9 8 13 16 12 0-8-5-13-16-12Z"/></g><circle cx="219" cy="31" r="3.600" fill="#2f5cc0"/>`,
  },
  austral: {
    paper: '#f4e4c4', edge: '#a98656', red: '#b5341a', black: '#17452f', bold: 0,
    mark: (suit) => `<g fill="none" stroke="#f4e4c4" stroke-width="4.500">${[
      '<path d="M50 30L62 46 50 62 38 46ZM22 66l9-12M78 66l-9-12"/>',
      '<path d="M50 34L62 48 50 64 38 48ZM18 34l10-13M82 34L72 21"/>',
      '<path d="M50 40L60 52 50 64 40 52ZM50 12v14M16 58h14M84 58H70"/>',
      '<path d="M50 32L63 50 50 68 37 50Z"/>',
    ][suit]}</g>`,
    // Guarda tejida arriba y abajo, y greca escalonada en las esquinas sin número
    trim: `<rect x="6" y="6" width="238" height="338" rx="10.500" fill="none" stroke="#8a5a2c" stroke-width="2"/>
      <g fill="#b5341a"><path d="M62 9h122v5H62Z"/></g><g fill="#17452f">${range(12, (i) => `<path d="M${63 + i * 10} 24l5-8 5 8Z"/>`)}</g>
      <path d="M241 9v54h-7v-9h-9v-9h-9v-9h-9v-9h-9v-9h-9V9Z" fill="#17452f"/><path d="M241 9v36h-7v-7h-8v-7h-8v-7h-8V9Z" fill="#c98a2b"/><path d="M241 9v18h-8v-8h-8V9Z" fill="#b5341a"/>`,
  },
  gala: {
    paper: '#fcf6e6', edge: '#b48a37', red: '#a90f28', black: '#12110f', bold: 5,
    // Media pinta a la sombra y un filo dorado, como un esmalte
    mark: (suit) => `<g transform="translate(50 50) scale(.72) translate(-50 -50)" fill="none" stroke="#dcb45c" stroke-width="5.500">${SUIT[suit]}</g><path d="M50 26v46" stroke="#dcb45c" stroke-width="4"/>`,
    trim: `<g fill="none" stroke="#b48a37"><rect x="6" y="6" width="238" height="338" rx="10.500" stroke-width="2.200"/><rect x="9.500" y="9.500" width="231" height="331" rx="7.500" stroke-width=".8"/></g>
      <g transform="translate(240 10)"><path d="M0 0h-46a46 46 0 0 0 46 46Z" fill="#12110f"/>${range(5, (i) => `<path d="M0 0L-44 0A44 44 0 0 0 -43 9Z" fill="${i % 2 ? '#0d5a41' : '#c79a45'}" transform="rotate(${-i * 18 - 3})"/>`)}<path d="M0 0h-15a15 15 0 0 0 15 15Z" fill="#12110f" stroke="#dcb45c" stroke-width="2"/></g>`,
  },
  medianoche: {
    paper: '#10153a', edge: '#cda14a', red: '#ff7f74', black: '#eef0ff', bold: 1.5,
    mark: (suit) => star(50, [54, 46, 54, 50][suit], 24, '#10153a'),
    trim: `<rect x="6.500" y="6.500" width="237" height="337" rx="10" fill="none" stroke="#cda14a" stroke-width="1.800"/>
      <path d="M241 60c-8-26-24-42-50-51" fill="none" stroke="#cda14a" stroke-width="1.400"/><path d="M237 17a10.500 10.500 0 1 0 0 19 13 13 0 0 1 0-19Z" fill="#e8c36c"/>${star(203, 20, 6, '#e8c36c')}${star(233, 47, 6, '#e8c36c')}
      <g fill="#8d95d6">${[[60, 22], [104, 17], [150, 23], [181, 16], [20, 120], [17, 150], [232, 92], [236, 128], [229, 160], [53, 104], [110, 108], [196, 116]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.1 : 1.7}"/>`).join('')}</g>`,
  },
};

const inkOf = (style, suit) => (colorOf(suit) === 'red' ? style.red : style.black);
/** Pinta centrada en x, y. plain: sin el detalle de adentro, para las chicas. */
export const styledPip = (id, suit, x, y, size, { flip = false, plain = false } = {}) => {
  const s = STYLES[id];
  return `<g transform="translate(${x} ${y})${flip ? ' rotate(180)' : ''} scale(${size / 100}) translate(-50 -50)"><g fill="${inkOf(s, suit)}">${SUIT[suit]}</g>${plain ? '' : s.mark(suit)}</g>`;
};

/** Texto centrado en x con la letra del mazo; cap: alto de la mayúscula. */
export function styledText(id, text, x, y, cap, fill, { most = Infinity, gap = 4 } = {}) {
  const chars = [...text].map((c) => GLYPHS[id][c]), wide = chars.reduce((n, [w]) => n + w + gap, -gap);
  const sy = cap / 100, sx = Math.min(sy, most / wide);
  let at = 0;
  const art = chars.map(([w, d]) => { const p = `<path transform="translate(${at} 0)" d="${d}"/>`; at += w + gap; return p; }).join('');
  const { bold } = STYLES[id];
  return `<g transform="translate(${(x - wide * sx / 2).toFixed(1)} ${y}) scale(${sx.toFixed(4)} ${sy})" fill="${fill}"${bold ? ` stroke="${fill}" stroke-width="${bold}"` : ''}>${art}</g>`;
}

/** Número y pinta de la esquina, en el mismo lugar que el mazo clásico: es lo que se ve con la mano llena. */
export const styledCorner = (id, { rank, suit }) =>
  styledText(id, rankLabel(rank), 30.5, 16, 37, inkOf(STYLES[id], suit), { most: 37, gap: rank === 10 ? 2 : 4 }) + styledPip(id, suit, 30, 75, 31, { plain: true });

/** La carta completa: papel, adornos, lo del centro y las esquinas. */
export function styledCard(id, middle, corner) {
  const { paper, edge, trim } = STYLES[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350" width="250" height="350"><rect x="1" y="1" width="248" height="348" rx="15" fill="${paper}" stroke="${edge}" stroke-width="2"/>${twoWay(trim)}${middle}${twoWay(corner)}</svg>`;
}

/** Cartas del 2 al 10. */
export const styledNumber = (id, card) =>
  styledCard(id, PIPS[card.rank].map(([x, y]) => styledPip(id, card.suit, x, 64 + y * 222, 48, { flip: y > .5 })).join(''), styledCorner(id, card));
