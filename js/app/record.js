// Lo que queda anotado de cada partida: cuántas se han jugado, cuánto rato y cuándo (plays.js), cómo terminaron las últimas, que los rivales recuerdan (history.js), y el diario para estudiar cómo se juega (journal.js).
// Siempre sobre lo guardado: el juego puede estar abierto en dos pestañas.
import { addGame, cleanHistory } from '../save/history.js';
import { addNote, isOpen, kitOf, leaveGames, logGame } from '../save/journal.js';
import { addPlay, addTime, openPlays, touchPlay } from '../rewards/plays.js';
import { hasPlayed } from '../save/progress.js';
import { RELEASE } from './release.js';
import { newCode } from '../save/save-code.js';
import { Stopwatch } from './stopwatch.js';
import { loadDevice, loadHistory, loadJournal, loadPlays, readAll, saveHistory, saveJournal, savePlays } from '../save/storage.js';

const TICK = 20000; // cada cuánto se anota el tiempo: es lo más que se pierde si el juego se corta
const zone = () => -new Date().getTimezoneOffset();

export class Record {
  #seen = null; // por dónde iba la mesa abierta
  #moved = false; // si en ella ya pasó algo
  #watch = new Stopwatch();
  #game = null; // la partida abierta, para el diario: { id, mode, late, facts, seen, begun, round, time: lo que falta anotar }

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
    if (!time) return;
    savePlays(addTime(loadPlays(), loadDevice(), time, Date.now()));
    if (this.#game) { this.#game.time += time; this.#log(); }
  }

  /** Ya no hay una mesa abierta. */
  close() {
    this.#time();
    this.#watch.stop();
    this.#watch.take(); // si no se jugó nada, mirar la mesa no cuenta
    this.#seen = null;
    this.#moved = false;
    this.#game = null;
  }

  /**
   * La mesa guardó cómo va. Sólo abrirla no es jugar: tiene que haber pasado algún turno.
   * known(): con qué id quedó guardada, si ya venía de antes. facts(): lo que se anota de ella en el diario, como esté en ese momento. slot: en cuál lugar se guarda, si el modo tiene más de uno.
   */
  playing(mode, { roundIndex, turnCount }, { known, facts, slot } = {}) {
    const now = `${roundIndex}.${turnCount}`, moved = this.#seen !== null && this.#seen !== now;
    this.#seen = now;
    this.#watch.start();
    this.#follow(mode, now, roundIndex, known, facts, slot);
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

  // ── El diario ───────────────────────────────────────────────────────────

  /** El id de la partida abierta, para guardarlo con ella; undefined si no hay. */
  get play() { return this.#game?.id; }

  #follow(mode, now, round, known, facts, slot) {
    if (!this.#game) {
      const fresh = now === '0.0', id = fresh ? null : known?.();
      this.#game = { id: id || newCode(), mode, slot, late: !fresh && !id, seen: now, begun: false, round, time: 0 };
      saveJournal(leaveGames(loadJournal(), mode, this.#game.id, slot));
    }
    const game = this.#game, next = game.round !== round, first = !game.begun && game.seen !== now;
    Object.assign(game, { facts, round, begun: game.begun || first });
    if (first || next) this.#log();
  }
  #log(more) {
    const { id, mode, slot, late, facts, begun, time } = this.#game;
    if (!begun) return;
    this.#game.time = 0;
    const row = { id, mode, ...(slot && { slot }), v: RELEASE, kit: kitOf(), tz: zone(), ...(late && { late }) };
    saveJournal(logGame(loadJournal(), row, { ...facts?.(), ...more }, Date.now(), time));
  }

  /** Terminó la partida abierta. how: { end: 'won', 'lost' o 'left', place }. mode y known(): cuál es, si se vuelve sólo a ver cómo terminó. */
  over(how, mode, known) {
    this.#time();
    const id = known?.();
    if (!this.#game && isOpen(loadJournal(), id)) this.#game = { id, mode, time: 0 };
    if (this.#game) { this.#game.begun = true; this.#log(how); }
    this.#game = null;
  }

  /** Se dejó la que había a medias en ese modo. */
  left(mode, slot) { this.#time(); saveJournal(leaveGames(loadJournal(), mode, null, slot)); if (this.#game?.mode === mode && this.#game.slot === slot) this.#game = null; }

  /** Algo que pasó fuera de la mesa. */
  note(kind, what) { saveJournal(addNote(loadJournal(), { kind, what, tz: zone() }, Date.now())); }
}
