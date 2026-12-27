// Una partida de Solitario: qué se ha jugado, qué falta y qué cuenta. No sabe de pantallas ni de relojes: el tiempo se lo van sumando.
// Se guarda el reparto y la lista de jugadas, no la mesa: al abrirla se juegan de nuevo, y con eso también vuelve todo lo que se puede deshacer.
import { isDay } from './daily.js';
import { dareState, isDare } from './dares.js';
import { LEVELS, limitOf, MODES } from './levels.js';
import { apply, copyState, deal, finish, isLegal, isWon } from './rules.js';

const VERSION = 1;
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;

export class Game {
  /** how: { mode, level, seed, par, dare, day }. par: en cuántos movimientos se sabe que se gana. day: si es el solitario de un día, cuál (daily.js); si no, 0. */
  constructor({ mode, level, seed, par, dare, day = 0 }) {
    Object.assign(this, { mode, level, seed, par, dare, day, take: LEVELS[level].take, limit: limitOf(mode, level, par) });
    this.restart();
  }
  /** El mismo reparto, desde el principio. */
  restart() {
    this.state = deal(this.seed);
    this.log = [];
    this.past = [];
    this.marks = { empty: 0, aces: 0 }; // en qué movimiento quedó vacía la primera columna y subió el cuarto as
    Object.assign(this, { made: 0, undos: 0, hints: 0, time: 0, over: false });
  }

  get won() { return isWon(this.state); }
  get started() { return this.made > 0; }
  /** Lo que queda, movimientos o ms; null si no hay límite. */
  get left() { return this.limit === null ? null : Math.max(0, this.limit - (this.mode === 'reloj' ? this.time : this.made)); }
  /** Se acabó lo que había, y no alcanzó. */
  get out() { return this.left === 0 && !this.won && !this.finish(); }
  /** Qué falta para terminar, si ya no hay nada que decidir; si no, null. */
  finish() { return this.won ? null : finish(this.state, this.take); }
  get dareState() { return dareState(this, this.won); }
  /** Sin ayuda de ninguna clase. */
  get clean() { return !this.undos && !this.hints; }

  can(move) { return isLegal(this.state, move); }
  /** Juega. free: no cuenta como movimiento, porque lo hizo el juego al completar. Devuelve lo que pasó (apply, en rules.js), o null si no se puede. */
  play(move, free = false) {
    if (!isLegal(this.state, move)) return null;
    this.past.push(copyState(this.state));
    this.log.push(move);
    if (!free) this.made++;
    const what = apply(this.state, move, this.take);
    if (!this.marks.empty && this.state.cols.some(({ up }) => !up.length)) this.marks.empty = this.made;
    if (!this.marks.aces && this.state.homes.every(Boolean)) this.marks.aces = this.made;
    return what;
  }
  /** Vuelve atrás tantas jugadas. Los movimientos hechos no se devuelven. */
  undo(n = 1) {
    if (!this.past.length) return false;
    n = Math.min(n, this.past.length);
    this.state = this.past[this.past.length - n];
    this.past.length -= n;
    this.log.length -= n;
    this.undos++;
    return true;
  }
  /** Sigue sin límite: desde aquí es una partida de Clásico. */
  unlimit() { this.mode = 'libre'; this.limit = null; }

  toJSON() {
    const { mode, level, seed, par, dare, day, log, made, undos, hints, time, marks } = this;
    return { v: VERSION, mode, level, seed, par, dare, log: log.join(' '), made, undos, hints, time: Math.round(time), marks, ...(day && { day }) };
  }
}

/** La partida guardada, o null si no se puede seguir: se juega de nuevo entera, así que si algo no calza, se nota. */
export function openGame(data) {
  if (!data || data.v !== VERSION || !Object.hasOwn(MODES, data.mode) || !Object.hasOwn(LEVELS, data.level) || !Number.isSafeInteger(data.seed) || !isCount(data.par) || !data.par || !isDare(data.dare) || (data.day !== undefined && !isDay(data.day))) return null;
  if (typeof data.log !== 'string' || data.log.length > 20000 || !['made', 'undos', 'hints', 'time'].every((k) => isCount(data[k])) || !isCount(data.marks?.empty) || !isCount(data.marks?.aces)) return null;
  const game = new Game(data);
  try { for (const move of data.log ? data.log.split(' ') : []) if (!game.play(move)) return null; } catch { return null; }
  if (game.won) return null;
  const { made, undos, hints, time, marks } = data;
  return Object.assign(game, { made, undos, hints, time, marks: { empty: marks.empty, aces: marks.aces } });
}
