// Los cuatro mazos especiales: variaciones del clásico. El dibujo, los números y las pintas son los mismos, en el mismo lugar;
// cambian el papel, las tintas, los colores y el fondo de las figuras, el borde, un anillo en los ases y el reverso.
import { INK } from './figures.js';

const PAPER = '#fffefa', EDGE = '#b9b3a4', PANEL = '#fffdf6';
const turn = (n, art) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 125 175)">${art}</g>`).join('');
/** Línea que sigue el canto de la carta, a esa distancia. */
const line = (inset, width, color) => `<rect x="${inset}" y="${inset}" width="${250 - 2 * inset}" height="${350 - 2 * inset}" rx="${Math.max(2, 16 - inset)}" fill="none" stroke="${color}" stroke-width="${width}"/>`;

// paper y edge: la carta y su canto; frame: el borde; ring: el anillo de los ases; panel: fondo de las figuras; red y black: tintas de números y pintas;
// blue y gold: telas y adornos de las figuras; back: margen, fondo y dibujo del reverso, y la forma de su sello.
export const STYLES = {
  marfil: {
    paper: '#f8e9c8', edge: '#b89a62', panel: '#efd6a2', ring: '#b07a3c', red: '#a1200f', black: '#3b1d10', blue: '#8a5426', gold: '#e3b04e',
    frame: line(4, 2.6, '#b07a3c') + line(8, 1, '#b07a3c'),
    back: { margin: '#f8e9c8', ground: '#7a1d2c', ink: '#f3dba6', tile: [18, '<path d="M0 0L18 18M18 0L0 18" fill="none" stroke-width="1.400"/>'],
      seat: '<circle cx="125" cy="175" r="62"/>', seal: '<path d="M125 124c11 13 11 28 0 42-11-14-11-29 0-42Z"/>', petals: 8 },
  },
  indigo: {
    paper: '#eaf1fd', edge: '#7f97c8', panel: '#cfdef7', ring: '#3f68b8', red: '#b3123a', black: '#12327f', blue: '#2f6fd0', gold: '#dbe5f6',
    frame: line(4.5, 4.4, '#2c55a6'),
    back: { margin: '#eaf1fd', ground: '#173a86', ink: '#dfe9fb', tile: [28, '<g fill="none" stroke-width="1.700"><circle cx="14" cy="14" r="14"/><circle r="14"/><circle cx="28" r="14"/><circle cy="28" r="14"/><circle cx="28" cy="28" r="14"/></g>'],
      seat: '<path d="M125 105L195 175 125 245 55 175Z"/>', seal: '<path d="M125 128l8 36h-16Z"/>', petals: 12 },
  },
  esmeralda: {
    paper: '#eaf5e6', edge: '#7fae8f', panel: '#cbe5cb', ring: '#2f8a62', red: '#b31a22', black: '#063c27', blue: '#1b8a5c', gold: '#e8c65a',
    frame: line(4, 2.6, '#1f7a55') + line(8.5, 1.6, '#d0a93f'),
    back: { margin: '#dcebc9', ground: '#0a5a40', ink: '#e9cd72', tile: [25, '<path d="M0 6L12.500 18.500 25 6M0 18.500L12.500 31 25 18.500M0-6.500L12.500 6 25-6.500" fill="none" stroke-width="2.200"/>'],
      seat: '<path d="M125 107l59 34v68l-59 34-59-34v-68Z"/>', seal: '<path d="M125 126l12 20-12 20-12-20Z"/>', petals: 6 },
  },
  onix: {
    paper: '#ffffff', edge: '#17171b', panel: '#f6e6b8', ring: '#c0932f', red: '#c0071f', black: '#050507', blue: '#33333d', gold: '#e0ad35',
    frame: line(4, 4.4, '#17171b') + line(8.5, 2, '#cf9f35'),
    back: { margin: '#d6a83f', ground: '#121216', ink: '#dcb050', tile: [26, '<path d="M13 0L26 13 13 26 0 13Z" fill="none" stroke-width="1.500"/><path d="M13 8l5 5-5 5-5-5Z"/>'],
      seat: '<rect x="73" y="123" width="104" height="104" rx="10"/>', seal: '<path d="M125 130q3 15 18 18-15 3-18 18-3-15-18-18 15-3 18-18Z"/>', petals: 4 },
  },
};

/** Pasa una carta clásica ya dibujada a los colores de un mazo. */
export function restyle(id, svg) {
  const s = STYLES[id];
  const swap = { [PAPER]: s.paper, [PANEL]: s.panel, [EDGE]: s.edge, [INK.red]: s.red, [INK.black]: s.black, [INK.blue]: s.blue, [INK.gold]: s.gold };
  return svg.replace(/#[0-9a-f]{6}/g, (c) => swap[c] ?? c);
}

/** Lo que se suma a la carta clásica, por debajo de números y pintas: el borde y, en los ases, un anillo. */
export const trimOf = (id, card) => `<g class="trim">${STYLES[id].frame}${card.rank === 1 ? `<circle cx="125" cy="175" r="95" fill="none" stroke="${STYLES[id].ring}" stroke-width="3"/><circle cx="125" cy="175" r="89.500" fill="none" stroke="${STYLES[id].ring}" stroke-width="1"/>` : ''}</g>`;

/** Reverso: marco, trama y un sello al centro, como el clásico, cada uno con su dibujo. */
export function styledBack(id) {
  const { margin, ground, ink, tile: [size, art], seat, seal, petals } = STYLES[id].back;
  return `<defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="translate(${125 % size} ${175 % size})"><g fill="${ink}" stroke="${ink}" stroke-width="0" opacity=".85">${art}</g></pattern></defs>
    <rect x="2" y="2" width="246" height="346" rx="14" fill="${margin}"/><rect x="12" y="12" width="226" height="326" rx="9" fill="${ground}"/><rect x="19" y="19" width="212" height="312" rx="5" fill="none" stroke="${ink}" stroke-width="1.600"/>
    <rect x="26" y="26" width="198" height="298" rx="3" fill="url(#p)" stroke="${ink}" stroke-width="3"/>
    <g fill="${ground}" stroke="${ink}" stroke-width="3.500">${seat}</g><g fill="none" stroke="${ink}" stroke-width="1.500" transform="translate(125 175) scale(.87) translate(-125 -175)">${seat}</g>
    <g fill="${ink}">${turn(petals, seal)}</g><circle cx="125" cy="175" r="8" fill="${ground}" stroke="${ink}" stroke-width="2.500"/>`;
}
