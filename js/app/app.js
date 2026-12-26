// Une las pantallas: menú ↔ mesa. También guarda ajustes y partida.
import { Game } from '../engine/game.js';
import { GAME_ROUNDS } from '../engine/rules.js';
import { byDuel, byLeague, SCORING, scoringOf, TALLIES, tallyOf } from '../engine/scoring.js';
import { ME, isOver, standings } from '../engine/league.js';
import { createTournament } from '../engine/tournament.js';
import { LEVELS } from '../ai/levels.js';
import { CHARACTERS, cleanCast, seatCast, getCharacter, getAvatar, nameRivals, portrait, rosterOf, showMode } from './characters.js';
import { setBack, setDeck } from '../ui/deck.js';
import { renderMenu } from '../ui/menu.js';
import { TableController } from './table.js';
import { TournamentRun, readSaved, describe, MODE as TOURNAMENT } from './tournament-run.js';
import { LeagueRun } from './league-run.js';
import { newLeague, ongoing, readSaved as readLeague, describe as describeLeague, MODE as LEAGUE } from './league-save.js';
import { peekLeague } from '../ui/league.js';
import { askLevel } from '../ui/ask-level.js';
import { stayAwake } from './awake.js';
import { cleanStars, newStars, addStars, totalStars } from './stars.js';
import { addDate, addReach, addWin, atStake, cleanFeats, cleanReach, gains, leagueGains } from './feats.js';
import { newDecks, openDeck } from './decks.js';
import { addGame, cleanHistory } from './history.js';
import { openCast, openedBy } from './unlocks.js';
import { cleanKept, keepOpen } from './kept.js';
import { cleanSetups, keepSetup, openSetups, setupOf } from './setups.js';
import { loadHistory, saveHistory, loadStars, saveStars, loadKept, saveKept, loadGame, saveGame, clearGame, sortSavedGame, loadSettings, saveSettings, loadMet, saveMet, loadFeats, saveFeats } from './storage.js';
import { toast } from '../ui/toast.js';
import { showPrizes } from '../ui/prizes.js';
import { deckPair } from '../ui/deck-picker.js';
import { h } from '../ui/dom.js';
import { setAudio, onSong, play, songTime } from '../audio/index.js';
import { cleanMusic } from '../audio/playlist.js';

const DEFAULTS = {
  name: 'Tú',
  avatar: 'risa',
  cast: null,  // un personaje o null (nadie) por puesto
  level: null, // el mismo para todos los rivales
  scoring: null, // clasica, torneo (la copa), invertido (el tour) o eliminatoria (el torneo)
  modes: null, // rivales y nivel de cada modo (setups.js); los de arriba son los del modo elegido
  deck: 'clasico', // el mazo, el mismo en todos los modos (decks.js)
  music: null, // el tema; el primero sale al azar
  at: 0,       // en qué segundo quedó al salir
  paused: false,
  queue: 'todos', // al terminar un tema: todos, estilo o tema
  round: null, // qué temas faltan en la vuelta y cuáles ya sonaron (playlist.js)
  known: null, // los temas que había la última vez, para notar los nuevos
  volume: .5,
};

/** Los rivales son los del modo. La mesa toma el color del nivel, y cada modo tiene los suyos (css/base.css); el reverso de las cartas y la barra del sistema la siguen. */
function dress({ level, scoring, deck }) {
  showMode(scoring);
  setDeck(deck);
  const root = document.documentElement;
  root.dataset.deck = deck;
  if (root.dataset.level === level && root.dataset.scoring === scoring) return;
  Object.assign(root.dataset, { level, scoring });
  setBack(level, scoring);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FELT[scoring][level]);
}
const FELT = {
  clasica: { facil: '#1c3348', normal: '#0e3b2a', dificil: '#3b2940', experto: '#482425' },
  torneo: { facil: '#0d383c', normal: '#2f341b', dificil: '#2d2d4b', experto: '#422b19' },
  invertido: { facil: '#29343f', normal: '#3a3027', dificil: '#3a2d39', experto: '#48242f' },
  eliminatoria: { facil: '#0c2d4a', normal: '#182748', dificil: '#202245', experto: '#261d41' },
};
/** El nivel de algo guardado. */
const levelOf = ({ league, tournament, game }) => {
  const level = (league ?? tournament)?.level ?? game.state.players.find((p) => p.cpu)?.level;
  return Object.hasOwn(LEVELS, level) ? level : 'normal';
};
const newSeed = () => crypto.getRandomValues(new Int32Array(1))[0];

