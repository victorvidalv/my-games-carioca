// Quiénes hacen de CPU en el multijugador: personajes que sólo existen aquí (INVITED, en app/skins.js), todos abiertos.
import { CHARACTERS, guestsOf } from '../app/characters.js';

export const MODE = 'calle'; // su clave en skins.js, img/characters y talk/voices
export const RIVALS = guestsOf(MODE).length ? guestsOf(MODE) : CHARACTERS.map((c) => c.id);
