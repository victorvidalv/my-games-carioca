// El torneo de tríos: tres rondas, de dos, tres y cuatro tríos (Victor). No conoce la pantalla.
import { Game } from '../../engine/game.js';
import { CLASSIC } from '../../engine/names.js';
import { newSeed } from '../../engine/rng.js';
import { MODE, seat } from '../cast.js';

export const STEPS = ['2t', '3t', '4t'];
export const newTrios = ({ me, cast, seed = newSeed() }) => Game.create({ players: [{ ...me, cpu: false }, ...cast.map(seat)], rounds: [...STEPS], scoring: MODE, tally: CLASSIC, seed });
