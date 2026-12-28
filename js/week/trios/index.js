// El torneo de tríos de los jueves: cómo se arma y qué se cuenta de él en su puerta.
import { newTrios } from './rules.js';
import { TriosTable } from './table.js';
import { stairs } from './ui/stairs.js';

export const trios = {
  Table: TriosTable,
  create: newTrios,
  door: { art: () => stairs(), text: 'Tres rondas, y cada una pide más: dos tríos, tres tríos y cuatro tríos.' },
};
