// Online, el juego en línea: une su pestaña del inicio (ui/door.js), la sala (ui/room.js) y la mesa en línea (table.js) con lo que llega del servidor (link.js).
// El resto del juego no lo conoce: main.js se lo entrega a la app, que sólo le presta la pestaña y la pantalla (attach).
import { toast } from '../../ui/toast.js';
import { SERVER } from '../../save/server.js';
import { loadCode, loadSeat, saveCode, saveSeat } from '../../save/storage.js';
import { tallyOf } from '../../engine/scoring.js';
import { tableFacts } from '../../save/journal.js';
import { MODE } from './cast.js';
import { Link } from './link.js';
import { newId } from './protocol.js';
import { nextRivals } from './rivals.js';
import { OnlineTable } from './table.js';
import { Door } from './ui/door.js';
import { askExit } from './ui/exit.js';
import { RoomScreen } from './ui/room.js';

const HERE_MS = 20000; // cada cuánto, a lo más, se avisa que la persona sigue tocando la pantalla
const WHY = {
  code: 'Ese código no es el de la sala. Revísalo y márcalo de nuevo.',
  closed: 'La sala todavía no está abierta.',
  tries: 'Demasiados intentos. Prueba más tarde.',
  old: 'Hay una versión nueva del juego. Ciérralo y ábrelo de nuevo para jugar en línea.',
  stale: 'Falta actualizar el servidor de la sala para jugar con esta versión.',
  moved: 'La sala se abrió en otra parte con este mismo equipo.',
  lost: 'No se pudo llegar a la sala. Revisa tu conexión y prueba de nuevo.',
};

export class Multi {
  constructor({ url = SERVER, Socket } = {}) {
    this.url = url;
    this.saved = { id: newId(), ...loadSeat() }; // { id: el secreto de este equipo, seat: la partida en que está o null, choice: el formato y la dificultad que eligió la última vez, counted: la última partida que ya sumó, stars: las estrellas que dio }
    this.link = new Link({ url, Socket, hello: () => this.#hello(), on: { state: (state, why) => this.#state(state, why), message: (m) => this.#hear(m) } });
    this.room = null;
    this.table = null; // la mesa, o null si se está en la sala o en el inicio
    this.lobby = null;
    this.replay = false; // se viene de terminar una partida: toca proponer otros rivales
  }

  get tab() { return { id: MODE, icon: 'signal', name: 'Online', motto: 'Hasta tres personas conectadas', going: !!this.saved.seat }; }
  get look() { return { scoring: MODE }; }

  /** app: { root, me(), won() → { stars, kept, feats, fresh } de este modo, take(pantalla, look), menu(), playing(partida) cada vez que cambia, finished(ganó) al terminar una, award(partida, lugares, cómo) → lo que dio estrella }. */
  attach(app) {
    this.app = app;
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.link.send({ t: 'away' });
      else { this.link.send({ t: 'here' }); this.link.check(); }
    });
    addEventListener('pagehide', () => this.link.send({ t: 'away' }));
    addEventListener('online', () => this.link.check());
    let last = 0;
    document.addEventListener('pointerdown', () => { if (Date.now() - last > HERE_MS && this.link.send({ t: 'here' })) last = Date.now(); }, { capture: true, passive: true });
  }

  #keep(patch) { saveSeat(Object.assign(this.saved, patch)); }

  // ── Entrar y salir ──────────────────────────────────────────────────────

