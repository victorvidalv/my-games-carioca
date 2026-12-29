// La visita de Tessa, para la app: si está hoy, qué aviso toca, si se sienta de pareja y cuántos días faltan. Une el motor (visit.js) con lo que la app le presta. Las pantallas están en ui/.
// Todo lo de Tessa vive en esta carpeta: lo que exclama en el Tour (voice.js, cheer.js), lo que dice jugando de pareja (partner.js) y sus poses (poses.js). Las cartas son aparte: js/letters.
import { dayOf } from '../week/calendar.js';
import { cleanVisit, daysUntil, eveOf, isVisiting, nightOf, noticeFor } from './visit.js';

/** Con qué personaje se sienta: el suyo, que está entre los de Parejas (VISITORS, en people/skins.js). */
export const TESSA_ID = 'tessa';

export class Visit {
  #staying = false; // a las 23:00 se estaba jugando: espera a que se vuelva al inicio
  /** load() y save(visita): lo guardado. started(): si ya terminó la primera ciudad del Tour. now(): la hora. */
  constructor(from) { this.from = { now: () => Date.now(), ...from }; }

  /** Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas. */
  get #saved() { return cleanVisit(this.from.load()); }
  #note(patch) { this.from.save({ ...this.#saved, ...patch }); }
  get #today() { return dayOf(this.from.now()); }

  /** ¿Está hoy en la ciudad? Desde las 8:00 hasta las 23:00 o, si se está jugando a esa hora, hasta volver al inicio. */
  get here() { return this.from.started() && (isVisiting(this.from.now()) || (this.#staying && !!nightOf(this.from.now()))); }
  /** De qué sábado es la visita, aunque ya sea la madrugada del domingo. Sólo tiene sentido si está. */
  get day() { return nightOf(this.from.now()) ?? this.#today; }
  /** Se abrió una mesa (true) o se volvió al inicio (false). */
  stay(playing) { this.#staying = playing && this.here; }
  /** Cuántos días faltan para que pase, 0 si es hoy; null si todavía no se la conoce. */
  get days() { return this.from.started() ? daysUntil(this.from.now()) : null; }
  /** Los viernes, el sábado que viene, contado de corrido; los demás días, null. */
  get eve() { return this.from.started() ? eveOf(this.from.now()) : null; }
  /** Desde qué día se la conoce, o 0. */
  get since() { return this.#saved.since ?? 0; }
  /** El aviso que toca (visit.js), o null. */
  get notice() {
    if (!this.from.started()) return null;
    if (!this.#saved.since) this.#note({ since: this.#today });
    return noticeFor(this.#saved, this.from.now());
  }
  /** Ya se mostró. */
  told(what) { this.#note(what === 'bye' ? { bye: this.day } : { told: this.#today }); }

  /** ¿Se la eligió de pareja? Vale por el día: mañana vuelve la de siempre. */
  get seated() { return this.here && this.#saved.sat === this.day; }
  seat(yes) { this.#note({ sat: yes ? this.day : 0 }); }
  /** ¿Ya terminó? Si se está jugando con ella, espera, pero no hay otra partida. */
  get over() { return !isVisiting(this.from.now()); }
  /** ¿La partida a medias con ella es de la visita de ahora? La de una que ya terminó se acaba. */
  get holds() { return this.here && this.#saved.played === this.day; }
  /** Se jugó con ella: de pareja o a su lado. */
  played() { if (this.here) this.#note({ played: this.day }); }
}
