// La rueda, dibujada: ocho casillas con lo que toca en cada una. Las que ya salieron quedan apagadas, con la cara de quien cerró esa ronda.
import { h } from '../../../ui/dom.js';
import { avatar } from '../../../ui/card-view.js';
import { icon } from '../../../ui/icons.js';
import { SLICES } from '../rules.js';

const R = 200, RIM = 14, STEP = 360 / SLICES.length;
// Un color por casilla: los paños de los modos, más vivos.
const COLORS = ['#1f7a55', '#a63d4a', '#28518f', '#8a5a2b', '#5b3b8c', '#0f6d7f', '#9c4a21', '#7a2f63'];
/** Lo que dice cada una, en dos líneas: { big: lo grande, small }, o two: las dos iguales. */
const WORDS = {
  '2t': { big: '2', small: 'tríos' }, '3t': { big: '3', small: 'tríos' }, '4t': { big: '4', small: 'tríos' }, '2e': { big: '2', small: 'escalas' },
  '1t1e': { two: ['1 trío', '1 escala'] }, '2t1e': { two: ['2 tríos', '1 escala'] }, '1t2e': { two: ['1 trío', '2 escalas'] }, sucia: { two: ['Escala', 'sucia'] },
};
const at = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(R + r * Math.cos(a)).toFixed(1)} ${(R + r * Math.sin(a)).toFixed(1)}`; };

/** Cuánto hay que girar la rueda para que esa casilla quede arriba. */
export const angleOf = (id) => -SLICES.indexOf(id) * STEP;
export { STEP };

/** spent: las que ya salieron (rules.js); players: para las caras. */
export function wheel(spent = {}, players = []) {
  const inner = R - RIM, slices = SLICES.map((id, i) => {
    const from = i * STEP - STEP / 2, { big, small, two } = WORDS[id];
    const text = two ? `<text y="58" class="two">${two[0]}</text><text y="82" class="two">${two[1]}</text>` : `<text y="70" class="big">${big}</text><text y="94" class="word">${small}</text>`;
    return `<g class="slice${Object.hasOwn(spent, id) ? ' spent' : ''}" data-slice="${id}"><path fill="${COLORS[i]}" d="M${R} ${R}L${at(from, inner)}A${inner} ${inner} 0 0 1 ${at(from + STEP, inner)}Z"/><g transform="rotate(${i * STEP} ${R} ${R}) translate(${R} 0)">${text}</g></g>`;
  });
  const pegs = SLICES.map((_, i) => { const [x, y] = at(i * STEP - STEP / 2, R - RIM / 2).split(' '); return `<circle class="peg" cx="${x}" cy="${y}" r="4.500"/>`; });
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 ${2 * R} ${2 * R}" aria-hidden="true"><circle class="rim" cx="${R}" cy="${R}" r="${R - 1}"/><circle class="back" cx="${R}" cy="${R}" r="${inner}"/>${slices.join('')}${pegs.join('')}</svg>`;
  const faces = Object.entries(spent).map(([id, p]) => h('span.closer-face', { style: `--a:${SLICES.indexOf(id) * STEP}deg` }, h('i', {}, p === null ? icon('check') : avatar(players[p]))));
  return h('div.wheel', {}, t.content.firstChild, faces);
}
