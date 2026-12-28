// Lo que dice Luisa en los minieventos, además de lo de siempre (js/audio/voice.js). Las frases de cada uno están en su carpeta (words.js); aquí, cómo se eligen. La presentación nombra el día: va una por semana, en orden, y no se repite hasta que pasaron todas.
// Valen para quien sea y como sea que vaya la partida: ninguna nombra a nadie ni supone cómo le va. Las ocasiones, iguales para todos:
//   intro: en la puerta · again: al empezar la revancha · last: la última ronda · win, lose: el final cuando queda revancha · win-bye, lose-bye: cuando ya no
import { EVENTS } from './events.js';

/** Las de una ocasión: [{ text, file }]. */
export const eventLines = (id, occasion) => EVENTS[id].lines[occasion].map((text, i) => ({ text, file: `voice/w-${id}-${occasion}-${i + 1}.m4a` }));
/** Todas, para grabarlas y revisarlas. */
export const EVENT_LINES = Object.keys(EVENTS).filter((id) => EVENTS[id].lines).flatMap((id) => Object.keys(EVENTS[id].lines).flatMap((occasion) => eventLines(id, occasion)));
/** Cómo se presenta ese día. */
export const introOf = (id, day) => { const lines = eventLines(id, 'intro'); return lines[Math.floor(day / 7) % lines.length]; };
