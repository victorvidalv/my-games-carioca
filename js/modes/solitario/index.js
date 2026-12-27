// El Solitario: une su puerta en el inicio (ui/door.js), la mesa (ui/table.js) y lo que se guarda (save.js).
// Como Online, el resto del juego no lo conoce: main.js se lo entrega a la app, que sólo le presta la pestaña y la pantalla (attach).
import { newSeed } from '../../engine/rng.js';
import { clearGame, loadDevice, loadGame, loadSolo, saveGame, saveSolo } from '../../app/storage.js';
import { pickDare } from './dares.js';
import { countSolo, soloGains } from './feats.js';
import { Game, openGame } from './game.js';
import { addLeft, addWon, beaten, cleanSolo, nextDeal, readSolo } from './save.js';
import { labelOf, soloDoor } from './ui/door.js';
import { askStart } from './ui/start.js';
import { SoloTable } from './ui/table.js';

export const MODE = 'solitario';
const SONG_EVERY = 4; // un solitario es corto: cuatro ganados suman como una partida para las canciones y las medallas

export class Solitario {
  #greeted = null; // con qué modo y nivel se saludó: sólo se repite si cambian
  #fresh = []; // logros que el inicio todavía no muestra

  get tab() { return { id: MODE, icon: 'spade', name: 'Solitario', motto: 'Tú y las cartas, con calma', going: !!this.#saved(), stays: true }; }
  get look() { return { scoring: MODE }; }
  /** Las estrellas que dan sus logros. */
  get stars() { return countSolo(loadSolo()); }

  /** app: { root, take(pantalla, look), menu(), playing(cómo va, para el diario), play: con qué id se guarda, left() al dejar una, counted(canción), celebrate() }. */
  attach(app) { this.app = app; }
  #saved() { return openGame(loadGame(MODE)); }

  door() {
    const game = this.#saved(), fresh = this.#fresh;
    this.#fresh = [];
    return soloDoor({ saved: loadSolo(), game, fresh, on: { start: () => this.#ask(), resume: () => this.#open(game, { greet: 'sigue' }) } });
  }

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
    const hello = greet === 'sigue' ? greet : `${game.mode} ${game.level}`, start = { mode: game.mode, level: game.level };
    if (hello === this.#greeted) greet = null;
    this.#greeted = greet === 'sigue' ? this.#greeted : hello;
    const table = new SoloTable(this.app.root, game, {
      fresh, greet, on: {
        save: (g) => saveGame(MODE, { ...g.toJSON(), play: this.app.play }),
        playing: () => this.#playing(game, start),
        won: (g) => this.#won(g),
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
      known: () => loadGame(MODE)?.play,
      facts: () => ({ tally: start.mode, level: start.level, more: { moves: game.made, hints: game.hints, undos: game.undos, dare: game.dareState === true, ...(game.mode !== start.mode && { free: true }) } }),
    });
  }

  /** Cuenta la ganada, una sola vez, y dice qué dejó. */
  #won(game) {
    const before = loadSolo(), record = beaten(before, game), best = cleanSolo(before).best[`${game.mode}.${game.level}`], after = addWon(before, loadDevice(), game), gains = soloGains(before, after);
    saveSolo(after);
    clearGame(MODE);
    this.#fresh.push(...gains);
    const mine = Object.values(cleanSolo(after).by[loadDevice()].won).reduce((a, b) => a + b, 0);
    this.app.counted(mine % SONG_EVERY === 0);
    return { record, best, gains, won: readSolo(after).won };
  }
}
