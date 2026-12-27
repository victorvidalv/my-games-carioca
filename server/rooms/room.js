// Una sala: quién está sentado, qué se juega y la partida entera. Es la única que ve todas las cartas.
// No sabe de red ni de reloj: le entregan clock ({ now(), after(ms, fn) → cancelar }) y send(persona, mensaje), y cada persona se nombra con un id.
// Lo que se guarda es this.data, puro JSON; lo demás se rearma al abrirla de nuevo.
import { Game } from '../../js/engine/game.js';
import { seatEvent, seatFrom, seatState } from '../../js/engine/seat.js';
import { GAME_ROUNDS } from '../../js/engine/rules.js';
import { Cpu } from '../../js/ai/cpu.js';
import { getCharacter } from '../../js/people/characters.js';
import { LATER, MODE, RIVALS } from '../../js/modes/online/cast.js';
import { inTeams, lineUp, mateOf } from '../../js/pairs/teams.js';
import { PEOPLE, cleanAction, cleanSetup, cleanSort, cpusFor, distinct } from '../../js/modes/online/protocol.js';
import { playWith, ready } from '../../js/pairs/ai/index.js';

/** Todo en ms. */
export const TIMES = {
  intro: 7800,   // letrero, barajar y repartir (js/table/table-base.js): antes no juega ninguna CPU
  sign: 1100,    // letrero de turno
  think: 1000,   // cada jugada de una CPU, entre 70 % y 150 % de esto
  fly: 520,      // que se alcance a ver una carta…
  meld: 1500,    // …y una bajada
  grace: 20000,  // sin señal o con el juego en segundo plano: después juega el piloto
  idle: 180000,  // a la vista, pero sin jugar ni tocar nada en su turno
  lobby: 120000, // antes de empezar: después pierde el puesto quien se ausentó sin salir
  recess: 900000, // …pero si le falta ver cómo terminó la partida se le espera más
  ask: 15000,    // por equipos, lo que una CPU espera que su compañero le conteste si se baja
  next: 45000,   // entre rondas, lo más que se espera a quien no toca «Siguiente ronda»
};
const PILOT = 'normal'; // el piloto juega siempre igual, sea cual sea el nivel de la CPU: ni ayuda ni castiga a quien se cortó

export class Room {
  /**
   * data: { host, seats: [{ id, name, avatar, canTeam, canAsk, canLater, left, auto, at }], setup, mate, game, teams, play, finals }. canTeam: su juego sabe jugar por equipos; canAsk: y contestarle a su compañera; canLater: y conoce a los personajes que llegaron después (cast.js, LATER). auto: el piloto jugó por esa persona y todavía no vuelve. at: qué jugador es, mientras se juega (antes de la 1.65 no se guardaba: era su orden en la sala).
   * mate: con quién juega quien abrió la sala, una persona o 'cpu'. teams: la última partida es por equipos. play: cuántas partidas lleva la sala. finals: { persona: cómo terminó la última }, de quienes la están mirando o les falta verla.
   */
  constructor(data, { clock, send, rng = Math.random, changed = () => {}, times = TIMES, talk = null }) {
    Object.assign(this, { data, clock, send, rng, changed, times });
    this.seen = new Map(data.seats.map((x) => [x.id, { here: false, since: clock.now(), asleep: false }])); // persona → si está, desde cuándo no, y si se quedó pegada
    this.cpus = [];
    this.ready = new Set(); // quiénes ya quieren la ronda siguiente
    this.seq = 0; // cuenta los envíos de la partida
    this.question = null; // lo que una CPU le preguntó a su compañero y todavía espera: { id: a quién, n, until, groups, left }
    this.sorts = new Map(); // persona → cómo tiene ordenada su mano; no se guarda: cada juego lo dice de nuevo al volver
    data.finals ??= {};
    data.setup = cleanSetup(data.setup, null, RIVALS);
    this.game = data.game ? Game.restore(data.game) : null; // sólo mientras se juega
    this.talk = talk?.(this) ?? null; // lo que comentan las CPU (talk/)
    if (this.game) this.#seatCpus();
  }

  static fresh(host, setup) { return { host, seats: [], setup: cleanSetup(null, setup, RIVALS), game: null, play: 0 }; }

