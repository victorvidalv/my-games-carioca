// Une las pantallas: menú ↔ mesa. También guarda ajustes y partida.
import { Game } from '../engine/game.js';
import { gameRounds, lengthOf, LENGTHS } from '../engine/rules.js';
import { SCORING, scoringOf } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { CHARACTERS, cleanCast, seatCast, getCharacter, getAvatar, nameRivals, showMode } from './characters.js';
import { setBack } from '../ui/deck.js';
import { renderMenu } from '../ui/menu.js';
import { TableController } from './table.js';
import { askNewGame } from '../ui/dialogs.js';
import { stayAwake } from './awake.js';
import { cleanStars, newStars, addStars } from './stars.js';
import { addGame, cleanHistory } from './history.js';
import { cleanSetups, keepSetup } from './setups.js';
import { loadHistory, saveHistory, loadStars, saveStars, loadGame, saveGame, clearGame, sortSavedGame, loadSettings, saveSettings } from './storage.js';
import { toast } from '../ui/toast.js';
import { setAudio, onSong } from '../audio/index.js';
import { getTheme } from '../audio/songs.js';

const DEFAULTS = {
  name: 'Tú',
  avatar: 'risa',
  cast: null,  // un personaje o null (nadie) por puesto
  level: null, // el mismo para todos los rivales
  length: null, // corta, normal o larga
  scoring: null, // clasica, torneo o invertido
  modes: null, // rivales, nivel y largo de cada modo (setups.js); los de arriba son los del modo elegido
  music: 'brisa',
  paused: false,
  queue: 'estilo', // al terminar un tema: tema, estilo o todos
  volume: .5,
};

/** Los rivales son los del modo. La mesa toma el color del nivel, y cada modo tiene los suyos (css/base.css); el reverso de las cartas y la barra del sistema la siguen. */
function dress({ level, scoring }) {
  showMode(scoring);
  const root = document.documentElement;
  if (root.dataset.level === level && root.dataset.scoring === scoring) return;
  Object.assign(root.dataset, { level, scoring });
  setBack(level, scoring);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FELT[scoring][level]);
}
const FELT = {
  clasica: { facil: '#1c3348', normal: '#0e3b2a', dificil: '#3b2940', experto: '#482425' },
  torneo: { facil: '#0d383c', normal: '#2f341b', dificil: '#2d2d4b', experto: '#422b19' },
  invertido: { facil: '#29343f', normal: '#3a3027', dificil: '#3a2d39', experto: '#48242f' },
};

export class App {
  constructor(root) {
    this.root = root;
    this.settings = loadSettings(DEFAULTS);
    // La versión 1.12 guardaba sólo si se jugaba la escala real.
    if (!Object.hasOwn(LENGTHS, this.settings.length)) this.settings.length = this.settings.real ? 'larga' : 'corta';
    delete this.settings.real;
    this.settings.scoring = scoringOf(this.settings.scoring);
    // Hasta la 1.19 cada rival tenía su nivel: queda el del primero que estaba elegido.
    const { settings: st } = this;
    st.cast = cleanCast(st.cast);
    if (!Object.hasOwn(LEVELS, st.level)) st.level = st.castLevels?.[st.cast.find(Boolean)];
    if (!Object.hasOwn(LEVELS, st.level)) st.level = 'normal';
    delete st.castLevels;
    cleanSetups(st);
    // Hasta la 1.23 había otros temas, y «Sin música» era uno más.
    if (!getTheme(st.music)) Object.assign(st, { paused: st.music === 'off', music: DEFAULTS.music });
    onSong((music) => { st.music = music; saveSettings(st); });
    sortSavedGame(scoringOf);
    this.stars = Object.fromEntries(Object.keys(SCORING).map((id) => [id, cleanStars(loadStars(id))]));
    this.fresh = []; // estrellas ganadas que el inicio todavía no muestra
    setAudio(this.settings);
    dress(this.settings);
  }

