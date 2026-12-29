// Las cartas de Tessa, para la app: qué hay en el correo, abrir y contestar. Une el motor (engine.js) con los textos (story.js) y con lo que la app le presta. Las pantallas están en ui/.
// Todo lo de las cartas vive en esta carpeta; de afuera sólo la conocen js/app/app.js, el inicio y js/save, que las guarda.
import { compose, visitLine } from './compose.js';
import { answer, cleanLetters, mailbox, mend, openNext } from './engine.js';
import { LETTERS } from './story.js';
import { worded } from './tour.js';

export class Letters {
  /**
   * load() y save(cartas): lo guardado. name(): cómo se llama quien juega, o ''. started(): si ya terminó la primera ciudad del Tour. trip(): en qué va su tour (engine.js, recallOf) o null.
   * cityOf(id) y nameOf(id): el nombre de una ciudad y de un rival. post: el correo, { came, next } (js/week/calendar.js, POST). days(): en cuántos días pasa Tessa por aquí (js/tessa), o null. note(qué, cuál): para anotar que se abrió o se contestó una. now(): la hora.
   */
  constructor(from) { this.from = { now: () => Date.now(), note: () => {}, ...from }; }

  /** Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas. */
  get #all() {
    const saved = cleanLetters(this.from.load()), all = mend(saved, this.from.now());
    if (all !== saved) this.from.save(all);
    return all;
  }
  /** { read, waiting }: cuántas se han leído y cuántas hay por abrir (engine.js). */
  get mail() { return mailbox(this.#all, { started: this.from.started(), total: LETTERS.length, now: this.from.now(), came: this.from.post.came }); }
  /** Si ya empezó la correspondencia: hay algo leído o por leer. Antes de eso no hay buzón. */
  get begun() { const { read, waiting } = this.mail; return read + waiting > 0; }

  /** Abre la que llegó y devuelve su número, o null si no hay. */
  open() {
    const { read, waiting } = this.mail;
    if (!waiting) return null;
    this.from.save(openNext(this.#all, this.from.trip(), this.from.now(), worded));
    this.from.note('letter', LETTERS[read].id);
    return read;
  }
  /** Una carta ya leída: su postal, lo que dice, cuándo se abrió y lo que se le puede contestar. visit: cuándo pasa por aquí, sólo en la más nueva y contado desde hoy. replies es null si ya no se puede: se abrió la siguiente. */
  read(i) {
    const { read } = this.#all, { id, place, country, replies } = LETTERS[i];
    return { id, place, country, at: read[i].at, ...compose(i, read, this.from.name(), this.from.cityOf, this.from.post.next(read[i].at), this.from.nameOf), visit: i === read.length - 1 ? visitLine(this.from.days?.() ?? null) : '', reply: replies.find((r) => r.id === read[i].reply) ?? null, replies: i === read.length - 1 ? replies : null };
  }
  /** Contesta la última; null, para arrepentirse. */
  answer(id) {
    const { read } = this.#all;
    this.from.save(answer(this.#all, id));
    if (id && read.length) this.from.note('reply', `${LETTERS[read.length - 1].id}.${id}`);
  }
}