  // ── Quién está ──────────────────────────────────────────────────────────

  get seats() { return this.data.seats; }
  get s() { return this.game?.state ?? null; }
  /** Hay una partida en curso; terminada, la sala vuelve a estar abierta. */
  get playing() { return !!this.game && this.s.phase !== 'gameEnd'; }
  /** ¿Está mirando el final, o le falta verlo? */
  looking(id) { return Object.hasOwn(this.data.finals, id); }
  seatOf(id) { return this.seats.findIndex((x) => x.id === id); }
  /** Qué jugador de la partida es esa persona, o -1, y al revés. */
  playerOf(id) { const i = this.seatOf(id); return i < 0 ? -1 : this.seats[i].at ?? i; }
  personAt(player) { return this.seats.find((x) => this.playerOf(x.id) === player); }
  has(id) { return this.seats.some((x) => x.id === id && !x.left); }
  isHere(id) { return !!this.seen.get(id)?.here; }
  /** Nadie mirando: la partida espera. */
  get empty() { return !this.seats.some((x) => this.isHere(x.id)); }
  /** Ya no es de nadie. */
  get deserted() { return this.over || this.seats.every((x) => x.left); }

  /** Se sienta, o vuelve a su puesto. can: lo que sabe hacer su juego. Devuelve por qué no se pudo, o null. */
  join(id, { name, avatar }, can = []) {
    const mine = this.seats[this.seatOf(id)], canTeam = can.includes('teams'), canAsk = can.includes('ask'), canLater = can.includes('later');
    if (mine) Object.assign(mine, { name, avatar, canTeam, canAsk, canLater, left: false });
    else if (this.playing) return 'La partida ya empezó.';
    else if (this.seats.length >= PEOPLE.most) return 'La mesa ya está completa.';
    else this.seats.push({ id, name, avatar, canTeam, canAsk, canLater, left: false });
    if (!this.playing) { this.#nameAll(); this.data.setup = cleanSetup(this.#known(this.data.setup), null, this.#rivals); }
    this.changed();
    return null;
  }

  /** Quienes pueden hacer de CPU: los que todos los juegos de la sala conocen. */
  get #rivals() { return this.seats.every((x) => x.canLater) ? RIVALS : RIVALS.filter((id) => !LATER.includes(id)); }
  /** Lo elegido, sin las CPU que alguien no conoce. */
  #known(setup) { return Object.fromEntries(Object.entries(setup).filter(([key, x]) => !['rival', 'second'].includes(key) || this.#rivals.includes(x))); }

  /** Aparece en pantalla: le llega todo como está. */
  enter(id) {
    this.seen.set(id, { here: true, since: this.clock.now(), asleep: false });
    this.#back(id);
    this.#show();
    if (this.playing) this.#deal(id, []);
    else if (this.looking(id)) this.send(id, { t: 'play', game: this.data.play, seq: this.seq, teams: !!this.data.teams, ...this.#absent(id), events: [], state: this.data.finals[id] });
    this.#go();
  }

  /** Perdió la señal, bloqueó el equipo o salió a otra app. */
  away(id) {
    const was = this.seen.get(id);
    if (!was?.here) return;
    this.seen.set(id, { ...was, here: false, since: this.clock.now() });
    this.#show();
    this.#go();
  }

  /** Tocó algo: está ahí. */
  here(id) {
    const now = this.seen.get(id);
    if (!now?.here) return this.enter(id);
    now.since = this.clock.now();
    this.#back(id);
    if (now.asleep) { now.asleep = false; this.#show(); }
    this.#go();
  }

  /** Sigue jugando la persona, no el piloto. Terminada la partida ya no cambia nada. */
  #back(id) { const seat = this.seats[this.seatOf(id)]; if (this.playing && seat) seat.auto = false; }
  /** ¿Terminó jugando el piloto por esa persona? Va junto al final. */
  #absent(id) { return this.seats[this.seatOf(id)]?.auto ? { piloted: true } : {}; }

  /** Se va de la sala. Con la partida andando su puesto lo sigue el piloto y puede volver, pero si ya no quedaba nadie más, se termina. */
  leave(id) {
    const i = this.seatOf(id);
    if (i < 0) return;
    if (this.playing) { this.seats[i].left = true; this.over = this.seats.every((x) => x.left || (!this.isHere(x.id) && this.piloted(this.playerOf(x.id)))); }
    else this.seats.splice(i, 1);
    this.seen.delete(id); this.ready.delete(id); delete this.data.finals[id];
    if (this.data.host === id) this.#handOver();
    this.changed();
    if (this.deserted) return this.close();
    this.#show();
    this.#go();
  }

  /** Abre la sala quien sigue. Las parejas se arman de nuevo. */
  #handOver() {
    const next = this.seats.find((x) => !x.left);
    if (!next) return;
    this.data.host = next.id;
    this.data.mate = null;
    if (!next.canTeam) this.data.setup.teams = false; // desde su juego no podría cambiarlo
  }

  /** ¿Juega el piloto por ese jugador? Entre ausentarse y eso hay un rato, por si vuelve. */
  piloted(player) {
    const seat = this.personAt(player), now = this.seen.get(seat?.id);
    return !!seat && (seat.left || !now || now.asleep || (!now.here && this.clock.now() - now.since >= this.times.grace));
  }

  // ── Antes de jugar ──────────────────────────────────────────────────────

  setup(id, patch) {
    if (id !== this.data.host) return 'Eso lo elige quien abrió la sala.';
    if (this.playing) return 'La partida ya empezó.';
    const late = LATER.includes(patch?.rival) || LATER.includes(patch?.second) ? this.seats.find((x) => !x.canLater) : null;
    if (late) return `Para jugar con ese personaje, ${late.shown} tiene que cerrar el juego y abrirlo de nuevo.`; // su versión es de antes de que llegaran
    this.data.setup = cleanSetup(this.data.setup, patch, RIVALS);
    if (patch?.mate === 'cpu') this.data.mate = 'cpu';
    else if (Number.isInteger(patch?.mate)) this.data.mate = this.seats[(this.seatOf(id) + patch.mate) % this.seats.length]?.id ?? this.data.mate;
    this.changed();
    this.#show();
    return null;
  }

  /** Por qué no se puede empezar todavía, o null. */
  get lacking() {
    const here = this.seats.filter((x) => this.isHere(x.id));
    if (this.playing) return 'La partida ya empezó.';
    if (here.length < PEOPLE.least) return 'Falta que entre alguien más.';
    if (here.some((x) => this.looking(x.id))) return 'Alguien todavía mira el final de la partida.';
    const old = inTeams(this.data.setup) && here.find((x) => !x.canTeam);
    if (old) return `Para jugar por equipos, ${old.shown} tiene que cerrar el juego y abrirlo de nuevo.`; // tiene una versión anterior a la 1.65
    return null;
  }

  /** Por equipos, la mesa en orden de turno (lineUp). Sin elegir, o si no está quien se eligió, quien abrió la sala juega con la primera persona que haya. */
  get #line() {
    const { seats, data: { host, mate } } = this, first = Math.max(0, this.seatOf(host)), chosen = seats.findIndex((x) => x.id === mate && x.id !== host);
    return lineUp(Math.max(seats.length, PEOPLE.least), first, mate === 'cpu' ? null : chosen >= 0 ? chosen : first ? 0 : 1);
  }

  start(id) {
    if (id !== this.data.host) return 'Empieza quien abrió la sala.';
    const no = this.lacking;
    if (no) return no;
    this.data.seats = this.seats.filter((x) => this.isHere(x.id)); // quien ya no está no entra a la partida
    this.#nameAll();
    const { setup } = this.data, { scoring, level } = setup, teams = inTeams(setup), n = this.seats.length, cpus = cpusFor(setup, n), line = teams ? this.#line : [...this.seats, ...cpus].map((_, i) => i);
    this.seats.forEach((x, i) => { x.at = line.indexOf(i); x.auto = false; });
    const players = line.map((i) => (i < n ? { name: this.seats[i].shown, character: this.seats[i].avatar, cpu: false } : { name: getCharacter(cpus[i - n], MODE).name, character: cpus[i - n], cpu: true, level }));
    this.game = Game.create({ players, rounds: [...GAME_ROUNDS], scoring, starter: Math.floor(this.rng() * players.length), seed: Math.floor(this.rng() * 2 ** 32) | 0 });
    this.data.play++;
    this.data.teams = teams;
    this.data.finals = {};
    this.ready.clear();
    this.#seatCpus();
    this.#show();
    this.#opened();
    return null;
  }

  #nameAll() {
    const names = distinct(this.seats.map((x) => x.name));
    this.seats.forEach((x, i) => { x.shown = names[i]; });
    if (this.playing) this.seats.forEach((x) => { this.s.players[this.playerOf(x.id)].name = x.shown; });
  }

  // ── La partida ──────────────────────────────────────────────────────────

  /** Los rivales, y un piloto por persona, que sólo juega si hace falta. */
  #seatCpus() {
    this.cpus = this.s.players.map((p) => (p.cpu ? new Cpu(p.level, this.rng, getCharacter(p.character, MODE)?.plays) : new Cpu(PILOT, this.rng)));
  }

