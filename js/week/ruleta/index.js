// La ruleta de los lunes: cómo se arma, cómo se sigue y qué se cuenta de ella en el inicio.
import { pickCast } from '../cast.js';
import { newWheel } from './rules.js';
import { WheelTable } from './table.js';
import { wheel } from './ui/wheel.js';

export const ruleta = {
  Table: WheelTable,
  pick: (won, last) => pickCast(2, won, last),
  create: ({ me, cast, level }) => newWheel({ me, cast, level }),
  /** Lo que muestra su puerta (../ui/door.js). */
  door: ({ cast }) => ({ art: wheel(), text: 'Recibes tus cartas y después se gira: la ruleta dice qué se juega. Son cinco rondas, y gira quien cerró la anterior.', foes: cast }),
};
