// Las cartas de Tessa, para la app: qué hay en el correo, abrir y contestar. Une el motor (engine.js) con los textos (story.js) y con lo que la app le presta. Las pantallas están en ui/.
// Todo lo de las cartas vive en esta carpeta; de afuera sólo la conocen js/app/app.js y js/app/merge.js, progress.js y storage.js, que las guardan.
import { compose } from './compose.js';
import { answer, cleanLetters, mailbox, mend, openNext } from './engine.js';
import { LETTERS } from './story.js';

export class Letters {
  /**
   * load() y save(cartas): lo guardado. name(): cómo se llama quien juega, o ''. started(): si ya terminó la primera ciudad del Tour. trip(): en qué va su tour (engine.js, recallOf) o null.
   * cityOf(id): el nombre de una ciudad. now(): la hora.
   */
  constructor(from) { this.from = { now: () => Date.now(), ...from }; }

  /** Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas. */
  get #all() {
    const saved = cleanLetters(this.from.load()), all = mend(saved, this.from.now());
    if (all !== saved) this.from.save(all);
    return all;
  }
  /** { read, waiting, days } (engine.js), y on: el día en que llega la próxima, o null. */
  get mail() {
    const { started, now } = this.from, mail = mailbox(this.#all, { started: started(), total: LETTERS.length, now: now() });
    const d = new Date(now());
    return { ...mail, on: mail.days ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + mail.days) : null };
  }
  /** Si ya empezó la correspondencia: hay algo leído o por leer. */
  get begun() { const { read, waiting } = this.mail; return read > 0 || waiting !== null; }

  /** Abre la que llegó y devuelve su número, o null si no hay. */
  open() {
    const { waiting } = this.mail;
    if (waiting !== null) this.from.save(openNext(this.#all, this.from.trip(), this.from.now()));
    return waiting;
  }
  /** Una carta ya leída: su postal, lo que dice, cuándo llegó y lo que se le puede contestar. replies es null si ya no se puede: llegó la siguiente. */
  read(i) {
    const { read } = this.#all, { id, place, country, replies } = LETTERS[i];
    return { id, place, country, at: read[i].at, ...compose(i, read, this.from.name(), this.from.cityOf), reply: replies.find((r) => r.id === read[i].reply) ?? null, replies: i === read.length - 1 ? replies : null, last: i === LETTERS.length - 1 };
  }
  /** Contesta la última; null, para arrepentirse. */
  answer(id) { this.from.save(answer(this.#all, id)); }
}
