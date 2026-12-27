// Los modos que se juegan sin conexión, por la clave con que se guardan (SCORING). Cada uno vive en su carpeta y no sabe de los demás. El juego en línea va aparte (online/).
//   ask            lo que se pregunta al empezar: { title, going: cómo se nombra lo que hay a medias, about: qué se dice de cada formato, si no es lo de siempre }
//   begin(desk, last)     empieza algo nuevo con lo elegido en los ajustes. last: lo que había guardado
//   resume(desk, saved)   sigue lo guardado (js/save/saves.js)
// desk es lo que la app le presta a un modo (js/app/app.js, #desk).
import { INDIVIDUAL, PAIRS, TOUR, TOURNAMENT } from '../engine/names.js';
import { individual } from './individual/index.js';
import { parejas } from './parejas/index.js';
import { torneo } from './torneo/index.js';
import { tour } from './tour/index.js';

export const MODES = { [INDIVIDUAL]: individual, [PAIRS]: parejas, [TOURNAMENT]: torneo, [TOUR]: tour };
