// La llamada de Tessa, un día a la semana (CALL_DAY, en trips.js): escribe desde otra ciudad e invita a jugar de pareja a la distancia. Una partida y, si se quiere, una revancha; si se corta antes, o si a las 23:00 quedó a medias, hasta la semana siguiente (Victor).
// Dice qué toca y qué frase va, y no conoce la pantalla, el guardado ni el reloj: se los entregan (app/app.js). Los textos están en trips.js y la mesa, en js/modes/parejas/call.js.
//   Lo guardado: { day: el día de la última invitación, contado de corrido en la hora de Chile, step: en qué va (STEPS), id: cuál de las llamadas tocó, said: lo que ya dijo en esa llamada,
//     seen: { llamada: qué día }, ends: { grito del final: qué día }, foes: los rivales de esa vez }
import { DRAFT } from './draft.js';
import { ASIDES, CALL_DAY, CITIES, DAY_NAME, ENDS, ROUTE, SPOKEN, TRIPS } from './trips.js';
import { clockAt, inHours, openOn } from '../week/calendar.js';

const WEEK = 7;
export const REST = 13 * WEEK; // tres meses: antes de eso no se repite un grito del final
/** Sólo avanza: invitada, en la primera, entre las dos, en la revancha, terminada y despedida. */
export const STEPS = { ASKED: 1, FIRST: 2, BETWEEN: 3, AGAIN: 4, OVER: 5, DONE: 6 };
const { ASKED, FIRST, BETWEEN, AGAIN, OVER, DONE } = STEPS;

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isDay = (x) => Number.isSafeInteger(x) && x > 0;
const days = (map) => Object.fromEntries(Object.entries(isMap(map) ? map : {}).filter(([, x]) => isDay(x)));
const words = (x) => (Array.isArray(x) ? x.filter((t) => typeof t === 'string') : []);

/** Lo guardado, o lo que se entienda de él. */
export function cleanCall(saved) {
  const { day, step, id, said, seen, ends, foes } = isMap(saved) ? saved : {}, past = { seen: days(seen), ends: days(ends) };
  if (!isDay(day) || !Object.values(STEPS).includes(step) || !TRIPS.some((t) => t.id === id)) return { day: 0, step: 0, id: null, said: [], foes: [], ...past };
  return { day, step, id, said: words(said), foes: words(foes), ...past };
}
/** Dos equipos: manda la más nueva y, si es la misma, donde va más adelantado. */
export function joinCalls(a, b) {
  const [x, y] = [cleanCall(a), cleanCall(b)].sort((p, q) => q.day - p.day || q.step - p.step), last = (p, q) => Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((k) => [k, Math.max(p[k] ?? 0, q[k] ?? 0)]));
  return { ...x, said: x.day === y.day ? [...new Set([...x.said, ...y.said])] : x.said, seen: last(x.seen, y.seen), ends: last(x.ends, y.ends) };
}

/** Cuál toca: la ciudad que sigue y, de esa ciudad, el que no se ha contado o el que hace más tiempo no se cuenta. */
export function nextTrip(call) {
  const last = TRIPS.find((t) => t.id === call.id)?.city, city = ROUTE[(ROUTE.indexOf(last) + 1) % ROUTE.length];
  return TRIPS.filter((t) => t.city === city).reduce((best, t) => ((call.seen[t.id] ?? 0) < (call.seen[best.id] ?? 0) ? t : best));
}

/** Ese día no manda otros mensajes. */
export const isCallDay = (ms) => clockAt(ms).week === CALL_DAY;
/** ¿Es hora de invitar? Ese día, en el horario de los eventos. */
export const isCalling = (ms) => isCallDay(ms) && inHours(ms);

/** El texto, con el nombre del día. */
const say = (text) => text.replace('{dia}', DAY_NAME);
const fileOf = (id) => `voice/m-${id}.m4a`;
const rows = (map) => Object.entries(map).map(([id, text]) => ({ id, text, file: fileOf(id) }));
/** Todo lo que se oye en las llamadas: [{ id, text, file }]. */
export const CALL_LINES = [...TRIPS.flatMap((t) => [...SPOKEN, ...ASIDES].filter((part) => t[part]).map((part) => ({ id: `${t.id}-${part}`, text: say(t[part]), file: fileOf(`${t.id}-${part}`) }))), ...Object.values(ENDS).flatMap(rows)];

export class Call {
  #back = false; // ya se le recordó, desde que se abrió el juego, que hay una a medias
  /** load() y save(llamada): lo guardado. started() y since(): si ya se conoce a Tessa, y desde qué día. busy(): si está de visita, no llama. game(): qué hay a medias en su lugar, { call: el día en que empezó }, o null. now(): la hora. */
  constructor(from) { this.from = { now: () => Date.now(), busy: () => false, since: () => 0, ...from }; }

  /** Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas. */
  get #saved() { return cleanCall(this.from.load()); }
  #note(patch) { this.from.save({ ...this.#saved, ...patch }); }
  /** La de esta semana, o null. */
  get #now() { const call = this.#saved, { day } = clockAt(this.from.now()); return call.step && day >= call.day && day < call.day + WEEK ? call : null; }
  get #going() { const call = this.#now; return !!call && (call.step === FIRST || call.step === AGAIN); }

