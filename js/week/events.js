// Los eventos de la semana: cómo se llama cada uno, en qué va el de hoy y cuál viene. Los días están en calendar.js; cada minievento, en su carpeta; la llamada y la visita son de Tessa (js/tessa).
// Cada minievento es una partida en su día, de 8:00 a 23:00, y, si se quiere, una sola revancha al terminarla, como la llamada de Tessa (Victor). No conoce la pantalla, el guardado ni el reloj: se los entregan (app/app.js).
//   Lo guardado: { [minievento]: { day: el último día en que se abrió su puerta, step: en qué va (STEPS), cast: quiénes tocaron } }
import { DAY_NAMES, eventAt, inHours, isEarly, nextEvent, openOn, WEEK } from './calendar.js';
import { INDIVIDUAL, TOURNAMENT } from '../engine/names.js';
import { WORDS as GRAN } from './gran/words.js';
import { WORDS as RULETA } from './ruleta/words.js';
import { WORDS as TRIOS } from './trios/words.js';

/** mini: con las reglas de siempre, en su propia carpeta. mode: con las de cuál modo, si no son las de Individual; ahí se guarda su partida, en un lugar aparte. the: su nombre dentro de una frase. first y wins: cómo se cuenta lo que ha ganado (history.js); scored, si además se compara el puntaje, porque siempre se juega igual; far, si en vez de eso se cuenta hasta dónde llegó, y top, cómo se presenta lo mejor de eso. */
export const EVENTS = {
  gran: { mini: true, mode: TOURNAMENT, ...GRAN },
  ruleta: { mini: true, scored: true, ...RULETA },
  llamada: { name: 'Tessa te escribe', first: 'Su primera partida ganada a la distancia', wins: (n) => (n === 1 ? 'Ya ganaron una partida a la distancia' : `Han ganado ${n} partidas a la distancia`) },
  trios: { mini: true, scored: true, ...TRIOS },
  visita: { name: 'Tessa de visita' },
};
/** El modo cuyas reglas usa un minievento. */
export const modeOf = (id) => EVENTS[id].mode ?? INDIVIDUAL;
const MINIS = Object.keys(EVENTS).filter((id) => EVENTS[id].mini), KNOWN = 4;
/** Sólo avanza: se abrió su puerta, en la partida, terminada ésa, en la revancha y se acabó. */
const STEPS = { SEEN: 0, FIRST: 1, BETWEEN: 2, AGAIN: 3, DONE: 4 }, { SEEN, FIRST, BETWEEN, AGAIN, DONE } = STEPS;

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isRow = (x) => isMap(x) && Number.isSafeInteger(x.day) && x.day > 0 && Object.values(STEPS).includes(x.step);
/** Lo guardado, o lo que se entienda de él. */
export const cleanEvents = (saved) => Object.fromEntries(MINIS.filter((id) => isMap(saved) && isRow(saved[id])).map((id) => {
  const { day, step, cast } = saved[id];
  return [id, { day, step, cast: Array.isArray(cast) ? cast.filter((x) => typeof x === 'string').slice(0, KNOWN) : [] }];
}));
/** Dos equipos: manda el día más nuevo y, si es el mismo, donde va más adelantado. Así, lo que se jugó en uno ya está jugado en el otro. */
export function joinEvents(a, b) {
  const [x, y] = [cleanEvents(a), cleanEvents(b)], order = (p, q) => q.day - p.day || q.step - p.step || (String(p.cast) < String(q.cast) ? -1 : 1);
  return Object.fromEntries(MINIS.filter((id) => x[id] || y[id]).map((id) => [id, [x[id], y[id]].filter(Boolean).sort(order)[0]]));
}

export class Events {
  /** load() y save(eventos): lo guardado. going(id): de qué día es la partida a medias de ese minievento, si hay. others: en qué van los que no son minieventos, { [id]: () => 'soon', 'play', 'back', 'over' o null si todavía no se lo conoce }. now(): la hora. */
  constructor(from) { this.from = { now: () => Date.now(), ...from }; }

  /** Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas. */
  row(id) { return cleanEvents(this.from.load())[id] ?? { day: 0, step: SEEN, cast: [] }; }
  #note(id, patch) { this.from.save({ ...cleanEvents(this.from.load()), [id]: { ...this.row(id), ...patch } }); }

  #known(id) { return EVENTS[id].mini || this.from.others[id]() !== null; }
  /** ¿Quedó a medias el de hoy? */
  #left(id) { const { day, step } = this.row(id); return (step === FIRST || step === AGAIN) && this.from.going(id) === day; }
  /** En qué va uno, si hoy es su día. */
  #status(id, day) {
    if (!EVENTS[id].mini) return this.from.others[id]();
    const row = this.row(id), ms = this.from.now();
    if (!inHours(ms)) return isEarly(ms) ? 'soon' : 'over';
    return row.day !== day || row.step === SEEN ? 'play' : this.#left(id) ? 'back' : 'over';
  }
  /** Lo que se ve en el inicio: { id, status, next }.
      status: 'play' se puede jugar · 'back' quedó a medias · 'over' ya se jugó, o ya cerró · 'soon' es hoy, pero más tarde. Sin evento hoy, id y status son null. next: el que viene, { id, days, name: qué día }. */
  get now() {
    const ms = this.from.now(), today = eventAt(ms), soon = nextEvent(ms, (id) => this.#known(id)), next = { ...soon, name: DAY_NAMES[WEEK[soon.id]] };
    const status = today && this.#known(today.id) ? this.#status(today.id, today.day) : null;
    return { id: status && today.id, status, next };
  }

  /** ¿Ya cerró el que se está jugando? Se puede terminar esa partida, y nada más. */
  late(id) { return !openOn(this.row(id).day, this.from.now()); }
  /** Los que tienen algo a medias de un día que ya cerró: al volver al inicio se acaban. */
  get expired() { return MINIS.filter((id) => { const day = this.from.going(id); return !!day && !openOn(day, this.from.now()); }); }
  /** Se acabó lo que quedaba a medias: hasta la semana que viene. */
  close(id) { if (this.owns(id)) this.#note(id, { step: DONE }); }
  /** ¿Lo que hay a medias es de la última vez que se abrió, y no de una anterior? */
  owns(id) { return this.row(id).day === this.from.going(id); }

  /** Quiénes tocan hoy en un minievento: se sortean una vez y no cambian en todo el día. pick(antes): los elige, evitando a los de la vez pasada. */
  cast(id, pick) {
    const { day } = eventAt(this.from.now()) ?? {}, row = this.row(id);
    if (!day || row.day === day) return row.cast;
    const cast = pick(row.cast);
    this.#note(id, { day, step: SEEN, cast });
    return cast;
  }
  begin(id) { this.#note(id, { step: FIRST }); }
  /** Terminó una partida. */
  ended(id) { this.#note(id, { step: this.row(id).step === FIRST ? BETWEEN : DONE }); }
  /** ¿Se puede pedir la revancha? Una sola, al terminar y mientras el evento siga abierto; si no se quiere, no se insiste. */
  more(id) { return this.row(id).step === BETWEEN && !this.late(id); }
  again(id) { this.#note(id, { step: AGAIN }); }
  /** ¿Se está jugando la revancha? */
  isAgain(id) { return this.row(id).step === AGAIN; }
}
