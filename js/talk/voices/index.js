// Quién habla y cómo: el oficio de cada personaje (BASE) y, encima, quien es en cada modo.
import clasica from './clasica.js';
import torneo from './torneo.js';
import invertido from './invertido.js';
import eliminatoria from './eliminatoria.js';

export { BASE } from './base.js';
export const VOICES = { clasica, torneo, invertido, eliminatoria };
