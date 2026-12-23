// Une las pantallas: menú ↔ mesa. También guarda ajustes y partida.
import { Game } from '../engine/game.js';
import { ROUNDS } from '../engine/rules.js';
import { CHARACTERS, getCharacter } from './characters.js';
import { renderMenu, roundsOf } from '../ui/menu.js';
import { TableController } from './table.js';
import { loadGame, saveGame, clearGame, loadSettings, saveSettings } from './storage.js';
import { setAudio } from '../audio/index.js';

const DEFAULTS = {
  name: 'Tú',
  cast: ['scarlett', 'charlie'],                                       // rivales elegidos, sin repetir
  castLevels: Object.fromEntries(CHARACTERS.map((c) => [c.id, c.level])),
  roundSet: 'completa',
  rounds: ROUNDS.filter((r) => !r.optional).map((r) => r.id),
  wrapRuns: true,
  realJokers: false,
  layOffSameTurn: false,
  fast: false,
  sound: true,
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
    const saved = loadGame();
    renderMenu(this.root, {
      settings: this.settings,
      canResume: !!saved,
      onChange: (s) => { saveSettings(s); setAudio(s); },
      onStart: () => this.#start(),
      onResume: () => this.#resume(saved),
    });
    this.onMenu?.(); // buen momento para instalar una versión nueva
  }

  #start() {
    const s = this.settings;
    const players = [{ name: s.name.trim() || 'Tú', cpu: false }];
    for (const id of s.cast) {
      players.push({ name: getCharacter(id).name, cpu: true, level: s.castLevels[id], character: id });
    }
    const game = Game.create({
      players,
      rounds: roundsOf(s),
      rules: {
        wrapRuns: s.wrapRuns,
        layOffSameTurn: s.layOffSameTurn,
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
    });
    this.table.start();
  }
}
