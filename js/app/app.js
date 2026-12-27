// Une las pantallas: inicio ↔ el modo que se juega. Guarda los ajustes y le presta a cada modo lo que necesita (#desk); cómo se juega cada uno está en js/modes.
import { SCORING, scoringOf } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { MODES } from '../modes/index.js';
import { describe as describeLeague, MODE as LEAGUE, tripOf } from '../modes/tour/save.js';
import { peekLeague } from '../modes/tour/ui/league.js';
import { cleanCast, getAvatar } from './characters.js';
import { dress } from './dress.js';
import { openSave, setupIn, summary } from './saves.js';
import { stayAwake } from './awake.js';
import { openDeck } from './decks.js';
import { Record } from './record.js';
import { Rewards } from './rewards.js';
import { Trophies } from './trophies.js';
import { cleanSetups, inPairs, keepSetup, openSetups, seated, setupOf } from './setups.js';
import { loadGame, saveGame, clearGame, sortSavedGame, loadLetters, saveLetters, loadSettings, saveSettings, loadVisit, saveVisit } from './storage.js';
import { Letters } from '../letters/index.js';
import { LettersScreen } from '../letters/ui/screen.js';
import { CITIES } from '../talk/cities.js';
import { Visit } from '../tessa/index.js';
import { noticeVoice, showNotice } from '../tessa/ui/notice.js';
import { renderMenu } from '../ui/menu.js';
import { askLevel } from '../ui/ask-level.js';
import { toast } from '../ui/toast.js';
import { showPeople } from '../ui/prizes.js';
import { showProgress } from '../ui/rewards/progress.js';
import { showRewards } from '../ui/rewards/screen.js';
import { showSong } from '../ui/rewards/song.js';
import { setAudio, onSong, play, songTime } from '../audio/index.js';
import { choose, cleanMusic, openMore } from '../audio/playlist.js';

const DEFAULTS = {
  name: 'Tú',
  avatar: 'risa',
  cast: null,  // un personaje o null (nadie) por puesto
  level: null, // el mismo para todos los rivales
  tally: null, // con qué formato se juega
  scoring: null, // el modo: clasica (Individual), torneo (Parejas), invertido (el tour) o eliminatoria (el torneo)
  modes: null, // rivales, nivel y formato de cada modo (setups.js); los de arriba son los del modo elegido
  deck: 'clasico', // el mazo, el mismo en todos los modos (decks.js)
  music: null, // el tema; el primero sale al azar
  at: 0,       // en qué segundo quedó al salir
  paused: false,
  queue: 'todos', // al terminar un tema: todos, estilo o tema
  round: null, // qué temas faltan en la vuelta y cuáles ya sonaron (playlist.js)
  known: null, // los temas que había la última vez, para notar los nuevos
  open: null,  // los que ya se abrieron (rewards.js); se ponen al día al abrir
  volume: .5,
};

const PAIRS = Object.keys(SCORING).find(inPairs);

