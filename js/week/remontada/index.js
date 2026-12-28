// La remontada de los jueves: cómo se arma, cómo se sigue y qué se cuenta de ella en el inicio. De los tres que tocan, los dos primeros son rivales y el tercero es quien se va.
import { h } from '../../ui/dom.js';
import { totals } from '../../engine/scoring.js';
import { getCharacter, portrait } from '../../people/characters.js';
import { MODE, pickCast } from '../cast.js';
import { behind, newComeback, tableOn } from './rules.js';
import { ComebackTable } from './table.js';

const PLAYERS = 3;
export const remontada = {
  Table: ComebackTable,
  pick: (won, last) => pickCast(PLAYERS, won, last),
  create: ({ me, cast, level, day }) => newComeback({ me, cast: cast.slice(0, 2), level, table: tableOn(day) }),
  door: ({ cast, day }) => {
    const table = tableOn(day), [, , gone] = cast, { name, color } = getCharacter(gone, MODE);
    return {
      art: h('div.leaver', { style: `--c:${color}` }, h('img', { src: portrait(gone, MODE), alt: '' }), h('p', {}, h('b', {}, name), '¡Me tengo que ir! ¿Juegas por mí?')),
      text: `Tomas su puesto: va al final, a ${behind(table)} puntos, y quedan tres rondas. ¿Lo das vuelta?`, foes: cast.slice(0, 2), points: totals(table, PLAYERS),
    };
  },
};
