// El Solitario: une su puerta en el inicio (ui/door.js), la mesa (ui/table.js) y lo que se guarda (save.js).
// Como Online, el resto del juego no lo conoce: main.js se lo entrega a la app, que sólo le presta la pestaña y la pantalla (attach).
import { SOLITAIRE } from '../../engine/names.js';
import { newSeed } from '../../engine/rng.js';
import { clearGame, loadDevice, loadGame, loadSolo, saveGame, saveSolo } from '../../save/storage.js';
import { bestRun, dayOf, dealOf, hasDay, runAt } from './daily.js';
import { pickDare } from './dares.js';
import { countSolo, soloGains } from './feats.js';
import { Game, openGame } from './game.js';
import { addLeft, addWon, beaten, cleanSolo, nextDeal, readSolo } from './save.js';
import { labelOf, soloDoor } from './ui/door.js';
import { askStart } from './ui/start.js';
import { SoloTable } from './ui/table.js';

export const MODE = SOLITAIRE;
const DAY = `${MODE}-dia`; // el del día se guarda aparte, para no pisar lo que esté a medias
const SONG_EVERY = 4; // un solitario es corto: cuatro ganados suman como una partida para las canciones y las medallas

export class Solitario {
  #greeted = null; // con qué modo y nivel se saludó: sólo se repite si cambian
  #fresh = []; // logros que el inicio todavía no muestra

  get tab() { return { id: MODE, icon: 'spade', name: 'Solitario', motto: 'Tú y las cartas, con calma', going: !!this.#saved() || !!this.#daily().game?.started, stays: true }; }
  get look() { return { scoring: MODE }; }
  /** Las estrellas que dan sus logros. */
  get stars() { return countSolo(loadSolo()); }
  /** Los días seguidos, en la mejor racha: para la medalla. */
  get days() { return bestRun(cleanSolo(loadSolo()).days); }

  /** Los que lleva seguidos a hoy. */
  get streak() { return this.#daily().run; }

  /** app: { root, take(pantalla, look), menu(), playing(cómo va, para el diario), play: con qué id se guarda, tessa(ocasión): lo que exclama Tessa, o null, tessaEnds(): lo que dice al resolverlo, ya dibujado, o null, left() al dejar una, counted(canción), celebrate() }. */
  attach(app) { this.app = app; }
  #saved() { return openGame(loadGame(MODE)); }

  door() {
    const game = this.#saved(), fresh = this.#fresh;
    this.#fresh = [];
    return soloDoor({ saved: loadSolo(), game, fresh, on: { start: () => this.#ask(), resume: () => this.#open(game, { greet: 'sigue' }), daily: (late) => this.#playDaily(late) }, daily: () => this.#daily() });
  }

  // ── El del día ──────────────────────────────────────────────────────────

  /** Cómo va el de hoy: { day, level, done, run, best, game: lo que se lleva, o null, late: el de ayer, si quedó a medias }. Se pregunta cada vez, porque el juego puede quedar abierto de un día para otro. */
  #daily() {
    const day = dayOf(Date.now()), { days } = cleanSolo(loadSolo()), saved = openGame(loadGame(DAY)), left = saved && !hasDay(days, saved.day) ? saved : null, done = hasDay(days, day);
    return { day, level: dealOf(day).level, done, run: runAt(days, day), best: bestRun(days), game: left?.day === day ? left : null, late: left?.started && left.day === day - 1 && !done ? left : null };
  }
  /** late: terminar el que quedó de ayer, que cuenta para ayer. */
  #playDaily(late = false) {
    const now = this.#daily(), game = late ? now.late : now.game;
    if (game) return this.#open(game, { greet: game.started ? 'sigue' : null });
    if (now.done) return this.app.menu();
    const { day } = now, { level, seed, facts } = dealOf(day), mode = 'libre';
    this.#open(new Game({ mode, level, seed, par: facts.par, dare: pickDare(facts, { mode, level, turn: day }), day }), { fresh: true, greet: mode });
  }

  // ── Cualquier otro ──────────────────────────────────────────────────────

  async #ask() {
    const game = this.#saved(), solo = cleanSolo(loadSolo()), picked = await askStart({ picked: solo.choice, best: solo.best, going: game?.started ? labelOf(game) : null });
    if (!picked) return;
    this.#leave(game);
    this.#begin(picked);
  }
  /** La que estaba a medias queda como dejada. */
  #leave(game) {
    if (game?.started) { saveSolo(addLeft(loadSolo(), loadDevice())); this.app.left(); }
    clearGame(MODE);
  }
  #begin(choice) {
    const { mode, level } = choice, { seed, facts, turn, solo } = nextDeal(loadSolo(), level, newSeed() >>> 0), dare = pickDare(facts, { mode, level, turn, last: solo.dare });
    saveSolo({ ...solo, choice: { mode, level }, dare: dare.id });
    this.#open(new Game({ mode, level, seed, par: facts.par, dare }), { fresh: true, greet: level === 'experto' ? level : mode });
  }

  #open(game, { fresh = false, greet = null } = {}) {
    const slot = game.day ? DAY : MODE, hello = greet === 'sigue' ? greet : `${game.mode} ${game.level}`, start = { mode: game.mode, level: game.level };
    if (hello === this.#greeted) greet = null;
    this.#greeted = greet === 'sigue' ? this.#greeted : hello;
    const table = new SoloTable(this.app.root, game, {
      fresh, greet, tessa: (occasion) => this.app.tessa(occasion), on: {
        save: (g) => saveGame(slot, { ...g.toJSON(), play: this.app.play }),
        playing: () => this.#playing(game, start),
        won: (g) => this.#won(g, slot),
        exit: (over = false) => { if (over) this.#leave(game); this.app.menu(); },
        other: async () => { await this.app.celebrate(); if (this.app.shows(table)) { this.#leave(this.#saved()); this.#begin(start); } },
        again: () => { const next = new Game({ ...game, ...start }); this.#open(next, { fresh: true }); },
        ask: () => this.#ask(),
      },
    });
    this.app.take(table, this.look);
    this.#playing(game, start);
    table.start();
  }
  /** start: con qué modo empezó. Si después siguió sin límite, los movimientos o el tiempo no alcanzaron. */
  #playing(game, start) {
    this.app.playing({ roundIndex: 0, turnCount: game.made }, {
      known: () => loadGame(game.day ? DAY : MODE)?.play,
      ...(game.day && { slot: 'dia' }),
      facts: () => ({ tally: start.mode, level: start.level, more: { moves: game.made, hints: game.hints, undos: game.undos, dare: game.dareState === true, ...(game.mode !== start.mode && { free: true }), ...(game.day && { day: true }) } }),
    });
  }

  /** Cuenta la ganada, una sola vez, y dice qué dejó. */
  #won(game, slot) {
    const before = loadSolo(), record = beaten(before, game), best = cleanSolo(before).best[`${game.mode}.${game.level}`], after = addWon(before, loadDevice(), game), gains = soloGains(before, after);
    saveSolo(after);
    clearGame(slot);
    this.#fresh.push(...gains);
    const mine = Object.values(cleanSolo(after).by[loadDevice()].won).reduce((a, b) => a + b, 0);
    this.app.counted(mine % SONG_EVERY === 0);
    return { record, best, gains, won: readSolo(after).won, run: game.day ? runAt(after.days, game.day) : 0, tessa: this.app.tessaEnds() };
  }
}