export class App {
  /**
   * cloud: el avance en línea (cloud.js), para los ajustes.
   * extra: un modo que vive aparte (el juego en línea), o null: { tab, look, door(), attach(app) }. Aquí sólo se le presta la pestaña y la pantalla, y se guarda lo que se gana ahí.
   */
  constructor(root, cloud, extra = null) {
    this.root = root;
    this.cloud = cloud;
    this.extra = extra;
    this.inExtra = false; // si en el inicio está abierta su pestaña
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
    this.record = new Record();
    this.trophies = new Trophies();
    this.rewards = new Rewards(this.trophies);
    const trip = () => tripOf(openSave(LEAGUE, loadGame(LEAGUE)));
    /** Tessa escribe y viene de visita desde que se termina la primera ciudad del Tour. */
    const started = () => this.trophies.feats.league.dates > 0 || !!trip()?.form.length;
    this.visit = new Visit({ load: loadVisit, save: saveVisit, started });
    this.letters = new Letters({ load: loadLetters, save: saveLetters, name: () => this.#calledAs(), trip, started, days: () => this.visit.days, cityOf: (id) => CITIES.find((c) => c.id === id)?.name ?? '' });
    st.open = this.rewards.songs;
    // Hasta la 1.23 había otros temas, y «Sin música» era uno más.
    if (st.music === 'off') st.paused = true;
    cleanMusic(st);
    onSong((patch) => saveSettings(Object.assign(st, patch)));
    // El iPad puede cerrar la app en segundo plano: al abrirla, la música sigue donde iba.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !this.table && !this.inExtra && !this.celebrating && !document.querySelector('dialog[open]') && this.visit.notice) this.showMenu(); }); // se quedó abierta de un día para otro
    const leave = () => { st.at = songTime().at; saveSettings(st); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
    addEventListener('pagehide', leave);
    sortSavedGame(scoringOf);
    openSetups(st, this.trophies.stars, this.trophies.kept);
    st.deck = openDeck(st.deck, this.trophies.total, this.trophies.kept.mazos).id;
    this.celebrating = false;
    this.opening = true; // hasta que se muestra el primer inicio
    setAudio(this.settings);
    dress(this.settings);
    extra?.attach({
      root,
      me: () => this.#me(),
      /** Ocupa la pantalla con lo suyo ({ destroy() }): mientras tanto no se vuelve a cargar la app. look: { scoring }. */
      take: (screen, look) => { if (this.table !== screen) { this.record.close(); this.table?.destroy(); } this.table = screen; dress({ ...this.settings, ...look }); stayAwake(true); },
      menu: () => { this.inExtra = true; this.showMenu(); },
      playing: (state) => this.record.playing(state),
      finished: (won = false) => { this.record.count(); this.rewards.finished(extra.tab.id, won); },
      /** Lo ganado en ese modo, y lo que suma una partida suya. */
      won: () => this.#wonIn(extra.tab.id),
      award: (state, places, how) => this.trophies.online(extra.tab.id, state, places, how),
    });
  }

  /** calm: sin avisos ni celebraciones, porque enseguida se abre otra cosa. */
  showMenu(calm = false) {
    this.table?.destroy();
    this.table = null;
    this.record.close();
    stayAwake(false);
    const { settings: st, trophies } = this, saves = Object.fromEntries(Object.keys(MODES).map((id) => [id, openSave(id, loadGame(id))]));
    // Lo que está a medias tiene su nivel y su formato, y esos son los del modo hasta que se empiece otro.
    for (const [id, save] of Object.entries(saves)) if (save) Object.assign(st.modes[id], setupIn(save));
    Object.assign(st, setupOf(st, st.scoring));
    const wear = () => dress(this.inExtra ? { ...st, ...this.extra.look } : st);
    wear();
    renderMenu(this.root, {
      settings: st,
      saves: Object.fromEntries(Object.entries(saves).map(([id, save]) => [id, save && summary(save)])),
      league: saves[LEAGUE]?.league ? describeLeague(saves[LEAGUE]) : null,
      stars: trophies.stars,
      reach: trophies.reach,
      feats: trophies.feats,
      kept: trophies.kept,
      guests: trophies.guests,
      fresh: trophies.fresh,
      rewards: this.rewards,
      letters: this.letters,
      visit: this.visit,
      onLetters: () => this.#showLetters(),
      onChange: (s) => { keepSetup(s); saveSettings(s); setAudio(s); wear(); },
      onStart: () => this.#askStart(saves[st.scoring]),
      onResume: () => MODES[st.scoring].resume(this.#desk(st.scoring), saves[st.scoring]),
      onTable: () => peekLeague(saves[LEAGUE].league, this.#me()),
      onRewards: (opener, changed) => showRewards(this.rewards, { settings: st, me: this.#me(), opener, onDeck: (deck) => { st.deck = deck; saveSettings(st); wear(); changed(); }, onChange: changed }),
      cloud: this.cloud,
      extra: this.extra && { tab: this.extra.tab, open: this.inExtra, door: this.extra.door(), onToggle: (open) => { this.inExtra = open; wear(); } },
    });
    trophies.fresh = [];
    if (!calm) this.#greet().then(() => { if (!this.table) this.onMenu?.(); }); // buen momento para instalar una versión nueva y para guardar en línea
  }

  /** Lo que se muestra encima del inicio. Al abrir el juego, una sola cosa: si Tessa tiene algo que decir, lo suyo, y lo ganado espera a la próxima. Después de una partida, lo ganado va primero. */
  async #greet() {
    const { opening } = this;
    this.opening = false;
    if (!(opening && this.visit.notice) && await this.#celebrate(true)) return;
    if (!this.table && this.visit.notice) await this.#tessa(this.visit.notice);
  }
  /** Tessa avisa que está en la ciudad o, el domingo, da las gracias. */
  async #tessa(what) {
    this.celebrating = true;
    this.visit.told();
    const go = await showNotice(what);
    this.celebrating = false;
    noticeVoice(go ? 'go' : what);
    if (go) this.#playWithTessa();
  }
  /** Directo a Parejas, con ella sentada. */
  #playWithTessa() {
    const st = this.settings;
    this.visit.seat(true);
    this.inExtra = false;
    Object.assign(st, setupOf(st, PAIRS));
    saveSettings(st);
    this.showMenu(true);
    this.#askStart(openSave(PAIRS, loadGame(PAIRS)));
  }

  /** Muestra, una sola vez, lo que se ganó jugando: los personajes, después la canción y, al volver al inicio (home), cuánto se avanzó. Devuelve si había algo. */
  async #celebrate(home = false) {
    const { rewards } = this, people = rewards.newPeople, songs = this.#openSongs(), progress = home && rewards.takeProgress();
    if (!people.length && !songs.length && !progress) return false;
    this.celebrating = true;
    if (people.length) { play('win'); await showPeople(people); rewards.toldPeople(people); }
    for (const id of songs) { play('win'); await showSong(id, { settings: this.settings, listen: () => this.#sing(id), left: rewards.nextSong }); rewards.toldSongs([id]); }
    if (progress) await showProgress(progress);
    this.celebrating = false;
    return true;
  }
  /** Las canciones recién abiertas entran a las que suenan. Devuelve cuáles son. */
  #openSongs() {
    const fresh = this.rewards.newSongs;
    if (fresh.length) this.#music(openMore(this.settings, this.rewards.songs));
    return fresh;
  }
  #sing(id) { this.#music({ ...choose(this.settings, id), paused: false }); }
  #music(patch) { Object.assign(this.settings, patch); saveSettings(this.settings); setAudio(this.settings); }

  #wonIn(id) { const { stars, kept, feats, fresh } = this.trophies; return { stars: stars[id], kept, feats, fresh: fresh.filter((x) => x.scoring === id) }; }

  /** Las cartas de Tessa, en su propia pantalla. */
  #showLetters() {
    this.table = new LettersScreen(this.root, this.letters, { name: this.#calledAs(), onExit: () => this.showMenu() });
    this.table.start();
  }
  /** El nombre que puso quien juega, o ''. */
  #calledAs() { const name = this.settings.name.trim(); return name === DEFAULTS.name ? '' : name; }

  /** Nombre y avatar de la persona, según los ajustes. */
  #me() { return { name: this.settings.name.trim() || 'Tú', character: getAvatar(this.settings.avatar).id }; }

  /** Empezar pregunta el formato y la dificultad, con lo último que se eligió en ese modo ya marcado. Si hay algo a medias en ese modo se pierde, y ahí mismo se confirma. */
  async #askStart(saved) {
    const { scoring, level, tally } = this.settings, { ask, begin } = MODES[scoring], desk = this.#desk(scoring);
    const going = saved && saved.game?.state.phase !== 'gameEnd' ? summary(saved) : null;
    const picked = await askLevel({ title: ask.title, rule: SCORING[scoring].about, about: ask.about, scoring, going: going && { what: ask.going, where: going.label }, level, tally });
    if (!picked) return;
    desk.wear(picked);
    begin(desk, saved);
  }

  /** Lo que la app le presta a un modo mientras se juega. */
  #desk(mode) {
    const { root, settings: s, trophies, rewards, record, visit } = this;
    return {
      root, settings: s, trophies, visit,
      me: () => this.#me(),
      /** El inicio recuerda lo último que se jugó en cada modo, también si era algo guardado. patch: { cast, level, tally }, lo que corresponda. */
      wear: (patch) => {
        Object.assign(s, setupOf(s, mode), patch);
        if (patch.cast) s.cast = seated(s.cast, mode, trophies.stars[mode], trophies.kept);
        keepSetup(s);
        saveSettings(s);
        dress(s);
      },
      /** Pone una pantalla ({ start(), destroy() }) y la echa a andar. */
      show: (screen, ...how) => { this.table = screen; stayAwake(true); screen.start(...how); },
      /** Celebra lo que se abrió, en una pausa entre dos partidas. */
      celebrate: () => this.#celebrate(),
      /** Antes de empezar otra cosa sin pasar por el inicio: celebra lo que se abrió y saca lo que había. */
      clear: async () => { await this.#celebrate(); this.table?.destroy(); },
      save: (data) => {
        if (!data) return clearGame(mode);
        saveGame(mode, data);
        if (data.state) record.playing(data.state);
      },
      /** Terminó una partida. mate: el puesto de la pareja, que gana con la persona. */
      ended: (state, table, mate = null) => {
        record.ended(state, table, mate);
        rewards.finished(mode, table.every(({ player, place }) => (player === 0 || player === mate ? place === 1 : place > 1)));
      },
      exit: (said) => { this.showMenu(); if (said) toast(said, 2200); },
    };
  }
}
