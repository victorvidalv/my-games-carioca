// Lo que queda anotado de cada partida: cuántas se han jugado y cuándo (plays.js), y cómo terminaron las últimas, que los rivales recuerdan (history.js).
// Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas.
import { addGame, cleanHistory } from './history.js';
import { addPlay, openPlays, touchPlay } from './plays.js';
import { hasPlayed } from './progress.js';
import { loadDevice, loadHistory, loadPlays, readAll, saveHistory, savePlays } from './storage.js';

export class Record {
  #seen = null; // por dónde iba la mesa abierta

  constructor() {
    const plays = openPlays(loadPlays(), hasPlayed(readAll()), Date.now());
    if (plays) savePlays(plays);
  }

  /** Ya no hay una mesa abierta. */
  close() { this.#seen = null; }

  /** La mesa guardó cómo va. Sólo abrirla no es jugar: tiene que haber pasado algún turno. */
  playing({ roundIndex, turnCount }) {
    const now = `${roundIndex}.${turnCount}`, moved = this.#seen !== null && this.#seen !== now;
    this.#seen = now;
    if (!moved) return;
    const plays = loadPlays(), next = touchPlay(plays, loadDevice(), Date.now());
    if (next !== plays) savePlays(next);
  }

  /** Terminó una partida. */
  count() { savePlays(addPlay(loadPlays(), loadDevice(), Date.now())); }
  /** Lo mismo, y los rivales se acordarán. table y mate: history.js, addGame. */
  ended(state, table, mate) {
    this.count();
    saveHistory(addGame(cleanHistory(loadHistory()), state, table, mate));
  }
}