  /** Una jugada de una persona. Devuelve por qué no se pudo, o null. */
  act(id, action, n = null) {
    const i = this.playerOf(id);
    if (!this.playing || i < 0) return 'La partida ya no está en curso.';
    const clean = cleanAction(action);
    if (!clean) return 'Esa jugada no se entiende.';
    const now = this.seen.get(id);
    if (now) Object.assign(now, { since: this.clock.now(), asleep: false });
    this.#back(id);
    const no = this.#move(i, clean, n);
    if (no) this.#deal(id, []); // lo que tenía en pantalla no era lo que hay
    return no;
  }

  /** n: con qué número la pidió la persona; se le devuelve para que sepa que es la suya. */
  #move(i, action, n = null) {
    const giver = this.s.history.findLast((x) => x.type !== 'reshuffle')?.player ?? -1, res = this.game.dispatch(i, action);
    if (!res.ok) return res.error;
    this.#settle(res.events, { i, n });
    this.talk?.moved(i, res.events, giver);
    if (this.s.phase === 'gameEnd') this.#over();
    return null;
  }

  /** Después de cada cambio: se guarda, se reparte lo que ve cada uno y sigue quien corresponda. */
  #settle(events, by = null) {
    this.data.game = this.s;
    this.question = null;
    this.changed();
    this.seq++;
    const last = events.find((e) => e.type !== 'drew')?.type ?? 'drew';
    this.restUntil = this.clock.now() + (last === 'drew' ? 0 : last === 'laidDown' ? this.times.meld : this.times.fly);
    if (this.s.phase === 'roundEnd') { this.ready.clear(); this.endedAt = this.clock.now(); }
    for (const x of this.seats) if (this.isHere(x.id)) this.#deal(x.id, events, by && this.playerOf(x.id) === by.i ? by.n : null);
    this.#go();
  }

  /** Terminó: la mesa queda libre, y cada uno conserva cómo terminó para verlo con calma. */
  #over() {
    this.data.finals = Object.fromEntries(this.seats.filter((x) => !x.left).map((x) => [x.id, seatState(this.s, this.playerOf(x.id))]));
    this.data.seats = this.seats.filter((x) => !x.left).map(({ at, ...x }) => x);
    this.game = this.data.game = null;
    this.endedAt = this.clock.now();
    this.changed();
    this.#show();
    this.#go();
  }

  #opened() {
    this.sorts.clear(); // cartas nuevas
    this.#settle([{ type: 'dealt' }]);
    this.restUntil = this.clock.now() + this.times.intro;
    this.talk?.dealt();
    this.#go();
  }

  #deal(id, events, ack = null) {
    const i = this.playerOf(id), { teams } = this.data, n = this.s.players.length;
    const mate = this.#peeks(i) && { mate: this.#mateOf(i) };
    this.send(id, { t: 'play', game: this.data.play, seq: this.seq, teams: !!teams, ...mate, ...(ack !== null && { n: ack }), ...(this.s.phase === 'gameEnd' && this.#absent(id)), events: events.map((e) => seatEvent(e, i, n)), state: seatState(this.s, i) });
    if (this.question?.id === id) this.#ask();
  }

  /** ¿Puede ver ahora las cartas de su compañero? Sólo por equipos y en su turno. */
  #peeks(player) { return !!this.data.teams && this.s.turn === player && (this.s.phase === 'draw' || this.s.phase === 'play'); }
  /** Las cartas de su compañero, y nunca las de un rival, como las tiene ordenadas. */
  #mateOf(player) {
    const mate = mateOf(player), hand = this.s.hands[mate], sorted = this.sorts.get(this.personAt(mate)?.id);
    if (!sorted) return structuredClone({ hand, ...(!this.s.players[mate].cpu && { slots: null }) }); // de una persona no se inventa qué arma
    const place = new Map(sorted.order.map((id, k) => [id, k])), held = new Set(hand.map((c) => c.id)), last = place.size;
    return structuredClone({ hand: hand.toSorted((a, b) => (place.get(a.id) ?? last) - (place.get(b.id) ?? last)), slots: sorted.slots.map((ids) => ids.filter((id) => held.has(id))) });
  }

  /** Cómo tiene ordenada su mano esa persona. Si su compañero la puede estar mirando, se le muestra al tiro. */
  sort(id, m) {
    const player = this.playerOf(id), sorted = cleanSort(m);
    if (!this.playing || !this.data.teams || player < 0 || !sorted) return;
    this.sorts.set(id, sorted);
    const mate = mateOf(player), who = this.personAt(mate);
    if (who && this.isHere(who.id) && this.#peeks(mate)) this.send(who.id, { t: 'mate', mate: this.#mateOf(mate) });
  }

  /** Una CPU que se puede bajar se lo pregunta a su compañero, si es una persona que está jugando. Devuelve si preguntó. Nadie más se entera. */
  #asks(i, view) {
    const mate = mateOf(i), who = this.personAt(mate);
    if (!this.data.teams || !this.s.players[i].cpu || !who?.canAsk || !this.isHere(who.id) || this.piloted(mate)) return false;
    const plan = ready(this.cpus[i], view, this.s.hands[mate]);
    if (!plan) return false;
    this.question = { id: who.id, n: this.seq, until: this.clock.now() + this.times.ask, ...plan };
    this.#ask();
    this.#go();
    return true;
  }
  #ask() {
    const { id, n, until, groups, left } = this.question;
    this.send(id, structuredClone({ t: 'ask', n, ms: until - this.clock.now(), groups, left }));
  }
  /** Lo que le contestó. n: qué pregunta, por si llega tarde. */
  answer(id, n, yes) {
    if (this.question?.id === id && this.question.n === n && typeof yes === 'boolean') this.#auto(this.s.turn, yes);
  }

  nextRound(id) {
    if (this.s?.phase !== 'roundEnd') return;
    this.ready.add(id);
    this.#show();
    this.#go();
  }

  /** Terminó de mirar el final: vuelve a la sala, por si quieren la revancha. */
  again(id) {
    delete this.data.finals[id];
    this.changed();
    this.#show();
  }

  /** Lo que toca ahora, y cuándo. Hay un solo reloj andando: cualquier cambio lo pone de nuevo. */
  #go() {
    this.cancel?.();
    this.cancel = null;
    if (!this.playing) return this.#tidy();
    if (this.empty) return;
    const { phase, turn } = this.s, now = this.clock.now(), at = (when, fn) => { this.cancel = this.clock.after(Math.max(0, when - now), () => { this.cancel = null; fn(); }); };
    if (phase === 'roundEnd') {
      const missing = this.seats.some((x) => !this.ready.has(x.id) && !this.piloted(this.playerOf(x.id)));
      if (!missing) return this.#next();
      // Se espera a quien falta, y a que se cumpla el plazo de quien se ausentó.
      const left = this.seats.filter((x) => !this.ready.has(x.id) && !this.isHere(x.id)).map((x) => (this.seen.get(x.id)?.since ?? 0) + this.times.grace).filter((t) => t > now);
      return at(Math.min(this.endedAt + this.times.next, ...left), () => (this.clock.now() >= this.endedAt + this.times.next ? this.#next() : this.#go()));
    }
    const seat = this.personAt(turn), ponder = () => this.times.think * (.7 + this.rng() * .8);
    if (this.s.players[turn].cpu || this.piloted(turn)) {
      if (this.question && this.isHere(this.question.id)) return at(this.question.until, () => this.#auto(turn, null));
      this.question = null; // quien tenía que contestar se fue: decide sola
      const first = phase === 'draw', from = Math.max(now, this.restUntil ?? 0);
      if (first && seat) this.#show(); // se avisa que por ese puesto juega el piloto
      return at(from + (first ? this.times.sign : 0) + ponder(), () => this.#auto(turn));
    }
    const { here, since } = this.seen.get(seat.id);
    if (!here) return at(since + this.times.grace, () => { this.#show(); this.#go(); });
    // Está, pero no juega ni toca nada: puede haber dejado el equipo sobre la mesa.
    const from = Math.max(since, this.restUntil ?? 0);
    at(from + this.times.idle, () => { this.seen.get(seat.id).asleep = true; this.#show(); this.#go(); });
  }

  /** Antes de empezar: los puestos de quienes se ausentaron sin salir quedan libres. */
  #tidy() {
    const now = this.clock.now(), gone = this.seats.filter((x) => !this.isHere(x.id)).map(({ id }) => ({ id, at: Math.max((this.seen.get(id)?.since ?? now) + this.times.lobby, this.looking(id) ? (this.endedAt ?? now) + this.times.recess : 0) })), next = gone.sort((a, b) => a.at - b.at)[0];
    if (!next) return;
    this.cancel = this.clock.after(Math.max(0, next.at - now), () => { this.cancel = null; this.leave(next.id); });
  }

  /** told: lo que le contestó su compañero, o null si no lo hizo a tiempo; sin él, puede preguntarle. */
  #auto(i, told) {
    const cpu = this.cpus[i], view = this.game.view(i), seat = this.personAt(i);
    if (told === undefined && this.#asks(i, view)) return;
    if (seat) seat.auto = true;
    const action = this.data.teams ? playWith(cpu, view, this.s.hands[mateOf(i)], { told, person: !!this.personAt(mateOf(i)) }) : cpu.next(view), no = this.#move(i, action);
    if (!no) return;
    console.error('Jugada automática rechazada', action.type, no); // no debería pasar; que igual siga la partida
    const { phase, hands } = this.s;
    this.#move(i, phase === 'draw' ? { type: this.s.stock.length ? 'drawStock' : 'drawDiscard' } : { type: 'discard', card: hands[i].at(-1).id });
  }

  #next() {
    this.ready.clear();
    this.game.dispatch(0, { type: 'nextRound' });
    this.#opened();
  }

  // ── Lo que ve cada uno ──────────────────────────────────────────────────

  /** La sala como la ve un puesto: los puestos parten por el suyo, igual que en la mesa. Jugando, seats va por jugador. */
  view(id) {
    const { host, setup, play } = this.data, { playing } = this, n = playing ? this.s.players.length : this.seats.length, at = seatFrom(this.playerOf(id), n);
    const seats = [];
    this.seats.forEach((x) => {
      const player = this.playerOf(x.id);
      seats[at(player)] = {
        name: x.shown, avatar: x.avatar, host: x.id === host, here: this.isHere(x.id), looking: this.looking(x.id), left: x.left,
        ready: this.ready.has(x.id), pilot: playing && this.piloted(player),
      };
    });
    return { setup, play, playing, host: host === id, seats: Array.from(seats, (x) => x ?? null), lacking: this.lacking, ...(!playing && inTeams(setup) && { line: this.#lineFor(id) }) };
  }

  /** La mesa por armar, partiendo por quien mira: el puesto de cada persona como lo ve en seats, null si falta que alguien entre, y las CPU como se llaman en setup. */
  #lineFor(id) {
    const me = this.seatOf(id), n = this.seats.length, line = this.#line, from = line.indexOf(me), people = Math.max(n, PEOPLE.least);
    return line.map((_, k) => line[(k + from) % line.length]).map((i) => (i < n ? seatFrom(me, n)(i) : i < people ? null : ['rival', 'second'][i - people]));
  }

  #show() {
    for (const x of this.seats) if (this.isHere(x.id)) this.send(x.id, { t: 'room', room: this.view(x.id) });
    this.talk?.looked();
  }

  close() { this.cancel?.(); this.talk?.stop(); }
}
