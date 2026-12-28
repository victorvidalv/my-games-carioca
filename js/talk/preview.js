// Lo que dice cada rival en «Próximo encuentro», según cómo va en el tour. Sale de la tabla y de las fechas ya jugadas (engine/league.js), así que siempre es cierto.
//   when   qué tiene que pasar. Los hechos los arma facts(); un par [desde, hasta] es un rango.
//   lines  sin suponer el género de nadie. {tu}: el nombre de la persona; si no lo puso, esas no salen. {n}: el número del que se habla.
// Van de lo más llamativo a lo más general: se usa la primera que calce y todavía tenga algo nuevo que decir.
import { DATES, ME, dateOf, rivalsOf, standings } from '../engine/league.js';
import { createRng } from '../engine/rng.js';
import { Memory } from './memory.js';

const MANY = [1, 99];
export const PREVIEWS = [
  { id: 'finalLead', when: { last: true, leader: true }, lines: ['Una más y el tour es mío', 'Voy en primer lugar y no pienso bajar', 'Vine hasta aquí para ganar el tour'] },
  { id: 'finalChase', when: { last: true, meLeader: true }, lines: ['Vas en primer lugar. Hoy quiero ganarte', 'Hoy todos esperan que te gane, {tu}', 'Última fecha y te toca conmigo. Qué pena'] },
  { id: 'final', when: { last: true }, lines: ['Última fecha. Voy a jugar con todo', 'Quince fechas para llegar a esta', 'Que el tour termine con una buena mesa', 'La última fecha. Que sea una linda mesa', 'Después de quince ciudades, aquí estamos', 'Hoy se termina el tour. Suerte, {tu}', 'Espero jugar mi mejor partida hoy', 'Después de esta, a descansar'] },
  { id: 'first', when: { played: 0 }, lines: ['Quince fechas. Partamos bien', 'Hoy todos tenemos cero puntos', 'Todos empezamos iguales en la tabla', 'Me gusta ganar desde la primera', 'Un tour largo se empieza sumando', 'Primera fecha. Tengo ganas de jugar'] },
  { id: 'duelTop', when: { leader: true, mePlace: [2, 3], gap: [0, 3] }, lines: ['Sé que me vienes siguiendo, {tu}', 'Vienes cerca, pero quiero seguir primero', 'Hoy se juega el primer lugar', 'Si quieres el primer lugar, gáname hoy'] },
  { id: 'chaseYou', when: { meLeader: true, gap: [1, 5] }, lines: ['Cuídame el primer lugar, que voy por él', 'Vas en primer lugar. Yo quiero ese lugar', 'Vas primero, pero te tengo cerca', 'Te voy a alcanzar, {tu}'] },
  { id: 'streak', when: { run: [3, 14] }, lines: ['Llevo {n} seguidas. Voy por la próxima', 'Gané {n} seguidas. ¿Quién me gana hoy?', 'Vengo de ganar {n} seguidas. Avisé', 'Con {n} seguidas, no pienso parar hoy'] },
  { id: 'yourStreak', when: { meRun: [3, 14] }, lines: ['Ya supe: llevas {n} seguidas', 'Tu racha llega hasta aquí, {tu}', 'Llevas {n} seguidas. Hoy quiero ganarte', 'Todos hablan de tus {n} seguidas', '¿{n} seguidas? Juegas muy bien, {tu}', 'Vengo a cortar esas {n} seguidas', 'Ganaste {n} seguidas. Déjame esta a mí', 'Tus {n} seguidas me quitan el sueño'] },
  { id: 'leader', when: { leader: true }, lines: ['Voy en primer lugar y me gusta', 'Voy en primer lugar y quiero seguir ahí', 'Voy primero, y todos me quieren ganar'] },
  { id: 'even', when: { gap: 0, played: [2, 14] }, lines: ['Tenemos los mismos puntos. Hoy ya no', 'Vamos iguales en la tabla. A desempatar', 'Vamos empatados, {tu}. Qué buen día', 'Tenemos los mismos puntos. Buen partido', 'Tanto viaje para quedar iguales', 'Empatados hasta hoy, {tu}', 'Vamos iguales. El que gane hoy sube'] },
  { id: 'drought', when: { dry: [4, 14] }, lines: ['Hace {n} fechas que no gano. Hoy toca', '{n} fechas sin ganar. Se acabó', 'Llevo {n} fechas sin ganar. Ya me toca', 'Van {n} sin ganar. Ya aprendí mucho', '{n} fechas con malas cartas. Hoy cambia', 'Con {n} sin ganar, tengo muchas ganas', 'Llevo {n} fechas esperando ganar una', '{n} sin ganar, y sigo viniendo', 'No he ganado en {n} fechas. Paciencia', 'Cuento {n} sin ganar. No quiero otra'] },
  { id: 'closeUp', when: { above: true, gap: [1, 2] }, lines: ['Si ganas hoy, me alcanzas en la tabla', 'Te llevo muy pocos puntos de ventaja', 'Vienes muy cerca de mí en la tabla', 'Voy apenas adelante de ti en la tabla', 'Vienes cerca. Voy a apurarme', 'Estás muy cerca de pasarme, {tu}', 'Me sigues de cerca. Mira y aprende', 'Tú y yo vamos casi iguales en puntos'] },
  { id: 'closeDown', when: { above: false, gap: [1, 2] }, lines: ['Si gano hoy, te alcanzo', 'Estoy a una partida de alcanzarte', 'Me falta poco para pasarte, {tu}', 'Voy muy cerca de ti en la tabla', 'Un buen día y te paso', 'Voy justo detrás de ti. ¿Lo sentiste?', 'Me gustaría quedarme con tu lugar', 'Ya casi te alcanzo en la tabla', 'Me falta muy poco para alcanzarte'] },
  { id: 'justWon', when: { lastPlace: 1 }, lines: ['Vengo de ganar y quiero repetir', 'La última fue mía. Esta también', 'Gané la otra fecha y vengo con ánimo', 'Gané la otra y le tomé el gusto', 'Todavía me felicitan por la última', 'Gané una y quiero ganar otra', 'Me acostumbro rápido a ganar', 'Vine a hacer lo mismo que la otra vez', 'Me gustó sumar tres puntos la otra vez'] },
  { id: 'justLast', when: { lastPlace: 3 }, lines: ['La otra fecha me fue mal. Ya pasó', 'Vengo de quedar al final. Hoy no', 'De la última mejor no hablemos', 'Perdí la otra fecha. Hoy quiero ganar', 'La otra fecha jugué mal. Hoy será mejor', 'Quedé al final la otra vez. Hoy no', 'La otra fecha ya la olvidé. A jugar', 'La otra fecha fue mala. Hoy voy a subir', 'Vengo con ganas de desquite'] },
  { id: 'justSecond', when: { lastPlace: 2 }, lines: ['Saqué un punto. Me supo a poco', 'La otra fecha casi la gano', 'Un punto suma, pero tres suman más', 'Quedé en segundo lugar. Hoy quiero más', 'La otra vez quedé cerca. Hoy gano', 'Vengo de un punto. Quiero tres', 'Casi gano la última. Casi', 'El segundo lugar no se celebra', 'La otra vez me faltó poco para ganar'] },
  { id: 'far', when: { above: true, gap: [9, 99] }, lines: ['Te llevo ventaja, pero no me confío', 'Voy más arriba que tú, pero hoy da igual'] },
  { id: 'low', when: { place: [22, 33], played: [3, 14] }, lines: ['Voy atrás en la tabla. Nada que perder', 'Voy de los últimos, pero hoy puedo ganar', 'Desde aquí solo se puede subir', 'Voy muy atrás, así que hoy me esfuerzo', 'Nadie espera que gane. Va a ser sorpresa', 'Voy muy atrás. Necesito estos puntos', 'Tengo muchos puestos por subir'] },
  { id: 'any', when: { played: MANY }, lines: ['Suerte. La vas a necesitar', 'Una fecha más, tres puntos más', 'Hoy vengo por los tres puntos', 'Estudié tu juego. Un poco', 'Que gane quien mejor juegue hoy', 'Espero que me toquen buenas cartas', 'Ya sé cómo juegas, {tu}. Más o menos', 'Linda ciudad para ganar', 'Hoy voy a jugar con calma', 'Hoy siento que tengo buena suerte', 'Siempre tengo ganas de jugar otra', 'Vine a ganar y a conocer la ciudad', '¿Empezamos? Ya quiero jugar', 'Aquí cada punto cuenta', 'Mesa de tres, y solo uno suma tres', 'Qué bueno que me tocó contigo', 'Vengo a sumar', 'A ver qué cartas nos tocan hoy',
    'Ocho rondas se pasan volando', 'Lindo lugar. Hoy espero ganar yo', 'Vengo sin apuro, pero vengo a ganar', 'Nada personal: son los tres puntos', 'Dormí todo el viaje. Hoy juego muy bien', 'Si te descuidas, me bajo primero', 'Guarda tu joker, que yo guardo el mío', 'Hoy no pienso regalar ni una carta'] },
];

