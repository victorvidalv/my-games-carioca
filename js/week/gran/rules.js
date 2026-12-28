// El Gran Torneo: el de siempre, de dieciséis y con las mismas rondas, en Difícil y en Clásica (Victor). No conoce la pantalla.
import { CLASSIC } from '../../engine/names.js';
import { newSeed } from '../../engine/rng.js';
import { createTournament } from '../../engine/tournament.js';
import { LEVEL } from '../cast.js';

/** ids: entre quiénes se sortean los quince. */
export const newGran = ({ ids, seed = newSeed() }) => createTournament({ ids, level: LEVEL, tally: CLASSIC, seed });
