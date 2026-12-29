// Las historias que Tessa cuenta desde el segundo tour, una por tour y siempre en este orden. La primera, la de la libreta de su abuela, va con las ciudades de siempre (tessa/cities.js).
// Para sumar una, se agrega su archivo al final de STORIES. Avanza con la fecha y no con la ciudad, así que sirve para cualquier ruta:
//   { id, title, open, dates, end }   id no se cambia: queda guardado
//   open    lo que dice en la portada. 'pasada' es donde recuerda cómo terminó el tour anterior (again-lines.js)
//   dates   quince momentos, uno por fecha: sus líneas, una o dos; o { high, mid, low }, según si la persona va entre los tres primeros, más abajo o del 12º en adelante
//   end     con qué cierra, después de contar cómo quedó el tour
// Cada línea es [expresión, frase] y, si nombra algo que puede faltar, otra frase para ese caso. Los momentos clave se oyen enteros: { voice } al final es su audio, voice/t-<voice>.m4a, y esas frases no llevan palabras entre llaves. {tu}: su nombre · {vuelta} y {Vuelta}: «segunda», «tercera»… · {siguiente}: la ciudad que viene
//   {tachadas}, {quedan}: cuántas de la lista de la abuela se han jugado con ésta, y cuántas quedan
import { bolso } from './bolso.js';
import { lista } from './lista.js';

export const STORIES = [lista, bolso];
const BY_ID = new Map(STORIES.map((s) => [s.id, s]));
export const storyOf = (l) => BY_ID.get(l.story) ?? null;

/** Cuando ya se contaron todas: la ruta y los recuerdos siguen cambiando. */
export const PLAIN = {
  title: 'Otra vuelta al mundo',
  open: [
    ['hola', '¡{Vuelta} vuelta! Ya me sé de memoria cómo se dobla tu entrada: en tres, y contra el pecho.'],
    'pasada',
    ['mapa', 'Armé otra ruta. Hay {nuevas} ciudades que todavía no conocemos, y las demás nos están esperando. ¿Partimos?', 'Armé otra ruta con ciudades que ya nos conocen. Algunas me escribieron. Bueno, un hotel. ¿Partimos?'],
  ],
};
/** La que sigue: la primera que todavía no se cuenta entera. told: los id de las historias de los tours terminados. */
export const nextStory = (told) => STORIES.find((s) => !told.includes(s.id))?.id ?? null;