export class App {
  constructor(root) {
    this.root = root;
    this.settings = loadSettings(DEFAULTS);
    delete this.settings.real; // hasta la 1.51 se elegía cuántas rondas jugar
    delete this.settings.length;
    this.settings.scoring = scoringOf(this.settings.scoring);
    // Hasta la 1.19 cada rival tenía su nivel: queda el del primero que estaba elegido.
    const { settings: st } = this;
    st.cast = cleanCast(st.cast);
    if (!Object.hasOwn(LEVELS, st.level)) st.level = st.castLevels?.[st.cast.find(Boolean)];
    if (!Object.hasOwn(LEVELS, st.level)) st.level = 'normal';
    delete st.castLevels;
    cleanSetups(st);
    // Hasta la 1.23 había otros temas, y «Sin música» era uno más.
    if (st.music === 'off') st.paused = true;
    cleanMusic(st);
    onSong((patch) => saveSettings(Object.assign(st, patch)));
    // El iPad puede cerrar la app en segundo plano: al abrirla, la música sigue donde iba.
    const leave = () => { st.at = songTime().at; saveSettings(st); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
    addEventListener('pagehide', leave);
    sortSavedGame(scoringOf);
    this.stars = Object.fromEntries(Object.keys(SCORING).filter((id) => !byDuel(id)).map((id) => [id, cleanStars(loadStars(id))]));
    this.reach = cleanReach(loadStars(TOURNAMENT)); // en el torneo, hasta dónde se llegó en cada nivel
    this.feats = cleanFeats(loadFeats(), this.reach); // y lo que se ha ganado, para los logros
    this.kept = cleanKept(loadKept(), this.stars, this.feats); // lo que ya se abrió no se vuelve a cerrar
    saveKept(this.kept);
    openSetups(st, this.stars, this.kept);
    st.deck = openDeck(st.deck, this.#total(), this.kept.mazos).id;
    this.fresh = []; // estrellas ganadas y rivales abiertos que el inicio todavía no muestra
    this.prizes = []; // lo que se abrió con ellas y falta celebrar (ui/prizes.js)
    this.celebrating = false;
    setAudio(this.settings);
    dress(this.settings);
  }

  showMenu() {
    this.table?.destroy();
    this.table = null;
    stayAwake(false);
    const saves = Object.fromEntries(Object.keys(SCORING).map((id) => [id, this.#saved(id)]));
    // Lo que está a medias tiene su nivel, y ese es el del modo hasta que se empiece otro.
    const { settings: st } = this;
    for (const [id, save] of Object.entries(saves)) if (save) st.modes[id].level = levelOf(save);
    st.level = st.modes[st.scoring].level;
    dress(st);
    const current = () => saves[st.scoring];
    renderMenu(this.root, {
      settings: this.settings,
      saves: Object.fromEntries(Object.entries(saves).map(([id, save]) => [id, save && this.#summary(save)])),
      league: saves[LEAGUE]?.league ? describeLeague(saves[LEAGUE]) : null,
      stars: this.stars,
      reach: this.reach,
      feats: this.feats,
      kept: this.kept,
      fresh: this.fresh,
      onChange: (s) => { keepSetup(s); saveSettings(s); setAudio(s); dress(s); },
      onStart: () => this.#askStart(current()),
      onResume: () => this.#resume(current()),
      onTable: () => peekLeague(saves[LEAGUE].league, this.#me()),
    });
    this.fresh = [];
    this.#celebrate().then(() => { if (!this.table) this.onMenu?.(); }); // buen momento para instalar una versión nueva
  }

  /** Muestra lo que se abrió con las estrellas recién ganadas, una sola vez. */
  async #celebrate() {
    if (!this.prizes.length) return;
    this.celebrating = true;
    play('win');
    await showPrizes(this.prizes.splice(0));
    this.celebrating = false;
  }

  /** Partida terminada: guarda el resultado y las estrellas nuevas, y las devuelve para celebrarlas. */
  #award(game) {
    saveHistory(addGame(cleanHistory(loadHistory()), game.state, game.ranking));
    const id = scoringOf(game.state.scoring), won = newStars(this.stars[id], game.state, game.places);
    if (won.length) {
      const sum = this.#total();
      const before = this.stars[id], after = this.stars[id] = addStars(before, won), opened = openedBy(id, before, after, this.kept);
      this.fresh.push(...won.map((w) => ({ ...w, scoring: id })), ...opened.map((rival) => ({ scoring: id, opened: rival })));
      this.prizes.push(...opened.map((rival) => ({ tag: 'Nuevo rival', many: 'Nuevos rivales', ...getCharacter(rival, id), art: h('img', { src: portrait(rival, id), alt: '' }) })));
      saveStars(id, this.stars[id]);
      this.#prizeDecks(sum);
    }
    return won;
  }

  /** Estrellas de todos los modos. */
  #total() { return totalStars(this.stars, this.feats); }

  /** Mazos que se abrieron desde que había esa cantidad de estrellas. Con eso queda anotado todo lo nuevo. */
  #prizeDecks(before) {
    this.prizes.push(...newDecks(before, this.#total(), this.kept.mazos).map(({ id, name, color }) => ({ tag: 'Nuevo mazo', many: 'Nuevos mazos', name, color, art: h('div.prize-deck', {}, deckPair(id)) })));
    this.kept = keepOpen(this.kept, this.stars, this.feats);
    saveKept(this.kept);
  }

  /** Lo que el inicio dice de algo guardado. */
  #summary(saved) {
    const level = LEVELS[levelOf(saved)].name;
    if (saved.league) {
      const now = ongoing(saved);
      const lines = [`${level} · ${TALLIES[tallyOf(saved.league)].name}`, `Fecha\u00a0${now?.date}, ${now?.city}`];
      return now && { label: lines.join(' · '), lines, faces: describeLeague(saved).rivals };
    }
    if (saved.tournament) {
      const { where, rival } = describe(saved);
      return { label: `${level} · ${where}`, faces: [rival] };
    }
    const { roundIndex, rounds, players } = saved.game.state;
    return { label: `${level} · Ronda ${roundIndex + 1} de ${rounds.length}`, faces: players.filter((p) => p.cpu) };
  }

  /** Lo que quedó a medias en un modo: { game, ui }, y también tournament o league. En el tour puede ser una copa invertida de antes de la 1.52: { game, ui }. null si no hay o no se puede leer. */
  #saved(scoring) {
    const data = loadGame(scoring);
    if (byDuel(scoring)) return readSaved(data);
    if (byLeague(scoring) && data?.league) return readLeague(data);
    try { return data && { game: Game.restore(data.state), ui: data.ui }; } catch { return null; }
  }

  /** Empezar pregunta la dificultad y, en el tour, el puntaje. Si hay algo a medias en ese modo se pierde, y ahí mismo se confirma. */
  async #askStart(saved) {
    const s = this.settings, { scoring } = s, duel = byDuel(scoring), tour = byLeague(scoring);
    const going = saved && saved.game?.state.phase !== 'gameEnd' ? this.#summary(saved) : null;
    const picked = await askLevel({
      title: duel ? 'Nuevo torneo' : tour ? 'Nuevo tour' : 'Nueva partida', rule: SCORING[scoring].about ?? SCORING[scoring].rule,
      going: going && { what: duel ? 'el torneo que tienes' : saved.league ? 'el tour que tienes' : 'la partida que tienes', where: going.label },
      tally: tour && tallyOf(saved?.league ?? {}), // el del tour anterior
    });
    if (!picked) return;
    s.level = picked.level;
    keepSetup(s);
    saveSettings(s);
    dress(s);
    if (duel) this.#newTournament();
    else if (tour) this.#newLeague(picked.tally, saved?.league);
    else this.#start();
  }

  /** Otra partida con los mismos rivales, niveles y puntuación. Después de una copa invertida guardada viene el tour. */
  async #rematch({ state }) {
    await this.#celebrate();
    this.table.destroy();
    if (byLeague(state.scoring)) return this.#newLeague('copa');
    this.#open(Game.create({
      players: state.players.map((p) => ({ ...p })), rounds: [...GAME_ROUNDS], scoring: state.scoring,
      seed: newSeed(),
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
      rounds: [...GAME_ROUNDS],
      scoring: s.scoring,
      seed: newSeed(),
    });
    this.#open(game);
  }

  async #newTournament() {
    await this.#celebrate();
    this.table?.destroy();
    this.#openTournament({ tournament: createTournament({ ids: rosterOf('eliminatoria'), level: this.settings.level, met: loadMet(), seed: newSeed() }) });
  }

  #openTournament({ tournament, game, ui }) {
    const { level } = tournament, s = this.settings, me = this.#me();
    Object.assign(s, setupOf(s, TOURNAMENT), { level });
    keepSetup(s);
    saveSettings(s);
    dress(s);
    if (game) Object.assign(game.state.players[0], me); // pudo cambiarlos desde el inicio
    this.table = new TournamentRun(this.root, tournament, me, {
      save: (data) => (data ? saveGame(TOURNAMENT, data) : clearGame(TOURNAMENT)),
      duel: ({ state, ranking }) => saveHistory(addGame(cleanHistory(loadHistory()), state, ranking)),
      meet: (id) => saveMet([id, ...loadMet().filter((x) => x !== id)]),
      stake: () => atStake(this.feats, level),
      reach: (n, final) => this.#reached(level, n, final),
      exit: (saved) => { this.showMenu(); if (saved) toast('Torneo guardado', 2200); },
      again: () => this.#newTournament(),
    });
    stayAwake(true);
    this.table.start(game, ui);
  }

