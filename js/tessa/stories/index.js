// Las historias que Tessa cuenta desde el segundo tour, una por tour y siempre en este orden. La primera, la de la libreta de su abuela, va con las ciudades de siempre (tessa/cities.js).
// Para sumar una, se agrega su archivo al final de STORIES. Avanza con la fecha y no con la ciudad, así que sirve para cualquier ruta:
//   { id, title, open, dates, end }   id no se cambia: queda guardado
//   open    lo que dice en la portada. 'pasada' es donde recuerda cómo terminó el tour anterior (again-lines.js)
//   dates   quince momentos, uno por fecha: sus líneas, una o dos; o { high, mid, low }, según si la persona va entre los tres primeros, más abajo o del 12º en adelante
//   end     con qué cierra, después de contar cómo quedó el tour
//   home    si el tour parte en París y va a las ciudades donde mejor le ha ido a quien juega (tessa/routes.js)
// Una sola idea por historia, y que cada momento se entienda solo: entre una ciudad y otra pueden pasar días (Victor: entretenidas y simples de entender).
// Cada línea es [expresión, frase] y, si nombra algo que puede faltar, otra frase para ese caso. Los momentos clave se oyen enteros: { voice } al final es su audio, voice/t-<voice>.m4a, y esas frases no llevan palabras entre llaves. {tu}: su nombre · {vuelta} y {Vuelta}: «segunda», «tercera»… · {siguiente}: la ciudad que viene
//   {tachadas}, {quedan}: cuántas de la lista de la abuela se han jugado con ésta, y cuántas quedan
import { bolso } from './bolso.js';
import { cancion } from './cancion.js';
import { dibujos } from './dibujos.js';
import { lista } from './lista.js';
import { mama } from './mama.js';
import { nuestra } from './nuestra.js';
import { oferta } from './oferta.js';
import { receta } from './receta.js';
import { sobres } from './sobres.js';

export const STORIES = [lista, bolso, mama, cancion, dibujos, oferta, receta, sobres, nuestra];
const BY_ID = new Map(STORIES.map((s) => [s.id, s]));
export const storyOf = (l) => BY_ID.get(l.story) ?? null;

/** Lo que recuerda de una historia ya contada, una por tour y en este orden, cuando no quedan más: 'antigua' en la portada. */
export const OLD = [
  ['risa', '¿Te acuerdas del pato con sombrero que dibujé dormida? Lo puse en la tapa de la libreta. Mucha gente me pregunta por él.'],
  ['confidencia', 'Mi mamá quiso saber a cuántas ciudades vamos. Le dije que a quince. «Entonces quince llamadas», me contestó. Ya compré otro cargador.'],
  ['bolso', 'Le puse una cinta roja a mi bolso, para no llevarme otra vez el de otra persona. En el avión había cuatro con cinta roja.'],
  ['emocion', 'Vine todo el camino cantando nuestra canción. Ya sabes cómo termina: «Si pierdes, repito». Y aquí estoy, repitiendo.'],
  ['recuerda', 'Hice la torta de mi abuela para el viaje, con su pizca de sal. Te iba a traer un pedazo grande. Te traje el pedazo que quedó.'],
  ['postal', 'Me escribió Edmundo, el mayordomo. Dice que ya grita un poco más fuerte, y que asustó a un canario.'],
  ['lista', 'Encontré en mi maleta un sobre con una predicción vieja: «Vamos a hacer otra vuelta». ¡Acerté! Con un poco de atraso, pero acerté.'],
];

/** Cuando ya se contaron todas: la ruta y los recuerdos siguen cambiando. */
export const PLAIN = {
  title: 'Otra vuelta al mundo',
  open: [
    ['hola', '¡{Vuelta} vuelta! Ya me sé de memoria cómo se dobla tu entrada: en tres, y contra el pecho.'],
    'pasada',
    'antigua',
    ['mapa', 'Armé otra ruta. Hay {nuevas} ciudades que todavía no conocemos, y las demás nos están esperando. ¿Partimos?', 'Armé otra ruta con ciudades que ya nos conocen. Algunas me escribieron. Bueno, un hotel. ¿Partimos?'],
  ],
};
/** La que sigue: la primera que todavía no se cuenta entera. told: los id de las historias de los tours terminados. */
export const nextStory = (told) => STORIES.find((s) => !told.includes(s.id))?.id ?? null;
