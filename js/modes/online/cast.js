// Quiénes hacen de CPU en Online: personajes que sólo existen aquí (INVITED, en people/skins.js).
import { ONLINE } from '../../engine/names.js';
import { CHARACTERS, guestsOf } from '../../people/characters.js';
import { FREE, ROAD } from '../../rewards/unlocks.js';

export const MODE = ONLINE; // su clave en skins.js, img/characters
export const RIVALS = guestsOf(MODE).length ? guestsOf(MODE) : CHARACTERS.map((c) => c.id);
/** Con quiénes parte cualquiera (unlocks.js): de aquí sale la primera CPU de una sala. */
export const FIRST = ROAD[MODE].slice(0, FREE);
/** Llegaron después que los demás: un juego anterior a ellos no tiene su imagen ni sabe quiénes son. */
export const LATER = ['harriet', 'graham'];
