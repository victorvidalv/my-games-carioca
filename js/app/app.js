// Une las pantallas: inicio ↔ el modo que se juega. Guarda los ajustes y le presta a cada modo lo que necesita (#desk); cómo se juega cada uno está en js/modes.
import { CLASSIC } from '../engine/names.js';
import { SCORING, scoringOf } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { MODES } from '../modes/index.js';
import { farCall } from '../modes/parejas/call.js';
import { withTessa } from '../modes/parejas/index.js';
import { LEVEL as CALL_LEVEL } from '../modes/parejas/far.js';
import { describe as describeLeague, known, MODE as LEAGUE, tripOf } from '../modes/tour/save.js';
import { peekLeague } from '../modes/tour/ui/league.js';
import { cleanCast, getAvatar, getCharacter } from '../people/characters.js';
import { dress } from './dress.js';
import { marksOf } from '../rewards/marks.js';
import { cleanAlbum, recall } from '../tessa/album.js';
import { legOf, openSave, setupIn, summary } from '../save/saves.js';
import { cleanHistory, readGame } from '../save/history.js';
import { stayAwake } from './awake.js';
import { openDeck } from '../rewards/decks.js';
import { tableFacts } from '../save/journal.js';
import { Company } from './company.js';
import { Record } from './record.js';
import { Rewards } from './rewards.js';
import { Trophies } from './trophies.js';
import { cleanSetups, inPairs, keepSetup, openSetups, seated, setupOf } from '../save/setups.js';
import { loadCall, loadGame, saveCall, saveGame, clearGame, loadHistory, sortSavedGame, loadLetters, saveLetters, loadSettings, saveSettings, loadVisit, saveVisit, loadEvents, saveEvents, loadPast, savePast, loadAlbum, loadMarks, saveAlbum } from '../save/storage.js';
import { Letters } from '../letters/index.js';
import { LettersScreen } from '../letters/ui/screen.js';
import { Call } from '../tessa/call.js';
import { cityName } from '../tessa/cities.js';
import { Visit } from '../tessa/index.js';
import { showCall } from '../tessa/ui/call.js';
import { farewellLine } from '../tessa/ui/friend.js';
import { watcher } from '../tessa/ui/watch.js';
import { isEarly, POST } from '../week/calendar.js';
import { Events, modeOf } from '../week/events.js';
import { Past } from '../week/history.js';
import { beginEvent, closeEvent, doorOf, resumeEvent } from '../week/index.js';
import { LEVEL as EVENT_LEVEL } from '../week/cast.js';
import { showDoor } from '../week/ui/door.js';
import { closedWords } from '../week/ui/leave.js';
import { exclaim } from '../table/announcer.js';
import { noticeVoice, showNotice } from '../tessa/ui/notice.js';
import { renderMenu } from '../ui/menu.js';
import { askLevel } from '../ui/ask-level.js';
import { homeNote } from '../ui/home-note.js';
import { toast } from '../ui/toast.js';
import { noteOf, showNews } from '../ui/rewards/news.js';
import { showRewards } from '../ui/rewards/screen.js';
import { setAudio, onSong, songTime } from '../audio/index.js';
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
  apart: null, // si lo último que se abrió fue un modo de los que viven aparte (extras), cuál
  known: null, // los temas que había la última vez, para notar los nuevos
  open: null,  // los que ya se abrieron (rewards.js); se ponen al día al abrir
  volume: .5,
};

const CHECK_MS = 20000; // cada cuánto se mira la hora en el inicio
const PAIRS = Object.keys(SCORING).find(inPairs);
const CALL = 'llamada'; // el lugar de la partida a la distancia, aparte de la de Parejas

