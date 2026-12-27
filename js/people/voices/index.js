// Quién habla y cómo: el oficio de cada personaje (BASE) y, encima, quien es en cada modo.
import { INDIVIDUAL, PAIRS, TOUR, TOURNAMENT } from '../../engine/names.js';
import individual from './individual.js';
import base from './parejas-base.js';
import parejas from './parejas.js';
import torneo from './torneo.js';
import tour from './tour.js';

export { BASE } from './base.js';
/** `parejas` va encima de las de su modo, sólo cuando se juega de a dos. */
export const VOICES = { [INDIVIDUAL]: individual, [PAIRS]: base, parejas, [TOUR]: tour, [TOURNAMENT]: torneo };
