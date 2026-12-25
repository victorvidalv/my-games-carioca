// Cómo se escriben los puntos. En la copa mandan sus puntos y los puntos de cartas van chicos al lado; en un duelo sólo se ven las rondas ganadas.
import { h } from './dom.js';
import { icon } from './icons.js';
import { DUEL_WINS } from '../engine/rules.js';

export const signed = (n) => (n < 0 ? `−${-n}` : String(n));
export const count = (n, what = '') => `${signed(n)} ${Math.abs(n) === 1 ? 'punto' : 'puntos'}${what}`;
export const cup = (n) => h('span.cup', {}, icon('cup'), h('b', {}, signed(n)));
/** Rondas ganadas de un duelo: una luz por cada una de las que hacen falta. */
export const pips = (wins) => h('span.pips', { 'aria-hidden': 'true' }, Array.from({ length: DUEL_WINS }, (_, i) => h('i', { class: i < wins ? 'on' : '' })));
export const versus = (mine, theirs) => `${mine}–${theirs}`;
/** Lo que se ve junto a un nombre en la mesa. */
export const standing = (row) => (row.wins !== undefined ? [pips(row.wins)] : [row.cup !== null && cup(row.cup), h('small', {}, `${row.total} pts`)]);
/** ¿Otro va con las mismas copas? Entonces deciden los puntos de cartas y hay que verlos. */
export const tied = (row, table) => row.cup !== null && table.some((x) => x !== row && x.cup === row.cup);
/** Fila de la tabla de posiciones dicha en palabras. */
export const spoken = ({ total, cup: c, wins }) => (wins !== undefined ? `${wins} ${wins === 1 ? 'ronda ganada' : 'rondas ganadas'}` : c === null ? count(total) : `${count(c, ' de copa')}, ${count(total, ' en cartas')}`);
