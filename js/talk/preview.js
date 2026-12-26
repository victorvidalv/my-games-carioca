// Lo que dice cada rival en «Próximo encuentro», según cómo va en el tour. Sale de la tabla y de las fechas ya jugadas (engine/league.js), así que siempre es cierto.
//   when   qué tiene que pasar. Los hechos los arma facts(); un par [desde, hasta] es un rango.
//   lines  sin suponer el género de nadie. {tu}: el nombre de la persona; si no lo puso, esas no salen. {n}: el número del que se habla.
// Van de lo más llamativo a lo más general: se usa la primera que calce y todavía tenga algo nuevo que decir.
import { DATES, ME, dateOf, isInverted, rivalsOf, standings } from '../engine/league.js';
import { createRng } from '../engine/rng.js';
import { Memory } from './memory.js';

const MANY = [1, 99];
export const PREVIEWS = [
  { id: 'finalLead', when: { last: true, leader: true }, lines: ['Una más y el tour es mío', 'Llego arriba y no pienso bajar', 'No vine hasta aquí a mirar el trofeo'] },
  { id: 'finalChase', when: { last: true, meLeader: true }, lines: ['Vas en la punta. Yo vengo a arruinarlo', 'Hoy todos esperan que te gane, {tu}', 'Última fecha y te toca conmigo. Qué pena'] },
  { id: 'final', when: { last: true }, lines: ['Última fecha. Aquí no se guarda nada', 'Quince fechas para llegar a esta', 'Que el tour termine con una buena mesa', 'Después de esta, a descansar'] },
  { id: 'first', when: { played: 0 }, lines: ['Quince fechas. Partamos bien', 'Hoy todos tenemos cero puntos', 'La tabla está en blanco. Por ahora', 'Me gusta ganar desde la primera', 'Un tour largo se empieza sumando', 'Todavía nadie me conoce. Mejor'] },
  { id: 'duelTop', when: { leader: true, mePlace: [2, 3], gap: [0, 3] }, lines: ['Sé que me vienes siguiendo, {tu}', 'Te siento cerca. La punta no se presta', 'Hoy se juega el primer lugar', 'Si quieres la punta, gánamela'] },
  { id: 'chaseYou', when: { meLeader: true, gap: [1, 5] }, lines: ['Cuídame el primer lugar, que voy por él', 'La punta te queda bien. Me queda mejor', 'Vas primero, pero te tengo cerca', 'Te voy a alcanzar, {tu}'] },
  { id: 'streak', when: { run: [3, 14] }, lines: ['Llevo {n} seguidas. Voy por la próxima', '{n} al hilo. ¿Quién me frena?', 'Vengo de ganar {n} seguidas. Avisé', 'Con {n} seguidas, no pienso parar hoy'] },
  { id: 'yourStreak', when: { meRun: [3, 14] }, lines: ['Ya supe: llevas {n} seguidas', 'Tu racha llega hasta aquí, {tu}', '{n} al hilo. Hoy te toca frenar', 'Todos hablan de tus {n} seguidas'] },
  { id: 'leader', when: { leader: true }, lines: ['Voy en la punta y me gusta la vista', 'Arriba hace frío. Me quedo igual', 'Todos me quieren ganar. Hagan fila'] },
  { id: 'even', when: { gap: 0, played: [2, 14] }, lines: ['Tenemos los mismos puntos. Hoy ya no', 'Vamos iguales. Hay que arreglar eso', 'Vamos empatados, {tu}. Qué buen día'] },
  { id: 'drought', when: { dry: [4, 14] }, lines: ['Hace {n} fechas que no gano. Hoy toca', '{n} fechas sin ganar. Se acabó', 'Llevo {n} sin ganar. Las cartas me deben'] },
  { id: 'closeUp', when: { above: true, gap: [1, 2] }, lines: ['Estás a una mesa de alcanzarme. Mal ahí', 'Te llevo poco. Suficiente', 'Siento tus pasos en la tabla'] },
  { id: 'closeDown', when: { above: false, gap: [1, 2] }, lines: ['Si gano hoy, te alcanzo', 'Estoy a una mesa de ti', 'Me falta poco para pasarte, {tu}'] },
  { id: 'inverted', when: { inverted: true }, lines: ['Hoy parte por la más difícil. Me gusta', 'Al revés también se gana', '¿Escala sucia de entrada? Buen provecho'] },
  { id: 'justWon', when: { lastPlace: 1 }, lines: ['Vengo de ganar y quiero repetir', 'La última fue mía. Esta también', 'Traigo la mano caliente de la otra fecha'] },
  { id: 'justLast', when: { lastPlace: 3 }, lines: ['La otra fecha me fue mal. Ya pasó', 'Vengo de quedar al final. Hoy no', 'De la última mejor no hablemos'] },
  { id: 'justSecond', when: { lastPlace: 2 }, lines: ['Saqué un punto. Me supo a poco', 'La otra se me fue por nada', 'Un punto suma, pero tres suman más'] },
  { id: 'far', when: { above: true, gap: [9, 99] }, lines: ['Te llevo ventaja, pero no me confío', 'Mira la tabla. Ahora mira tus cartas'] },
  { id: 'low', when: { place: [22, 33], played: [3, 14] }, lines: ['Vengo de abajo. Sin nada que perder', 'La tabla se ve distinta desde acá abajo', 'Desde aquí solo se puede subir'] },
  { id: 'any', when: { played: MANY }, lines: ['Suerte. La vas a necesitar', 'Una fecha más, tres puntos más', 'Hoy vengo por los tres puntos', 'Estudié tu juego. Un poco', 'Que gane quien mejor baraje', 'Aquí cada punto cuenta', 'Mesa de tres, y solo uno suma tres', 'Me tocó contigo. Interesante', 'Vengo a sumar', 'A ver esas cartas'] },
];

/** Un número propio de cada tour, para que en el siguiente hablen distinto. */
export const mark = (l) => [...l.seats.join()].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) | 0, 7);
const trailing = (form, test) => { let n = 0; while (n < form.length && test(form[form.length - 1 - n])) n++; return n; };
/** Cómo llega un rival a su partida con la persona. */
export function facts(l, id, date = dateOf(l)) {
  const table = standings(l, date), r = table.find((x) => x.id === id), me = table.find((x) => x.id === ME), topped = (x) => date > 0 && x.place === 1 && table[1].points < x.points;
  return {
    played: date, last: date === DATES - 1, inverted: isInverted(date), place: r.place, mePlace: me.place, leader: topped(r), meLeader: topped(me), above: r.points > me.points, gap: Math.abs(r.points - me.points),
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