  /** De cuál se trata (trips.js), con su ciudad: { ...llamada, place, zone, day }. */
  get trip() { const { id, day } = this.#saved, t = TRIPS.find((x) => x.id === id), { name, zone } = CITIES[t.city]; return { ...t, ...DRAFT.llamada[id], place: name, zone, day }; }
  /** Qué hora es allá. */
  get hour() { try { return new Intl.DateTimeFormat('es-CL', { timeZone: this.trip.zone, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).format(this.from.now()); } catch { return ''; } }

  /** ¿Ya se la conoce, y no está aquí mismo de visita? */
  get #away() { return this.from.started() && !this.from.busy(); }
  /** Lo que toca decir en el inicio, o null: 'over' se despide · 'back' quedó una a medias, y se avisa al abrir el juego · 'ask' invita, una vez por semana. */
  get notice() {
    if (!this.#away) return null;
    const call = this.#now, now = this.from.now(), { day } = clockAt(now);
    if (call && (call.step === BETWEEN || call.step === OVER || (this.#going && (!this.#kept || this.late)))) return 'over';
    if (this.#going) return this.#back ? null : 'back';
    return isCalling(now) && call?.day !== day && this.from.since() && this.from.since() < day ? 'ask' : null;
  }
  /** Ya se mostró. */
  told(what) { if (what === 'back') this.#back = true; else if (what === 'over') this.#note({ step: DONE }); }
  /** Llega la invitación: desde aquí cuenta como la de esta semana. */
  ask() { const { day } = clockAt(this.from.now()), call = this.#saved, { id } = nextTrip(call); this.#note({ day, step: ASKED, id, said: [], seen: { ...call.seen, [id]: day } }); }

  /** ¿Quedó algo a medias de un día que ya terminó? Se acaba al volver al inicio (close). */
  get late() { const { step, day } = this.#saved, left = this.from.game(); return (step === FIRST || step === AGAIN || !!left) && !openOn(left?.call ?? day, this.from.now()); }
  /** Se acabó por la hora: Tessa se despide, si es la de esta semana. */
  close() { const { step, day } = this.#saved; if ((step === FIRST || step === AGAIN) && !openOn(day, this.from.now())) this.hangUp(); }

  /** ¿Está ahí la partida que se empezó? */
  get #kept() { return this.from.game()?.call === this.#saved.day; }
  /** Lo que se puede tocar en el inicio, sin que insista: 'back' seguir la que quedó a medias · 'ask' jugar, si se dijo que no; o null. */
  get open() {
    if (!this.#away) return null;
    if (this.#going) return this.#kept && !this.late ? 'back' : null;
    return this.#now?.step === ASKED && isCalling(this.from.now()) ? 'ask' : null;
  }

  /** Con quiénes se jugó la última vez, para que no sean los mismos. */
  get foes() { return this.#saved.foes; }
  /** Se acepta. */
  begin(foes) { this.#back = true; this.#note({ step: FIRST, foes }); }
  /** Terminó una partida. */
  ended() { this.#note({ step: this.#saved.step === FIRST ? BETWEEN : OVER }); }
  /** ¿Se puede pedir la revancha? Una sola, y mientras no sean las 23:00. */
  get rematch() { const { step, day } = this.#saved; return (step === FIRST || step === BETWEEN) && openOn(day, this.from.now()); }
  /** ¿Se está jugando la revancha? */
  get isAgain() { return this.#saved.step === AGAIN; }
  again() { this.#note({ step: AGAIN }); }
  /** Se cortó, o no se quiso revancha: ya no hay más hasta la semana que viene. */
  hangUp() { if (this.#saved.step < OVER) this.#note({ step: OVER }); }

  /** Lo que le queda por decir en la mesa: { parte: { id, text, file } }. */
  get lines() {
    const { step, said } = this.#saved, t = this.trip, parts = step === AGAIN ? ['again'] : ['hello', 'tale', ...ASIDES, 'later'].filter((part) => t[part]);
    return Object.fromEntries(parts.filter((part) => !said.includes(part)).map((part) => [part, this.line(part, t)]));
  }
  line(part, t = this.trip) { return { id: `${t.id}-${part}`, text: say(t[part]), file: DRAFT.llamada[t.id]?.[part] ? null : fileOf(`${t.id}-${part}`) }; }
  /** Ya lo dijo: si se cierra el juego y se vuelve, no lo repite. */
  say(part) { this.#note({ said: [...this.#saved.said, part] }); }
  /** Lo que grita al final, de lo que no se ha oído en tres meses; o null. how: 'win' | 'lose' | 'tie' */
  shout(how, rng = Math.random) {
    const { ends, day } = this.#saved, fresh = rows(ENDS[how]).filter((x) => !(day - ends[x.id] < REST)), line = fresh[Math.floor(rng() * fresh.length)];
    if (!line) return null;
    this.#note({ ends: { ...ends, [line.id]: day } });
    return line;
  }
}
