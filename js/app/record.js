// Lo que queda anotado de cada partida: cuántas se han jugado, cuánto rato y cuándo (plays.js), y cómo terminaron las últimas, que los rivales recuerdan (history.js).
// Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas.
import { addGame, cleanHistory } from './history.js';
import { addPlay, addTime, openPlays, touchPlay } from './plays.js';
import { hasPlayed } from './progress.js';
import { Stopwatch } from './stopwatch.js';
import { loadDevice, loadHistory, loadPlays, readAll, saveHistory, savePlays } from './storage.js';

const TICK = 20000; // cada cuánto se anota el tiempo: es lo más que se pierde si el juego se corta

export class Record {
  #seen = null; // por dónde iba la mesa abierta
  #moved = false; // si en ella ya pasó algo
  #watch = new Stopwatch();

  constructor() {
    const plays = openPlays(loadPlays(), hasPlayed(readAll()), Date.now());
    if (plays) savePlays(plays);
    this.#watch.follow(() => this.#time());
    setInterval(() => this.#time(), TICK);
  }

  /** Anota lo jugado desde la última vez. Se cuenta desde que se abrió la mesa, pero sólo si se jugó algo. */
  #time() {
    if (!this.#moved) return;
    const time = this.#watch.take();
    if (time) savePlays(addTime(loadPlays(), loadDevice(), time, Date.now()));
  }

  /** Ya no hay una mesa abierta. */
  close() {
    this.#time();
    this.#watch.stop();
    this.#watch.take(); // si no se jugó nada, mirar la mesa no cuenta
    this.#seen = null;
    this.#moved = false;
  }

  /** La mesa guardó cómo va. Sólo abrirla no es jugar: tiene que haber pasado algún turno. */
  playing({ roundIndex, turnCount }) {
    const now = `${roundIndex}.${turnCount}`, moved = this.#seen !== null && this.#seen !== now;
    this.#seen = now;
    this.#watch.start();
    if (!moved) return;
    this.#moved = true;
    const plays = loadPlays(), next = touchPlay(plays, loadDevice(), Date.now());
    if (next !== plays) savePlays(next);
  }

  /** Terminó una partida. */
  count() {
    this.#time();
    savePlays(addPlay(loadPlays(), loadDevice(), Date.now()));
  }
  /** Lo mismo, y los rivales se acordarán. table y mate: history.js, addGame. */
  ended(state, table, mate) {
    this.count();
    saveHistory(addGame(cleanHistory(loadHistory()), state, table, mate));
  }
}