export class App {
  /**
   * cloud: el avance en línea (cloud.js), para los ajustes.
   * extras: los modos que viven aparte (el Solitario y el juego en línea): { tab, look, door(), attach(app), stars, days }. Aquí sólo se les presta la pestaña y la pantalla, y se guarda lo que se gana ahí. stars: las que da por su cuenta, si da. days: sus días seguidos, si los cuenta.
   */
  constructor(root, cloud, extras = []) {
    this.root = root;
    this.cloud = cloud;
    this.extras = extras;
    this.settings = loadSettings(DEFAULTS);
    delete this.settings.real; // hasta la 1.51 se elegía cuántas rondas jugar
    delete this.settings.length;
    this.settings.scoring = scoringOf(this.settings.scoring);
    this.open = extras.find((x) => x.tab.stays && x.tab.id === this.settings.apart) ?? null; // cuál tiene su pestaña abierta en el inicio; si no, la del modo elegido
    // Hasta la 1.19 cada rival tenía su nivel: queda el del primero que estaba elegido.
    const { settings: st } = this;
    st.cast = cleanCast(st.cast);
    if (!Object.hasOwn(LEVELS, st.level)) st.level = st.castLevels?.[st.cast.find(Boolean)];
    if (!Object.hasOwn(LEVELS, st.level)) st.level = 'normal';
    delete st.castLevels;
    cleanSetups(st);
    this.record = new Record();
    this.trophies = new Trophies(() => extras.reduce((n, x) => n + (x.stars ?? 0), 0), () => Math.max(0, ...extras.map((x) => x.days ?? 0)));
    this.rewards = new Rewards(this.trophies, (kind, what) => this.record.note(kind, what));
    this.#remember(openSave(LEAGUE, loadGame(LEAGUE))?.league);
    const trip = () => tripOf(openSave(LEAGUE, loadGame(LEAGUE)), cleanAlbum(loadAlbum())), { nameOf } = known('');
    /** Tessa escribe y viene de visita desde que se termina la primera ciudad del Tour. */
    const started = () => this.trophies.feats.league.dates > 0 || !!trip()?.form.length;
    this.visit = new Visit({ load: loadVisit, save: saveVisit, started });
    this.call = new Call({ load: loadCall, save: saveCall, started, busy: () => this.visit.here, since: () => this.visit.since, game: () => loadGame(`${PAIRS}-${CALL}`) });
    this.past = new Past({ load: loadPast, save: savePast });
    this.events = new Events({
      load: loadEvents, save: saveEvents, going: (id) => loadGame(`${modeOf(id)}-${id}`)?.event,
      others: { visita: () => (started() ? (this.visit.here ? 'play' : isEarly(Date.now()) ? 'soon' : 'over') : null), llamada: () => (!started() ? null : this.call.open === 'ask' || this.call.notice === 'ask' ? 'play' : this.call.open ?? (isEarly(Date.now()) ? 'soon' : 'over')) },
    });
    this.letters = new Letters({ load: loadLetters, save: saveLetters, name: () => this.#calledAs(), trip, started, post: POST, days: () => this.visit.days, cityOf: cityName, nameOf, note: (kind, what) => this.record.note(kind, what) });
    this.company = new Company({ visit: this.visit, started, trip, name: () => this.#calledAs(), mail: () => this.letters.mail, run: () => Math.max(0, ...extras.map((x) => x.streak ?? 0)) });
    st.open = this.rewards.songs;
    // Hasta la 1.23 había otros temas, y «Sin música» era uno más.
    if (st.music === 'off') st.paused = true;
    cleanMusic(st);
    onSong((patch) => saveSettings(Object.assign(st, patch)));
    // El iPad puede cerrar la app en segundo plano: al abrirla, la música sigue donde iba.
    // Se quedó abierta de un día para otro, o llegó la hora de que Tessa venga o se vaya.
    const onTime = () => { if (!document.hidden && !this.table && (!this.open || this.open.tab.stays) && !this.celebrating && !document.querySelector('dialog[open]') && (this.notice || this.shown !== this.#tessaNow)) this.showMenu(); };
    document.addEventListener('visibilitychange', onTime);
    setInterval(onTime, CHECK_MS);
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
    for (const extra of extras) extra.attach(this.#lend(extra));
  }

  /** Tessa guarda en su álbum cómo va el tour (js/tessa/album.js). Al abrir también, por si se jugó en otro equipo o con una versión que no lo anotaba. rounds: los puntos de cada ronda de la fecha recién terminada. */
  #remember(league, rounds) {
    try {
      const before = loadAlbum(), album = recall(before, league, marksOf(loadMarks(), LEAGUE, 3), rounds);
      if (album.length && JSON.stringify(album) !== JSON.stringify(before)) saveAlbum(album);
    } catch (error) { console.error(error); } // un recuerdo que falla nunca impide seguir jugando
  }

  /** Lo que se le presta a un modo que vive aparte. */
  #lend(extra) {
    const { id } = extra.tab, { record } = this;
    return {
      root: this.root,
      me: () => this.#me(),
      /** Ocupa la pantalla con lo suyo ({ destroy() }): mientras tanto no se vuelve a cargar la app. look: { scoring }. */
      take: (screen, look) => { if (this.table !== screen) { this.record.close(); this.table?.destroy(); } this.table = screen; this.visit.stay(true); dress({ ...this.settings, ...look }); stayAwake(true); },
      shows: (screen) => this.table === screen,
      menu: () => { this.#turnTo(extra); this.showMenu(); },
      /** Cómo va lo que se juega. known() y facts(): para el diario (record.js). */
      playing: (state, about) => this.record.playing(id, state, about),
      /** Tessa mira: exclama algo de esa ocasión, { text, face }, o null si no se la conoce o ya lo dijo hace poco. */
      tessa: (occasion) => (this.company.here ? watcher(exclaim, this.company.wear)(occasion) : null),
      /** Lo que dice al resolver un solitario, ya dibujado; o null. */
      tessaEnds: () => { this.company.finished(); return farewellLine(this.company.farewell({ won: true })) || null; },
      /** Con qué id se guarda la partida abierta, para que siga siendo la misma al volver. */
      get play() { return record.play; },
      /** Terminó una partida contra otros. how: { place, end, known } para el diario, si no basta con saber quién ganó. */
      finished: (won = false, { known, ...how } = {}) => { this.record.count(); this.record.over({ end: won ? 'won' : 'lost', ...how }, id, known); this.rewards.finished(id, won); },
      /** Se ganó algo que no es una partida contra otros. whole: si con eso se junta una, para las canciones y las medallas. */
      counted: (whole) => { this.record.over({ end: 'won' }); if (whole) this.rewards.finished(id, null); else this.trophies.counted(); },
      /** Se dejó lo que había a medias. */
      left: (slot) => this.record.left(id, slot),
      celebrate: () => this.#celebrate(),
      /** Lo ganado en ese modo, y lo que suma una partida suya. */
      won: () => this.#wonIn(id),
      award: (state, places, how) => this.trophies.online(id, state, places, how),
    };
  }
  /** Se abrió la pestaña de un modo aparte, o null si es uno de los otros. */
  #turnTo(extra) {
    this.open = extra;
    const apart = extra?.tab.stays ? extra.tab.id : null;
    if (this.settings.apart !== apart) { this.settings.apart = apart; saveSettings(this.settings); }
  }

  /** calm: sin avisos ni celebraciones, porque enseguida se abre otra cosa. */
  showMenu(calm = false) {
    if (this.table && !(this.table instanceof LettersScreen)) this.company.back();
    this.visit.stay(false);
    this.table?.destroy();
    this.table = null;
    this.record.close();
    stayAwake(false);
    const closed = this.#closeEvents(), { settings: st, trophies } = this, saves = Object.fromEntries(Object.keys(MODES).map((id) => [id, openSave(id, loadGame(id))]));
    // Lo que está a medias tiene su nivel y su formato, y esos son los del modo hasta que se empiece otro.
    for (const [id, save] of Object.entries(saves)) if (save) Object.assign(st.modes[id], setupIn(save));
    Object.assign(st, setupOf(st, st.scoring));
    const wear = () => dress(this.open ? { ...st, ...this.open.look } : st);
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
      company: this.company,
      visit: this.visit,
      call: this.call,
      onCall: () => this.#playCall(),
      events: this.events,
      onEvent: (id, status) => this.#playEvent(id, status),
      onLetters: () => this.#showLetters(),
      onChange: (s) => { keepSetup(s); saveSettings(s); setAudio(s); wear(); },
      onStart: () => this.#askStart(saves[st.scoring]),
      onResume: () => (withTessa(saves[st.scoring]?.game?.state) && !this.visit.holds ? this.showMenu() : MODES[st.scoring].resume(this.#desk(st.scoring), saves[st.scoring])),
      onTable: () => peekLeague(saves[LEAGUE].league, this.#me()),
      onRewards: (opener, changed) => showRewards(this.rewards, { settings: st, me: this.#me(), opener, onDeck: (deck) => { st.deck = deck; saveSettings(st); wear(); changed(); }, onChange: changed }),
      cloud: this.cloud,
      extras: { list: this.extras.map((x) => ({ tab: x.tab, door: x.door() })), open: this.open?.tab.id ?? null, onOpen: (id) => { this.#turnTo(this.extras.find((x) => x.tab.id === id) ?? null); wear(); } },
    });
    trophies.fresh = [];
    if (closed) toast(closed);
    this.shown = this.#tessaNow;
    if (!calm) this.#greet().then(() => { if (!this.table) this.onMenu?.(); }); // buen momento para instalar una versión nueva y para guardar en línea
  }

  /** Los eventos terminan a su hora (js/week/calendar.js): lo que quedó a medias de uno que ya cerró se acaba aquí, en el inicio. De la llamada se despide Tessa. Devuelve qué contar, o null. */
  #closeEvents() {
    const { events, past, call, visit } = this;
    const [said] = events.expired.map((id) => { const mode = modeOf(id); return closeEvent({ desk: this.#desk(mode, { slot: id }), events, past }, id, openSave(mode, loadGame(`${mode}-${id}`))); });
    if (call.late) { call.close(); this.#desk(PAIRS, { slot: CALL }).leave(); }
    const hers = withTessa(loadGame(PAIRS)?.state) && !visit.holds;
    if (hers) this.#desk(PAIRS).leave();
    return said ?? (hers ? 'La partida con Tessa terminó con su visita.' : null);
  }

  /** Lo que Tessa tiene que decir en el inicio, o null: lo de su visita y, si no, lo de su llamada. */
  get notice() { return this.visit.notice ?? this.call.notice; }
  /** Cómo se la ve en el inicio: si cambia con la hora, se dibuja de nuevo. */
  get #tessaNow() { return `${this.visit.here} ${this.call.open} ${JSON.stringify(this.events.now)}`; }

  /** Lo que se muestra encima del inicio. Al abrir el juego, una sola cosa: si Tessa tiene algo que decir, lo suyo, y lo ganado espera a la próxima. Después de una partida, lo ganado va primero, y sólo su despedida no espera. */
  async #greet() {
    const { opening } = this;
    this.opening = false;
    if (!(opening && this.notice) && await this.#celebrate(true) && !['bye', 'over'].includes(this.notice)) return;
    if (this.table || !this.notice) return;
    if (this.visit.notice) await this.#tessa(this.visit.notice); else await this.#tessaCalls(this.call.notice);
  }
  /** Tessa avisa que está en la ciudad, se despide o, el domingo, cuenta cómo llegó. */
  async #tessa(what) {
    this.celebrating = true;
    const story = what === 'home' ? this.company.lastStory : this.company.story;
    this.visit.told(what);
    const go = await showNotice(what, story);
    this.celebrating = false;
    if (what === 'today') this.record.note('visit', go ? 'play' : 'later');
    noticeVoice(go ? 'go' : what);
    if (go) this.#playWithTessa();
  }
  /** La llamada de la semana: invita a jugar a la distancia, recuerda la que quedó a medias o se despide. */
  async #tessaCalls(what) {
    const { call } = this;
    this.celebrating = true;
    if (what === 'ask') call.ask();
    const go = await showCall(what, call, what === 'ask' ? this.past.lines(CALL)[0] : null);
    call.told(what);
    this.celebrating = false;
    if (what === 'ask') this.record.note('call', go ? 'play' : 'later');
    if (go) this.#playCall(); else this.showMenu(true);
  }
  #playCall() {
    if (!this.call.open) return this.showMenu(); // dieron las 23:00 con la invitación a la vista
    const desk = this.#desk(PAIRS, { slot: CALL, level: CALL_LEVEL }), { call, past } = this;
    dress({ ...this.settings, scoring: PAIRS });
    if (call.open !== 'back') return farCall.begin(desk, call, past);
    call.told('back');
    farCall.resume(desk, call, past, openSave(PAIRS, loadGame(`${PAIRS}-${CALL}`)) ?? {});
  }
  /** Se tocó el evento del día. Los de Tessa son suyos; un minievento muestra su puerta, o sigue donde iba. */
  async #playEvent(id, status) {
    if (this.events.now.status !== status) return this.showMenu(); // cerró con el botón a la vista
    if (id === 'llamada') return this.#playCall();
    if (id === 'visita') return this.#playWithTessa();
    const { events, past } = this, mode = modeOf(id), parts = { desk: this.#desk(mode, { slot: id, level: EVENT_LEVEL, tally: CLASSIC }), events, past }, play = () => dress({ ...this.settings, scoring: mode }); // siempre en Clásica (Victor)
    if (status === 'back') { play(); return resumeEvent(parts, id, openSave(mode, loadGame(`${mode}-${id}`)) ?? {}); }
    const go = await showDoor(id, doorOf(events, past, id, this.trophies));
    this.record.note('event', `${id}-${go ? 'play' : 'later'}`);
    if (!go) return;
    if (events.now.status !== 'play') { this.showMenu(); return toast(closedWords(id)); }
    play();
    beginEvent(parts, id);
  }
  /** Directo a Parejas, con ella sentada. */
  #playWithTessa() {
    const st = this.settings;
    if (!this.visit.here) return this.showMenu();
    this.visit.seat(true);
    this.#turnTo(null);
    Object.assign(st, setupOf(st, PAIRS));
    saveSettings(st);
    this.showMenu(true);
    this.#askStart(openSave(PAIRS, loadGame(PAIRS)));
  }

  /** Cuenta, una sola vez, lo que se ganó jugando: en una ventana o, si no hay novedad, con un aviso corto en el inicio (home). Entre dos partidas sólo interrumpe si hay un premio grande. Devuelve si había algo. */
  async #celebrate(home = false) {
    const { rewards, settings } = this, news = rewards.celebration(home);
    if (!news) return false;
    const song = news.prize?.song, { nextSong } = rewards;
    if (!news.big) { const note = noteOf(news, rewards); if (note) homeNote(this.root, note); rewards.told(news); return true; }
    if (song) this.#music(openMore(settings, [...rewards.songs, song])); // entra a las que suenan: ahí mismo se puede escuchar
    this.celebrating = true;
    await showNews(news, { nextSong, settings, listen: (id) => this.#sing(id) });
    rewards.told(news);
    this.celebrating = false;
    return true;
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

  /** Lo que la app le presta a un modo mientras se juega. slot: si su partida se guarda en otro lugar que la de siempre; level y tally: si no son los elegidos. */
  #desk(mode, { slot, level, tally } = {}) {
    const { root, trophies, rewards, record, visit, company } = this, s = slot ? { ...this.settings, ...setupOf(this.settings, mode), level, ...(tally && { tally }) } : this.settings, place = slot ? `${mode}-${slot}` : mode;
    return {
      root, settings: s, trophies, visit, company,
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
      show: (screen, ...how) => { this.table = screen; this.visit.stay(true); stayAwake(true); screen.start(...how); },
      /** Celebra lo que se abrió, en una pausa entre dos partidas. */
      celebrate: () => this.#celebrate(),
      /** Antes de empezar otra cosa sin pasar por el inicio: celebra lo que se abrió y saca lo que había. */
      clear: async () => { await this.#celebrate(); this.table?.destroy(); },
      save: (data) => {
        if (!data) return clearGame(place);
        const { state } = data;
        if (!state) return saveGame(place, data);
        record.playing(mode, state, { slot, known: () => loadGame(place)?.play, facts: () => ({ tally: s.tally, level: s.level, ...legOf(data), ...tableFacts(state) }) });
        saveGame(place, { ...data, play: record.play });
      },
      /** Terminó una fecha del tour: queda en el álbum de Tessa. */
      remember: (league, rounds) => this.#remember(league, rounds),
      album: () => cleanAlbum(loadAlbum()),
      /** Se deja lo que había a medias. */
      leave: () => { record.left(mode, slot); clearGame(place); },
      /** Terminó una partida. mate: el puesto de la pareja, que gana con la persona. own y lo que devuelve: record.js, ended. */
      ended: (state, table, { mate = null, own = null } = {}) => {
        const won = table.every(({ player, place }) => (player === 0 || player === mate ? place === 1 : place > 1));
        const said = record.ended(state, table, { mate, won, level: s.level, own });
        record.over({ end: won ? 'won' : 'lost', place: table.find((x) => x.player === 0).place });
        rewards.finished(mode, won);
        company.finished();
        return said;
      },
      /** Con qué se despide Tessa en el podio. Se pregunta en dos partes: antes de anotar la partida, cómo terminó la anterior, y después, qué dice, sin repetir la cinta (said). */
      farewell: ({ scores, players }, table) => {
        const before = cleanHistory(loadHistory()).filter((g) => scoringOf(g.scoring) === mode).map(readGame).at(-1), lost = before && !before.won && before.lostTo[0], name = (id) => getCharacter(id, mode).name;
        const { place } = table.find((x) => x.player === 0), first = table.filter((x) => x.place === 1), won = place === 1 && first.length === 1;
        return (said) => (place === 1 && !won ? null : company.farewell({ own: true, won, place, seats: players.length, closed: said?.big.startsWith('Cerraste') ? 0 : scores.filter((round) => round[0] === 0).length, rivals: players.slice(1).map((p) => p.character), winner: won || first.length > 1 ? null : players[first[0].player].name, before: lost ? { id: lost, name: name(lost) } : null }));
      },
      exit: (said) => { this.showMenu(); if (said) toast(said, 2200); },
    };
  }
}
