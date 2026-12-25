// Cómo se escriben los puntos. En la copa mandan sus puntos y los puntos de cartas van chicos al lado.
import { h } from './dom.js';
import { icon } from './icons.js';

export const signed = (n) => (n < 0 ? `−${-n}` : String(n));
export const count = (n, what = '') => `${signed(n)} ${Math.abs(n) === 1 ? 'punto' : 'puntos'}${what}`;
export const cup = (n) => h('span.cup', {}, icon('cup'), h('b', {}, signed(n)));
/** ¿Otro va con las mismas copas? Entonces deciden los puntos de cartas y hay que verlos. */
export const tied = (row, table) => row.cup !== null && table.some((x) => x !== row && x.cup === row.cup);
/** Fila de la tabla de posiciones dicha en palabras. */
export const spoken = ({ total, cup: c }) => (c === null ? count(total) : `${count(c, ' de copa')}, ${count(total, ' en cartas')}`);