  /** Lo que va en el inicio cuando su pestaña está abierta. */
  door() {
    this.gate?.destroy();
    this.gate = new Door({ won: this.app.won(), url: this.url, code: loadCode(), seat: this.saved.seat, note: this.note, enter: (code, fresh) => this.enter(code, fresh), cancel: () => this.#stop() });
    this.note = null;
    return this.gate;
  }

  enter(code, fresh = false) {
    Object.assign(this, { code, fresh });
    this.link.open();
  }
  #hello() {
    const { name, character } = this.app.me();
    return { id: this.saved.id, code: this.code, who: { name, avatar: character }, can: ['teams', 'ask', 'later'], ...(this.fresh && { fresh: true }) };
  }

  /** Corta la conexión y olvida la sala en pantalla. */
  #stop() {
    this.link.close();
    Object.assign(this, { room: null, table: null, lobby: null, replay: false });
  }
  /** Al inicio, a su pestaña. note: { text, paused, wrong } para decir ahí por qué. */
  #home(note = null) {
    const inside = this.room;
    this.#stop();
    this.note = note;
    if (inside) this.app.menu(); else this.gate?.stop(note);
  }

  #leave() {
    this.link.send({ t: 'leave' });
    this.#keep({ seat: null });
    this.#home();
  }

  // ── Lo que llega ────────────────────────────────────────────────────────

  #state(state, why) {
    if (state === 'closed') {
      if (why === 'code') saveCode(''); // el guardado ya no sirve
      return this.#home({ text: WHY[why] ?? WHY.lost, wrong: why === 'code' });
    }
    if (!this.room) { if (state === 'lost') this.#home({ text: WHY.lost }); return; }
    (this.table ?? this.lobby)?.signal(state === 'open');
  }

  #hear(m) {
    if (m.t === 'welcome') { this.fresh = false; saveCode(this.code); }
    else if (m.t === 'room') this.#seated(m.room);
    else if (m.t === 'play') this.#play(m);
    else if (m.t === 'say') this.table?.hear(m);
    else if (m.t === 'mate') this.table?.mateSorted(m.mate);
    else if (m.t === 'ask') this.table?.asked(m);
    else if (m.t === 'no') {
      if (m.why === 'join') { this.#keep({ seat: null }); this.#home({ text: m.text, paused: m.paused }); }
      else if (this.table && m.why === 'act') this.table.say(m.text, true);
      else toast(m.text);
    }
  }

  #seated(room) {
    if (!room) { this.#keep({ seat: null }); return this.#home({ text: 'La sala se cerró.' }); }
    const first = !this.room;
    this.room = room;
    const busy = room.playing || room.seats[0].looking; // hay partida, o falta ver cómo terminó
    if (this.table && (busy || this.table.ending)) return this.table.seated(room);
    if (busy) return; // ya viene en otro mensaje
    if (this.table) toast('Esa partida ya terminó');
    this.#keep({ seat: null });
    if (first) this.#recall(room);
    if (first || this.replay) this.#invite(room);
    this.replay = false;
    this.#toLobby();
  }

  /** Quien abre la sala la encuentra con lo último que eligió. Si ya hay alguien más no se toca: lo está viendo. */
  #recall({ host, seats, setup }) {
    const { choice } = this.saved;
    if (host && choice && seats.filter(Boolean).length === 1 && (choice.scoring !== setup.scoring || choice.level !== setup.level)) this.link.send({ t: 'setup', ...choice });
  }

  /** Las CPU las pone quien abrió la sala: al abrirla y después de cada partida, entre los que tiene abiertos y le falta ganarles. Después puede cambiarlas, y a los demás les toca jugar con ellas aunque no las tengan. */
  #invite({ host, seats, setup }) {
    if (!host || (!this.replay && seats.filter(Boolean).length > 1)) return;
    const { stars, kept } = this.app.won(), level = this.replay ? setup.level : this.saved.choice?.level ?? setup.level, now = [setup.rival, setup.second];
    const next = nextRivals(now, { stars, kept, level }), patch = Object.fromEntries(['rival', 'second'].flatMap((key, i) => (setup[key] !== undefined && next[i] !== now[i] ? [[key, next[i]]] : [])));
    if (Object.keys(patch).length) this.link.send({ t: 'setup', ...patch });
  }

  #toLobby() {
    if (!this.lobby) {
      this.table = null;
      this.lobby = new RoomScreen(this.app.root, { send: (m) => this.link.send(m), choose: (choice) => this.#keep({ choice }), leave: () => this.#leave(), won: () => this.app.won() });
      this.app.take(this.lobby, this.look);
    } else this.app.take(this.lobby, this.look);
    this.lobby.show(this.room);
  }

  #play(m) {
    if (this.table?.id === m.game && this.table.alive) return this.table.receive(m);
    const { seat } = this.saved, known = () => (this.saved.seat?.game === m.game ? this.saved.seat.play : null);
    this.lobby = null;
    this.table = new OnlineTable(this.app.root, m, {
      room: this.room, ui: seat?.game === m.game ? seat.ui : null,
      send: (message) => this.link.send(message),
      save: (ui, state) => {
        this.app.playing(state, { known, facts: () => ({ tally: tallyOf(state), level: state.players.find((p) => p.cpu)?.level, ...tableFacts(state), more: { people: state.players.filter((p) => !p.cpu).length, teams: !!m.teams } }) });
        this.#keep({ seat: { game: m.game, play: this.app.play, ui, label: `Ronda ${state.roundIndex + 1} de ${state.rounds.length}`, faces: state.players.map(({ character }) => ({ character })) } });
      },
      over: (state, how) => this.#over(m, state, how, known),
      exit: () => this.#askExit(),
      done: (next) => this.#done(next),
    });
    this.app.take(this.table, this.look);
    this.table.start();
  }

  async #askExit() {
    const { table } = this, choice = await askExit(this.room);
    if (table !== this.table || !choice) return;
    if (choice === 'leave') return this.#leave();
    this.#home();
  }

  /** La cuenta entre las jugadas, una sola vez: se puede cerrar el juego y volver mientras se mira el final. */
  #over({ game, teams }, state, { places, won, piloted }, known) {
    const counted = `${game}:${state.scores.flat().join()}`;
    if (this.saved.counted === counted) return this.saved.stars ?? [];
    // Si se fue y la CPU cerró por ella, la partida queda jugada pero no suma.
    const stars = piloted ? [] : this.app.award(state, places, { won, pairs: !!teams, tally: tallyOf(state) }).map(({ name, levelName }) => ({ name, levelName }));
    this.#keep({ counted, stars });
    this.app.finished(won && !piloted, { known, place: places[0], ...(piloted && { end: 'left' }) });
    if (piloted && won) toast('La CPU terminó por ti: esta vez no hay estrellas', 4000);
    return stars;
  }

  /** Terminó la partida: a la sala, por si hay revancha, o al inicio. */
  #done(next) {
    this.#keep({ seat: null });
    if (next === 'home') return this.#leave();
    this.table = null;
    this.replay = true;
    this.link.send({ t: 'again' });
    this.#toLobby();
  }
}
