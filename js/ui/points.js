// Cómo se escriben los puntos. En Moderna mandan los que dan las rondas, con un trofeo, y los de cartas van chicos al lado; en un duelo por rondas sólo se ven las ganadas.
import { h } from './dom.js';
import { icon } from './icons.js';

export const signed = (n) => (n < 0 ? `−${-n}` : String(n));
export const count = (n, what = '') => `${signed(n)} ${Math.abs(n) === 1 ? 'punto' : 'puntos'}${what}`;
export const cup = (n) => h('span.cup', {}, icon('cup'), h('b', {}, signed(n)));
/** Rondas ganadas de un duelo: una luz por cada una de las que hacen falta. */
export const pips = (wins, goal) => h('span.pips', { 'aria-hidden': 'true' }, Array.from({ length: goal }, (_, i) => h('i', { class: i < wins ? 'on' : '' })));
export const versus = (mine, theirs) => `${mine}–${theirs}`;
/** Rondas ganadas, escritas. */
export const roundsOf = (n) => `${n} ${n === 1 ? 'ronda ganada' : 'rondas ganadas'}`;
/** Lo mismo donde hay poco lugar. */
export const shortRounds = (n) => `${n} ${n === 1 ? 'ronda' : 'rondas'}`;
/** Lo que se ve junto a un nombre en la mesa. Sin total no se dice nada. */
export const standing = (row) => (row.wins !== undefined ? [pips(row.wins, row.goal)] : [row.cup !== null && cup(row.cup), row.total !== null && h('small', {}, `${row.total} pts`)]);
/** ¿Otro va con lo mismo en Moderna? Entonces deciden los puntos de cartas y hay que verlos. */
export const tied = (row, table) => row.cup !== null && table.some((x) => x !== row && x.cup === row.cup);
/** Lo mismo en Clásica, en el tour y en los duelos: van con los mismos puntos y deciden las rondas ganadas. */
export const evened = (row, table) => row.won !== undefined && table.some((x) => x !== row && x.total === row.total);
/** Fila de la tabla de posiciones dicha en palabras. */
export const spoken = ({ total, cup: c, wins, won }) => (total === null ? '' : wins !== undefined ? roundsOf(wins) : won !== undefined ? `${count(total)}, ${roundsOf(won)}` : c === null ? count(total) : `${count(c)} por rondas, ${count(total, ' en cartas')}`);
