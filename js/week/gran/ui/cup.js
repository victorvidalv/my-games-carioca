// La copa del Gran Torneo: grande, para el centro del cuadro y la puerta, y chica, para el botón del inicio y las que ya se ganaron.
import { h } from '../../../ui/dom.js';

const BOWL = 'M30 14h60c0 34-6 58-30 62-24-4-30-28-30-62Z', EARS = 'M31 22H14c-2 22 8 34 24 36M89 22h17c2 22-8 34-24 36';
const body = (id) => `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#a86f14"/><stop offset=".28" stop-color="#ffe9a6"/><stop offset=".55" stop-color="#e3ac3a"/><stop offset="1" stop-color="#8f5b0c"/></linearGradient></defs>
  <path d="${EARS}" fill="none" stroke="#8f5b0c" stroke-width="9" stroke-linecap="round"/><path d="${EARS}" fill="none" stroke="#f4cd6a" stroke-width="5" stroke-linecap="round"/>
  <path d="M54 72h12l3 22H51Z" fill="url(#${id})"/><path d="${BOWL}" fill="url(#${id})" stroke="#7a4d0a" stroke-width="1.500"/><ellipse cx="60" cy="14" rx="30" ry="5.500" fill="#7a4d0a"/><ellipse cx="60" cy="13" rx="30" ry="5.500" fill="none" stroke="#fff0bd" stroke-width="2"/>
  <path d="M60 28l4.700 9.500 10.500 1.500-7.600 7.400 1.800 10.500L60 52l-9.400 4.900 1.800-10.500L44.800 39l10.500-1.500Z" fill="#fff7dc" stroke="#a86f14" stroke-width="1.200" stroke-linejoin="round"/>
  <path d="M38 22c0 18 3 32 10 41" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3.500" stroke-linecap="round"/>
  <path d="M42 94h36l3 9H39Z" fill="url(#${id})" stroke="#7a4d0a" stroke-width="1.500"/><rect x="32" y="103" width="56" height="13" rx="3" fill="#3a2113" stroke="#7a4d0a" stroke-width="1.500"/><rect x="47" y="106.500" width="26" height="6" rx="1.500" fill="#f4cd6a"/>`;
const drawing = (id) => `<svg viewBox="6 5 108 112" aria-hidden="true">${body(id)}</svg>`;

/** El dibujo del inicio. */
export const ICON = drawing('copa-inicio');
let made = 0; // cada una con su propio degradado: si se compartiera, al quitar una de la pantalla las demás quedarían sin color
export function cup(kind = '') {
  const el = h(`span.gran-cup${kind}`, { 'aria-hidden': 'true' });
  el.innerHTML = drawing(`copa-${made++}`);
  return el;
}

const SHELF = 6;
/** La vitrina de la puerta: la copa en juego y, abajo, las que ya ganó. */
export const trophyCase = (wins) => h('div.gran-case', {}, h('i.gran-rays'), cup('.big'),
  wins > 0 && h('div.gran-shelf', { role: 'img', 'aria-label': wins === 1 ? 'Una copa ganada' : `${wins} copas ganadas` }, Array.from({ length: Math.min(wins, SHELF) }, () => cup()), wins > SHELF && h('b', {}, `+${wins - SHELF}`)));
