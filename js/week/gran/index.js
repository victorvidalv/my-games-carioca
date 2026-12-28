// El Gran Torneo de los domingos: cómo se arma y qué se cuenta de él en su puerta.
import { newGran } from './rules.js';
import { GranRun } from './run.js';
import { trophyCase } from './ui/cup.js';

export const gran = {
  Run: GranRun,
  create: newGran,
  door: {
    art: ({ wins }) => trophyCase(wins),
    text: 'Dieciséis jugadores y duelos de a dos. Tres rondas cada uno, y cinco la gran final.',
    note: 'Quince rivales, en Difícil. Gana el duelo quien termina con menos puntos. Quien pierde queda fuera, y hay una sola revancha.',
  },
};