  async #newLeague(tally, last = null) {
    await this.#celebrate();
    this.table?.destroy();
    this.#openLeague({ league: newLeague({ level: this.settings.level, tally }, last, newSeed(), this.settings.name) });
  }

  #openLeague({ league, game, ui, step }) {
    const { level } = league, s = this.settings, me = this.#me();
    Object.assign(s, setupOf(s, LEAGUE), { level });
    keepSetup(s);
    saveSettings(s);
    dress(s);
    if (game) Object.assign(game.state.players[0], me); // pudo cambiarlos desde el inicio
    this.table = new LeagueRun(this.root, league, me, {
      save: (data) => saveGame(LEAGUE, data),
      match: ({ state, ranking }) => saveHistory(addGame(cleanHistory(loadHistory()), state, ranking)),
      date: (l) => this.#played(l),
      exit: (saved) => { this.showMenu(); if (saved) toast('Tour guardado', 2200); },
      again: (l) => this.#newLeague(tallyOf(l), l),
    });
    stayAwake(true);
    this.table.start(game, ui, step);
  }

  /** Lo que una fecha suma a los logros del tour. Devuelve los que se completaron. */
  #played(league) {
    const sum = this.#total(), before = this.feats, mine = standings(league).find((r) => r.id === ME);
    this.feats = addDate(before, league.level, mine.form, isOver(league) ? mine.place : null);
    saveFeats(this.feats);
    const moved = leagueGains(before, this.feats);
    this.fresh.push(...moved.map(({ id, lit }) => ({ feat: id, lit, scoring: LEAGUE })));
    this.#prizeDecks(sum);
    return moved.filter((x) => x.done);
  }

  /** Guarda el mejor avance del nivel y, si se ganó el torneo, lo que cuenta para los logros. final: cómo se ganó (readFinal) o null. Devuelve los logros que avanzaron (gains). */
  #reached(level, n, final) {
    this.reach = addReach(this.reach, level, n);
    saveStars(TOURNAMENT, this.reach);
    if (!final) return [];
    const sum = this.#total(), before = this.feats;
    this.feats = addWin(before, level, final);
    saveFeats(this.feats);
    const moved = gains(before, this.feats);
    this.fresh.push(...moved.map(({ id, lit }) => ({ feat: id, lit, scoring: TOURNAMENT })));
    this.#prizeDecks(sum);
    return moved;
  }

  #resume(saved) {
    if (saved.tournament) return this.#openTournament(saved);
    if (saved.league) return this.#openLeague(saved);
    const { game, ui } = saved;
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

  /** El inicio recuerda lo último que se jugó en cada modo, también si era una partida guardada: rivales, nivel y puntuación. */
  #remember({ players, scoring }) {
    const rivals = players.filter((p) => p.cpu), s = this.settings;
    s.cast = seatCast(s.cast, rivals.map((p) => p.character));
    if (Object.hasOwn(LEVELS, rivals[0]?.level)) s.level = rivals[0].level;
    s.scoring = scoringOf(scoring);
    s.cast = openCast(s.cast, s.scoring, this.stars[s.scoring], this.kept);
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