  showMenu() {
    this.table?.destroy();
    this.table = null;
    stayAwake(false);
    const saves = Object.fromEntries(Object.keys(SCORING).map((id) => [id, this.#saved(id)]));
    const current = () => saves[this.settings.scoring];
    renderMenu(this.root, {
      settings: this.settings,
      saves,
      stars: this.stars,
      fresh: this.fresh,
      onChange: (s) => { keepSetup(s); saveSettings(s); setAudio(s); dress(s); },
      onStart: () => this.#askStart(current()),
      onResume: () => this.#resume(current()),
    });
    this.fresh = [];
    this.onMenu?.(); // buen momento para instalar una versión nueva
  }

  /** Partida terminada: guarda el resultado y las estrellas nuevas, y las devuelve para celebrarlas. */
  #award(game) {
    saveHistory(addGame(cleanHistory(loadHistory()), game.state, game.ranking));
    const id = scoringOf(game.state.scoring), won = newStars(this.stars[id], game.state, game.places);
    if (won.length) {
      this.stars[id] = addStars(this.stars[id], won);
      this.fresh.push(...won.map((w) => ({ ...w, scoring: id })));
      saveStars(id, this.stars[id]);
    }
    return won;
  }

  /** La partida a medias de un modo: { game, ui }, o null si no hay o no se puede leer. */
  #saved(scoring) {
    const data = loadGame(scoring);
    try { return data && { game: Game.restore(data.state), ui: data.ui }; } catch { return null; }
  }

  /** Empezar otra borra la guardada de ese modo: primero se pregunta. */
  async #askStart(saved) {
    if (!saved || saved.game.state.phase === 'gameEnd') return this.#start();
    const choice = await askNewGame(saved.game);
    if (choice === 'new') this.#start();
    else if (choice === 'resume') this.#resume(saved);
  }

  /** Otra partida con los mismos rivales, niveles, rondas y puntuación. */
  #rematch({ state }) {
    this.table.destroy();
    this.#open(Game.create({
      players: state.players.map((p) => ({ ...p })), rounds: gameRounds(lengthOf(state.rounds), state.scoring), scoring: state.scoring,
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
      players.push({ name: getCharacter(id, s.scoring).name, cpu: true, level: s.level, character: id });
    }
    const game = Game.create({
      players,
      rounds: gameRounds(s.length, s.scoring),
      scoring: s.scoring,
      seed: crypto.getRandomValues(new Int32Array(1))[0],
    });
    this.#open(game);
  }

  #resume({ game, ui }) {
    try {
      // Partidas guardadas antes de que hubiera personajes: se les asigna uno a cada rival.
      game.state.players.filter((p) => p.cpu).forEach((p, i) => {
        if (!p.character) p.character = CHARACTERS[i].id;
      });
      nameRivals(game.state);
      Object.assign(game.state.players[0], this.#me()); // pudo cambiarlos desde el inicio
      this.#open(game, ui);
    }
    catch { clearGame(scoringOf(game.state.scoring)); this.showMenu(); }
  }

  /** El inicio recuerda lo último que se jugó en cada modo, también si era una partida guardada: rivales, nivel, largo y puntuación. */
  #remember({ players, rounds, scoring }) {
    const rivals = players.filter((p) => p.cpu), s = this.settings;
    s.cast = seatCast(s.cast, rivals.map((p) => p.character));
    if (Object.hasOwn(LEVELS, rivals[0]?.level)) s.level = rivals[0].level;
    s.scoring = scoringOf(scoring);
    if (s.scoring !== 'invertido') s.length = lengthOf(rounds); // el invertido no elige largo: queda el que había
    keepSetup(s);
    saveSettings(s);
    dress(s);
  }

  #open(game, ui) {
    this.#remember(game.state);
    const mode = scoringOf(game.state.scoring);
    this.table = new TableController(this.root, game, {
      ui,
      onSave: (data) => (data ? saveGame(mode, data) : clearGame(mode)),
      onFinish: () => this.#award(game),
      onExit: (saved) => { this.showMenu(); if (saved) toast('Partida guardada', 2200); },
      onRematch: () => this.#rematch(game),
    });
    stayAwake(true);
    this.table.start();
  }
}
