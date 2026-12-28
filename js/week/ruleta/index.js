// La ruleta de los lunes: cómo se arma y qué se cuenta de ella en su puerta.
import { newWheel } from './rules.js';
import { WheelTable } from './table.js';
import { wheel } from './ui/wheel.js';

export const ruleta = {
  Table: WheelTable,
  create: newWheel,
  door: { art: () => wheel(), text: 'Recibes tus cartas y después se gira: la ruleta dice qué se juega. Son cinco rondas, y gira quien cerró la anterior.' },
};
