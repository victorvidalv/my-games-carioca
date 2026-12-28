// Los eventos de la semana: cómo se llama cada uno, en qué va el de hoy y cuál viene. Los días están en calendar.js; cada minievento, en su carpeta; la llamada y la visita son de Tessa (js/tessa).
// Cada minievento es una partida en su día y, si se quiere, una sola revancha al terminarla, como la llamada de Tessa (Victor). No conoce la pantalla, el guardado ni el reloj: se los entregan (app/app.js).
//   Lo guardado: { [minievento]: { day: el último día en que se abrió su puerta, step: en qué va (STEPS), cast: quiénes tocaron } }
import { DAY_NAMES, eventAt, nextEvent, WEEK } from './calendar.js';
import { INDIVIDUAL, TOURNAMENT } from '../engine/names.js';
import { WORDS as GRAN } from './gran/words.js';
import { WORDS as RULETA } from './ruleta/words.js';
import { WORDS as TRIOS } from './trios/words.js';

/** mini: con las reglas de siempre, en su propia carpeta. mode: con las de cuál modo, si no son las de Individual; ahí se guarda su partida, en un lugar aparte. first y wins: cómo se cuenta lo que ha ganado (history.js); scored, si además se compara el puntaje, porque siempre se juega igual; far, si en vez de eso se cuenta hasta dónde llegó, y top, cómo se presenta lo mejor de eso. */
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
  /** ¿Quedó uno a medias que se puede seguir? */
  #left(id) { const { day, step } = this.row(id); return (step === FIRST || step === AGAIN) && this.from.going(id) === day; }
  /** En qué va uno, si hoy es su día. */
  #status(id, day) {
    if (!EVENTS[id].mini) return this.from.others[id]();
    const row = this.row(id);
    return row.day !== day || row.step === SEEN ? 'play' : this.#left(id) ? 'back' : 'over';
  }
  /** Lo que se ve en el inicio: { id, status, next }.
      status: 'play' se puede jugar · 'back' quedó a medias · 'over' ya se jugó · 'soon' es hoy, pero más tarde. Si hoy no hay nada que hacer, id es el de un minievento de otro día que quedó a medias, o null. next: el que viene, { id, days, name: qué día }. */
  get now() {
    const ms = this.from.now(), today = eventAt(ms), soon = nextEvent(ms, (id) => this.#known(id)), next = { ...soon, name: DAY_NAMES[WEEK[soon.id]] };
    const status = today && this.#known(today.id) ? this.#status(today.id, today.day) : null;
    if (status && status !== 'over') return { id: today.id, status, next };
    const left = MINIS.find((id) => this.#left(id));
    return left ? { id: left, status: 'back', next } : { id: status && today.id, status, next };
  }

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
  /** ¿Se puede pedir la revancha? Una sola, al terminar y ese mismo día; si no se quiere, no se insiste. */
  more(id) { const { day, step } = this.row(id); return step === BETWEEN && eventAt(this.from.now())?.day === day; }
  again(id) { this.#note(id, { step: AGAIN }); }
  /** ¿Se está jugando la revancha? */
  isAgain(id) { return this.row(id).step === AGAIN; }
}
