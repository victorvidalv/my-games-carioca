// Los cuatro mazos especiales: variaciones del clásico. El dibujo, los números y las pintas son los mismos, en el mismo lugar;
// cambian el papel, las tintas, los colores de las figuras, un borde fino y el reverso.
import { INK } from './figures.js';

const PAPER = '#fffefa', EDGE = '#b9b3a4', PANEL = '#fffdf6';
const turn = (n, art) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 125 175)">${art}</g>`).join('');

// paper y edge: la carta y su canto; frame: la línea del borde; red y black: tintas de números y pintas;
// blue y gold: telas y adornos de las figuras; back: fondo y dibujo del reverso.
export const STYLES = {
  marfil: {
    paper: '#fbf3df', edge: '#c2ab7f', frame: '#b08d57', red: '#a3172c', black: '#2a1c14', blue: '#7a5230', gold: '#e2b765',
    back: { ground: '#7d2233', ink: '#fbf0d9', tile: [16, '<path d="M0 0L16 16M16 0L0 16" fill="none" stroke-width="1.200"/>'],
      seal: '<path d="M125 128c10 12 10 26 0 38-10-12-10-26 0-38Z"/>', petals: 8 },
  },
  indigo: {
    paper: '#fbfcff', edge: '#a3b1cd', frame: '#5b78b5', red: '#b81a30', black: '#142a5c', blue: '#2f61b0', gold: '#c6d3ea',
    back: { ground: '#1d3a78', ink: '#f4f7ff', tile: [24, '<g fill="none" stroke-width="1.300"><circle cx="12" cy="12" r="12"/><circle r="12"/><circle cx="24" r="12"/><circle cy="24" r="12"/><circle cx="24" cy="24" r="12"/></g>'],
      seal: '<path d="M125 126l9 40h-18Z"/>', petals: 12 },
  },
  esmeralda: {
    paper: '#fcfdf8', edge: '#9db8a6', frame: '#3f8a68', red: '#b8232b', black: '#0f3a2a', blue: '#1f7a55', gold: '#e6c25c',
    back: { ground: '#0f5a41', ink: '#f3e6bd', tile: [20, '<path d="M0 5L10 15 20 5M0 15L10 25 20 15M0-5L10 5 20-5" fill="none" stroke-width="1.500"/>'],
      seal: '<path d="M125 127l12 20-12 20-12-20Z"/>', petals: 6 },
  },
  onix: {
    paper: '#ffffff', edge: '#b99a55', frame: '#c39a3f', red: '#b01228', black: '#0c0c0e', blue: '#3d3d47', gold: '#dcae45',
    back: { ground: '#17171b', ink: '#dcb458', tile: [22, '<path d="M11 0L22 11 11 22 0 11Z" fill="none" stroke-width="1.200"/><path d="M11 7l4 4-4 4-4-4Z"/>'],
      seal: '<path d="M125 126q3 17 20 20-17 3-20 20-3-17-20-20 17-3 20-20Z"/>', petals: 4 },
  },
};

/** Pasa una carta clásica ya dibujada a los colores de un mazo. */
export function restyle(id, svg) {
  const s = STYLES[id];
  const swap = { [PAPER]: s.paper, [PANEL]: s.paper, [EDGE]: s.edge, [INK.red]: s.red, [INK.black]: s.black, [INK.blue]: s.blue, [INK.gold]: s.gold };
  return svg.replace(/#[0-9a-f]{6}/g, (c) => swap[c] ?? c);
}
export const frameOf = (id) => `<rect x="5.500" y="5.500" width="239" height="339" rx="11" fill="none" stroke="${STYLES[id].frame}" stroke-width="1.400"/>`;

/** Reverso: marco, trama fina y un sello al centro, como el clásico, cada uno con su dibujo. */
export function styledBack(id) {
  const { ground, ink, tile: [size, art], seal, petals } = STYLES[id].back;
  return `<defs><pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="translate(${125 % size} ${175 % size})"><g fill="${ink}" stroke="${ink}" stroke-width="0" opacity=".8">${art}</g></pattern></defs>
    <rect x="13" y="13" width="224" height="324" rx="9" fill="${ground}"/><rect x="20" y="20" width="210" height="310" rx="5" fill="none" stroke="${ink}" stroke-width="1.500"/>
    <rect x="27" y="27" width="196" height="296" rx="3" fill="url(#p)" stroke="${ink}" stroke-width="3"/>
    <circle cx="125" cy="175" r="62" fill="${ground}" stroke="${ink}" stroke-width="3"/><circle cx="125" cy="175" r="55" fill="none" stroke="${ink}" stroke-width="1.300"/>
    <g fill="${ink}">${turn(petals, seal)}</g><circle cx="125" cy="175" r="8" fill="${ground}" stroke="${ink}" stroke-width="2.500"/>`;
}
