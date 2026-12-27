// La visita de Tessa, para la app: si está hoy, qué aviso toca, si se sienta de pareja y cuántos días faltan. Une el motor (visit.js) con lo que la app le presta. Las pantallas están en ui/.
// Todo lo de Tessa vive en esta carpeta: lo que exclama en el Tour (voice.js, cheer.js), lo que dice jugando de pareja (partner.js) y sus poses (poses.js). Las cartas son aparte: js/letters.
import { cleanVisit, dayOf, daysUntil, isSaturday, noticeFor } from './visit.js';

/** Con qué personaje se sienta: el suyo, que está entre los de Parejas (VISITORS, en people/skins.js). */
export const TESSA_ID = 'tessa';

export class Visit {
  /** load() y save(visita): lo guardado. started(): si ya terminó la primera ciudad del Tour. now(): la hora. */
  constructor(from) { this.from = { now: () => Date.now(), ...from }; }

  /** Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas. */
  get #saved() { return cleanVisit(this.from.load()); }
  #note(patch) { this.from.save({ ...this.#saved, ...patch }); }
  get #today() { return dayOf(this.from.now()); }

  /** ¿Está hoy en la ciudad? */
  get here() { return isSaturday(this.from.now()) && this.from.started(); }
  /** Cuántos días faltan para que pase, 0 si es hoy; null si todavía no se la conoce. */
  get days() { return this.from.started() ? daysUntil(this.from.now()) : null; }
  /** El aviso que toca (visit.js), o null. */
  get notice() {
    if (!this.from.started()) return null;
    if (!this.#saved.since) this.#note({ since: this.#today });
    return noticeFor(this.#saved, this.from.now());
  }
  told() { this.#note({ told: this.#today }); }

  /** ¿Se la eligió de pareja? Vale por el día: mañana vuelve la de siempre. */
  get seated() { return this.here && this.#saved.sat === this.#today; }
  seat(yes) { this.#note({ sat: yes ? this.#today : 0 }); }
  /** Se empezó una partida con ella. */
  played() { if (this.here) this.#note({ played: this.#today }); }
}
