// Une las pantallas: menú ↔ mesa. También guarda ajustes y partida.
import { Game } from '../engine/game.js';
import { gameRounds, lengthOf, LENGTHS } from '../engine/rules.js';
import { LEVELS } from '../ai/levels.js';
import { CHARACTERS, cleanCast, seatCast, getCharacter, getAvatar } from './characters.js';
import { renderMenu } from '../ui/menu.js';
import { TableController } from './table.js';
import { askNewGame } from '../ui/dialogs.js';
import { stayAwake } from './awake.js';
import { cleanStars, newStars, addStars } from './stars.js';
import { addGame, cleanHistory } from './history.js';
import { loadHistory, saveHistory, loadStars, saveStars, loadGame, saveGame, clearGame, loadSettings, saveSettings } from './storage.js';
import { toast } from '../ui/toast.js';
import { setAudio } from '../audio/index.js';

const DEFAULTS = {
  name: 'Tú',
  avatar: 'risa',
  cast: null,  // un personaje o null (nadie) por puesto
  level: null, // el mismo para todos los rivales
  length: null, // corta, normal o larga
  music: 'salon',
  volume: .5,
};

/** La mesa toma el color del nivel (css/base.css); la barra del sistema, el mismo. */
function dress(level) {
  const root = document.documentElement;
  if (root.dataset.level === level) return;
  root.dataset.level = level;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FELT[level]);
}
const FELT = { facil: '#1c3348', normal: '#0e3b2a', dificil: '#3b2940', experto: '#482425' };

export class App {
  constructor(root) {
    this.root = root;
    this.settings = loadSettings(DEFAULTS);
    // La versión 1.12 guardaba sólo si se jugaba la escala real.
    if (!Object.hasOwn(LENGTHS, this.settings.length)) this.settings.length = this.settings.real ? 'larga' : 'corta';
    delete this.settings.real;
    // Hasta la 1.19 cada rival tenía su nivel: queda el del primero que estaba elegido.
    const { settings: st } = this;
    st.cast = cleanCast(st.cast);
    if (!Object.hasOwn(LEVELS, st.level)) st.level = st.castLevels?.[st.cast.find(Boolean)];
    if (!Object.hasOwn(LEVELS, st.level)) st.level = 'normal';
    delete st.castLevels;
    this.stars = cleanStars(loadStars());
    this.fresh = []; // estrellas ganadas que el inicio todavía no muestra
    setAudio(this.settings);
    dress(this.settings.level);
  }

  showMenu() {
    this.table?.destroy();
    this.table = null;
    stayAwake(false);
    const saved = loadGame();
    renderMenu(this.root, {
      settings: this.settings,
      canResume: !!saved,
      stars: this.stars,
      fresh: this.fresh,
      onChange: (s) => { saveSettings(s); setAudio(s); dress(s.level); },
      onStart: () => this.#askStart(saved),
      onResume: () => this.#resume(saved),
    });
    this.fresh = [];
    this.onMenu?.(); // buen momento para instalar una versión nueva
  }

  /** Partida terminada: guarda el resultado y las estrellas nuevas, y las devuelve para celebrarlas. */
  #award(game) {
    saveHistory(addGame(cleanHistory(loadHistory()), game.state, game.totals));
    const won = newStars(this.stars, game.state, game.totals);
    if (won.length) {
      this.stars = addStars(this.stars, won);
      this.fresh.push(...won);
      saveStars(this.stars);
    }
    return won;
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

  /** Otra partida con los mismos rivales, niveles y rondas. */
  #rematch({ state }) {
    this.table.destroy();
    this.#open(Game.create({
      players: state.players.map((p) => ({ ...p })), rounds: gameRounds(lengthOf(state.rounds)),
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
    for (const id of s.cast.filter(Boolean)) {
      players.push({ name: getCharacter(id).name, cpu: true, level: s.level, character: id });
    }
    const game = Game.create({
      players,
      rounds: gameRounds(s.length),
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

  /** El inicio recuerda lo último que se jugó, también si era una partida guardada: rivales, nivel y largo. */
  #remember({ players, rounds }) {
    const rivals = players.filter((p) => p.cpu), s = this.settings;
    s.cast = seatCast(s.cast, rivals.map((p) => p.character));
    if (Object.hasOwn(LEVELS, rivals[0]?.level)) s.level = rivals[0].level;
    s.length = lengthOf(rounds);
    saveSettings(s);
    dress(s.level);
  }

  #open(game, ui) {
    this.#remember(game.state);
    this.table = new TableController(this.root, game, {
      ui,
      onSave: (data) => (data ? saveGame(data) : clearGame()),
      onFinish: () => this.#award(game),
      onExit: (saved) => { this.showMenu(); if (saved) toast('Partida guardada', 2200); },
      onRematch: () => this.#rematch(game),
    });
    stayAwake(true);
    this.table.start();
  }
}
