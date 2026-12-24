// Une las pantallas: menú ↔ mesa. También guarda ajustes y partida.
import { Game } from '../engine/game.js';
import { FULL_GAME } from '../engine/rules.js';
import { CHARACTERS, getCharacter, getAvatar } from './characters.js';
import { renderMenu } from '../ui/menu.js';
import { TableController } from './table.js';
import { askNewGame } from '../ui/dialogs.js';
import { stayAwake } from './awake.js';
import { loadGame, saveGame, clearGame, loadSettings, saveSettings } from './storage.js';
import { setAudio } from '../audio/index.js';

const DEFAULTS = {
  name: 'Tú',
  avatar: 'risa',
  cast: ['scarlett', 'charlie'],                                       // rivales elegidos, sin repetir
  castLevels: Object.fromEntries(CHARACTERS.map((c) => [c.id, c.level])),
  wrapRuns: true,
  realJokers: false,
  fast: false,
  talk: true,
  sound: true,
  voice: true,
  music: 'salon',
  volume: .5,
};

export class App {
  constructor(root) {
    this.root = root;
    this.settings = loadSettings(DEFAULTS);
    setAudio(this.settings);
  }

  showMenu() {
    this.table?.destroy();
    this.table = null;
    stayAwake(false);
    const saved = loadGame();
    renderMenu(this.root, {
      settings: this.settings,
      canResume: !!saved,
      onChange: (s) => { saveSettings(s); setAudio(s); },
      onStart: () => this.#askStart(saved),
      onResume: () => this.#resume(saved),
    });
    this.onMenu?.(); // buen momento para instalar una versión nueva
  }

  /** Empezar otra borra la guardada: primero se pregunta. */
  async #askStart(saved) {
    let game = null;
    try { game = saved && Game.restore(saved.state); } catch { /* ilegible: no hay nada que perder */ }
    if (!game || game.state.phase === 'gameEnd') return this.#start();
    const choice = await askNewGame(game);
    if (choice === 'new') this.#start();
    else if (choice === 'resume') this.#resume(saved);
  }

  /** Otra partida con los mismos rivales, niveles y reglas. */
  #rematch({ state }) {
    this.table.destroy();
    this.#open(Game.create({
      players: state.players.map((p) => ({ ...p })), rounds: FULL_GAME, rules: state.rules,
      seed: crypto.getRandomValues(new Int32Array(1))[0],
    }));
  }

  /** Nombre y avatar de la persona, según los ajustes. */
  #me() {
    return { name: this.settings.name.trim() || 'Tú', character: getAvatar(this.settings.avatar).id };
  }

  #start() {
    const s = this.settings;
    const players = [{ ...this.#me(), cpu: false }];
    for (const id of s.cast) {
      players.push({ name: getCharacter(id).name, cpu: true, level: s.castLevels[id], character: id });
    }
    const game = Game.create({
      players,
      rounds: FULL_GAME,
      rules: {
        wrapRuns: s.wrapRuns,
        fullJokers: { sucia: 1, color: 1, real: s.realJokers ? 4 : 0 },
      },
      seed: crypto.getRandomValues(new Int32Array(1))[0],
    });
    this.#open(game);
  }

  #resume(saved) {
    try {
      const game = Game.restore(saved.state);
      // Partidas guardadas antes de que hubiera personajes: se les asigna uno a cada rival.
      game.state.players.filter((p) => p.cpu).forEach((p, i) => {
        if (!p.character) Object.assign(p, { character: CHARACTERS[i].id, name: CHARACTERS[i].name });
      });
      Object.assign(game.state.players[0], this.#me()); // pudo cambiarlos desde el inicio
      this.#open(game, saved.ui);
    }
    catch { clearGame(); this.showMenu(); }
  }

  #open(game, ui) {
    this.table = new TableController(this.root, game, {
      ui,
      settings: this.settings,
      onSettings: (s) => { saveSettings(s); setAudio(s); },
      onSave: (data) => (data ? saveGame(data) : clearGame()),
      onExit: () => this.showMenu(),
      onRematch: () => this.#rematch(game),
    });
    stayAwake(true);
    this.table.start();
  }
}