/** Un número propio de cada tour, para que en el siguiente hablen distinto. */
export const mark = (l) => [...l.seats.join()].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
const trailing = (form, test) => { let n = 0; while (n < form.length && test(form[form.length - 1 - n])) n++; return n; };
/** Cómo llega un rival a su partida con la persona. */
export function facts(l, id, date = dateOf(l)) {
  const table = standings(l, date), r = table.find((x) => x.id === id), me = table.find((x) => x.id === ME), topped = (x) => date > 0 && x.place === 1 && table[1].points < x.points;
  return {
    played: date, last: date === DATES - 1, place: r.place, mePlace: me.place, leader: topped(r), meLeader: topped(me), above: r.points > me.points, gap: Math.abs(r.points - me.points),
    run: trailing(r.form, (p) => p === 1), dry: trailing(r.form, (p) => p > 1), mePoints: me.points, meRun: trailing(me.form, (p) => p === 1), meDry: trailing(me.form, (p) => p > 1), lastPlace: r.form.at(-1),
  };
}
export const fitsAll = (when, f) => Object.entries(when).every(([k, want]) => (Array.isArray(want) ? f[k] >= want[0] && f[k] <= want[1] : f[k] === want));
const COUNTED = { streak: 'run', yourStreak: 'meRun', drought: 'dry' };
export const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce'];

