// Quiénes hacen de CPU en Online: personajes que sólo existen aquí (INVITED, en app/skins.js).
import { CHARACTERS, guestsOf } from '../../app/characters.js';
import { FREE, ROAD } from '../../app/unlocks.js';

export const MODE = 'calle'; // su clave en skins.js, img/characters y talk/voices
export const RIVALS = guestsOf(MODE).length ? guestsOf(MODE) : CHARACTERS.map((c) => c.id);
/** Con quiénes parte cualquiera (unlocks.js): de aquí sale la primera CPU de una sala. */
export const FIRST = ROAD[MODE].slice(0, FREE);
/** Llegaron después que los demás: un juego anterior a ellos no tiene su imagen ni sabe quiénes son. */
export const LATER = ['harriet', 'graham'];