/** Lo que dice cada uno de los dos rivales de una fecha. Sale siempre lo mismo para el mismo tour, no se repite ninguna frase en él y prefiere las que no se oyeron en los anteriores. */
export function remarks(l, name, date = dateOf(l), memory = new Memory(l.heard)) {
  const named = name.trim() && name.trim().toLowerCase() !== 'tú' ? name.trim() : null;
  let now = [];
  for (let d = 0; d <= date; d++) {
    const rng = createRng(mark(l) + d * 977), said = new Set();
    now = rivalsOf(l, d).map((id) => {
      const f = facts(l, id, d);
      const able = PREVIEWS.filter((x) => fitsAll(x.when, f));
      for (const scene of [...able.filter((x) => !said.has(x.id)), ...able]) { // ojalá los dos no hablen de lo mismo
        const lines = scene.lines.filter((t) => !memory.now.has(t) && (named || !t.includes('{tu}')));
        if (!lines.length) continue;
        const line = memory.pick(lines, rng), n = WORDS[f[COUNTED[scene.id]]];
        said.add(scene.id);
        const text = line.replace('{tu}', named).replace('{n}', n);
        return { id, scene: scene.id, line, text: text[0].toUpperCase() + text.slice(1) };
      }
      return { id, scene: null, line: null, text: null };
    });
  }
  return now;
}
/** Todo lo que han dicho hasta esa fecha, sin completar. */
export function spoken(l, name, date) { const memory = new Memory(l.heard); remarks(l, name, date, memory); return [...memory.now]; }
