// La mesa en línea. La partida está en el servidor: aquí se ve desde el propio puesto, se piden las jugadas y se muestran las de todos, en orden.
// Lo que se puede saber de antemano (botar, bajarse, agregar, tomar del pozo) se ve al tiro, con las mismas reglas; el servidor lo confirma o lo corrige.
import { streetLines } from './voice.js';
import { Game } from '../../engine/game.js';
import { roundLines, endLines, pointLines } from '../../audio/voice.js';
import { play, hushVoice } from '../../audio/index.js';
import { announce } from '../../table/announcer.js';
import { dragging, ME, TableBase, VOICE_MS, wait } from '../../table/table-base.js';
import { ALONE } from './ui/alone.js';
import { TEAM } from '../../pairs/ui/index.js';
import { hush, canSpeak, speak } from '../../ui/speech.js';
import { showTurn } from '../../ui/turn-sign.js';

const SIGN_MS = 1800;
const BEHIND = 3; // con más jugadas que éstas por mostrar, se muestran seguidas hasta alcanzar
const over = (s) => s.phase === 'roundEnd' || s.phase === 'gameEnd';

export class OnlineTable extends TableBase {
  /**
   * first: el primer mensaje play. opts: ui (orden del atril), room (la sala), send(mensaje) → ¿salió?, save(ui, partida), over(partida, { places, won }) al terminar → las estrellas que dio, exit(), done('again' | 'home') al terminar la partida.
   */
  constructor(root, first, opts) {
    super(root, Game.restore(first.state), opts.ui, { scores: () => this.sides.showScores(this.game), exit: opts.exit });
    this.opts = opts;
    this.sides = first.teams ? TEAM : ALONE; // quién juega con quién, y cómo se cuenta
    this.room = opts.room;
    this.id = first.game;
    this.seq = first.seq;
    this.online = true;
    this.queue = [];
    this.sent = 0; // jugadas pedidas
    this.pending = []; // las que faltan por contestar
    this.first = first;
    this.mate = first.mate ?? null; // las cartas del compañero, que llegan sólo en el turno propio
    this.peek = this.sides.peek({ model: () => this.model, say: (text) => this.say(text), closed: () => { if (this.alive) this.render(); } });
    this.question = null; // lo que preguntó la compañera, mientras se pueda contestar
    this.ask = this.sides.ask({ answer: (yes) => { this.opts.send({ t: 'answer', n: this.question.n, yes }); this.question = null; } });
  }

  start() {
    const { events } = this.first;
    this.#count(this.first);
    if (events.some((e) => e.type === 'dealt')) return this.openRound();
    this.syncHand();
    this.commit();
    this.#next();
  }

  destroy() {
    this.peek?.destroy();
    this.ask?.destroy();
    this.closePanel?.();
    hush();
    hushVoice();
    super.destroy();
  }

  // ── Lo que la mesa común pregunta ───────────────────────────────────────

  get myTurn() { return super.myTurn && !this.asking; }
  save() {
    this.opts.save(this.ui, this.s);
    if (!this.peek) return;
    // Cómo tiene ordenadas sus cartas, para que su compañero las vea igual.
    const { order, slots } = this.ui, now = JSON.stringify([order, slots]);
    if (now !== this.shared && this.opts.send({ t: 'sort', order, slots })) this.shared = now;
  }
  luisa(voice) { if (voice) hush(); }
  ours(player) { return this.sides.ours(player); }
  get standings() { return this.sides.standings(this.game); }
  announceRound() {
    const { rounds, roundIndex: i, scoring } = this.s;
    if (i === 0) return announce('sala', streetLines(this.id > 1 ? 'rematch' : 'open')); // id: cuántas partidas lleva la sala
    return announce(`ronda-${rounds[i]}`, roundLines(rounds[i], i + 1, rounds.length, scoring));
  }
  /** La partida terminó y se está mirando el final. */
  get ending() { return this.s.phase === 'gameEnd'; }
  /** Quién no está jugando su puesto, y qué se dice de él. */
  get aside() {
    return this.ending ? null : this.room?.seats.map((x) => (!x ? null : x.left || x.pilot ? 'Juega la CPU' : x.here ? null : 'Ausente…')) ?? null; // corto: con cuatro en un teléfono no cabe más
  }
  get guide() {
    if (!this.online) return { text: 'Se cortó la señal. Volviendo a la mesa…' };
    if (this.asking) return { text: 'Un momento…' };
    if (over(this.s) && this.closed) return { text: this.waitingFor };
    return super.guide;
  }
  get waitingFor() {
    const names = (this.room?.seats ?? []).filter((x, i) => i && x && !x.left && !x.ready && !x.pilot).map((x) => x.name);
    return names.length ? `Esperando a ${names.join(' y ')}…` : 'Ya viene la ronda siguiente…';
  }

  /** Las cartas del compañero, mientras se puedan mirar. */
  get mateCards() { return !this.opening && this.s.turn === ME && !over(this.s) ? this.mate : null; }
  mateSorted(mate) {
    if (this.queue.length) { this.queue.at(-1).mate = mate; return; } // se verá junto con la jugada que falta mostrar
    this.mate = mate;
    if (this.mateCards) this.peek?.update(mate);
    this.render();
  }

  /** Mientras las mira no se redibuja nada: el botón está debajo del dedo. */
  render() {
    if (this.peek?.open && this.mateCards) return;
    this.peek?.close();
    super.render();
    this.peek?.place(this.view.root, this.mateCards);
    this.ask?.place(this.view.root, this.question, this.model);
  }

  /** La compañera pregunta si se baja. */
  asked(question) {
    this.question = { ...question, until: performance.now() + question.ms };
    if (this.opening) return;
    play('turn');
    this.render();
  }

  // ── Jugadas propias ─────────────────────────────────────────────────────

  /** Pide la jugada. Si su resultado se conoce de antemano, lo aplica aquí y lo devuelve; si no, queda en camino y devuelve null. */
  apply(action) {
    if (!this.online) return { ok: false, error: 'Se cortó la señal. Espera un momento.', events: [] };
    const guess = Game.restore(structuredClone(this.s)), res = action.type === 'drawStock' ? null : guess.dispatch(ME, action);
    if (res && !res.ok) return res;
    const n = ++this.sent;
    if (!this.opts.send({ t: 'act', n, action })) return { ok: false, error: 'Se cortó la señal. Espera un momento.', events: [] };
    this.pending.push(n);
    // El mazo y las cartas de los demás no se ven desde aquí: lo que dependa de ellos lo dice el servidor.
    if (!res || over(guess.state) || res.events.some((e) => e.type === 'reshuffled')) { this.asking = action.type; return null; }
    this.game = guess;
    return res;
  }

  draw(pile, where = {}) {
    if (pile !== 'stock') return super.draw(pile, where);
    if (!this.myTurn || this.s.phase !== 'draw') return this.say(this.myTurn ? 'Ya sacaste una carta.' : 'Espera tu turno.', true);
    this.placing = { ...where, from: where.from ?? this.view.rect('stock') };
    if (this.act({ type: 'drawStock' }) === null && this.asking) this.render();
  }

  // ── Lo que llega ────────────────────────────────────────────────────────

  /** Un mensaje play. Sin events viene cómo está todo, después de un corte o de una jugada que no valió. */
  receive(m) {
    this.#count(m);
    this.question = null; // siguió la partida: ya no espera respuesta
    if (!m.events.length) {
      this.queue = []; this.pending = []; this.asking = null;
      this.queue.push(m);
    } else if (m.seq > this.seq) this.queue.push(m);
    if (!this.opening) this.#pump();
  }
  carryOn() { this.render(); this.#next(); this.#pump(); }
  /** Una partida terminada se cuenta apenas llega, antes de mostrarla: hay quien cierra el juego sin esperar el final. */
  #count({ state, piloted = false }) {
    if (state.phase !== 'gameEnd') return;
    const game = Game.restore(structuredClone(state)), won = this.sides.outcome(game).how === 'win'; // un empate no es ganar
    this.stars = this.opts.over(state, { places: this.sides.places(game), won, piloted });
  }

  async #pump() {
    if (this.pumping) return;
    this.pumping = true;
    try { while (this.alive && !this.opening && this.queue.length) await this.#show(this.queue.shift()); } finally { this.pumping = false; }
  }

  async #show(m) {
    const before = this.s, [e] = m.events;
    this.seq = m.seq;
    if (m.n) this.pending = this.pending.filter((n) => n > m.n);
    if (e?.type === 'dealt' || (!e && m.state.roundIndex !== before.roundIndex)) { // también si volvió cuando ya iban en otra ronda, o terminándola
      this.#reset(m);
      if (e) return void this.openRound(); // al abrirse sigue la fila
    }
    if (m.n && this.pending.length) return; // ya se ve algo más nuevo, que todavía no confirman
    this.game = Game.restore(m.state);
    this.mate = m.mate ?? null;
    if (!e) { this.shared = null; this.asking = null; this.fresh = null; this.thinking = null; this.selected.clear(); this.syncHand(); this.commit(); return this.#next(); }
    if (e.player === ME) this.#mine(m, before);
    else {
      this.syncHand();
      const ms = this.showMove(e.player, { events: m.events });
      if (e.type !== 'drew' && this.queue.length < BEHIND) await wait(ms);
      if (!this.alive) return;
    }
    this.#next(before);
  }

  #reset(m) {
    this.closePanel?.();
    Object.assign(this, { game: Game.restore(m.state), mate: m.mate ?? null, closed: false, finishing: false, fresh: null, notice: null, asking: null, thinking: null, pending: [], shared: null });
    this.selected.clear();
  }

  /** Lo que hizo la persona, o el piloto por ella. */
  #mine({ events }, before) {
    const [e] = events, asked = this.asking;
    this.asking = null;
    const known = before.hands[ME].length === this.s.hands[ME].length && before.phase === this.s.phase; // ya se había mostrado al jugarla
    if (e.type === 'drew' && !known) {
      const { index = null, slot = null, from = null } = asked ? this.placing ?? {} : {};
      this.motion.origins.set(e.card.id, from ?? this.view.rect(e.from));
      if (e.from === 'stock') this.motion.reveal = e.card.id;
      this.fresh = e.card.id;
      play(e.from === 'stock' ? 'flip' : 'draw');
      this.notice = null;
      if (slot === null || this.down) { this.syncHand(index); this.commit(); } else { this.syncHand(); this.place([e.card.id], slot, index); }
      return;
    }
    if (!known) {
      this.notice = null;
      this.syncHand();
      play(e.type === 'laidDown' ? 'meld' : e.type === 'laidOff' ? 'add' : 'discard', e.type === 'laidDown' ? { count: e.cards.length } : undefined);
      if (e.type === 'laidDown') this.announceFirstDown(ME);
    }
    if (events.some((x) => x.type === 'reshuffled')) play('shuffle');
    this.syncHand();
    this.commit();
  }

  /** Avisa a quién le toca, o cierra la ronda. before: cómo estaba, para no repetir el aviso en medio de un turno. */
  #next(before = null) {
    if (!this.alive || this.opening) return;
    const { s } = this, changed = !before || before.turn !== s.turn || before.turnCount !== s.turnCount;
    if (over(s)) return void this.finishRound();
    this.thinking = s.turn === ME ? null : s.turn;
    if (!changed) return this.render();
    if (s.turn === ME) { play('turn'); this.notice = null; }
    if (this.queue.length < BEHIND) showTurn(s.players[s.turn], SIGN_MS, s.turn === ME);
    this.render();
  }
  afterMove() { if (!this.asking) this.#next(); }

  /** Cómo está la sala: quién se cortó, quién volvió, a quién se espera. */
  seated(room) {
    this.room = room;
    if (!this.alive || this.opening) return;
    this.render();
  }
  signal(online) {
    if (this.online === online) return;
    this.online = online;
    if (!online) this.asking = this.question = null;
    if (this.alive && !this.opening) this.render();
  }

  /** Un rival comenta. */
  hear({ seat, text, ms, acts }) { if (this.alive && !this.opening && !dragging() && canSpeak()) speak(seat, this.s.players[seat], text, ms, acts); }

  // ── Fin de ronda y de partida ───────────────────────────────────────────

  async finishRound() {
    if (this.finishing) return;
    this.finishing = true;
    const round = this.s.roundIndex, still = () => this.alive && this.finishing && this.s.roundIndex === round;
    this.commit();
    const { winner } = this.s.result;
    if (this.s.phase === 'gameEnd') {
      await wait(500);
      if (!still()) return;
      hush();
      const { game } = this, choice = await this.#panel(this.sides.showFinale(game, () => this.#celebrate(), this.stars));
      hushVoice();
      if (this.alive) this.opts.done(choice === 'rematch' ? 'again' : 'home');
      return;
    }
    const mine = this.sides.ours(winner);
    play(mine ? 'win' : 'lose');
    await wait(500);
    if (!still()) return;
    if (this.game.ranking[0].cup !== null && winner !== null) this.luisa(announce(mine ? 'punto' : 'punto-rival', pointLines(mine)), VOICE_MS.point);
    await this.#panel(this.sides.showRoundEnd(this.game, play));
    if (!still()) return;
    this.closed = true;
    this.opts.send({ t: 'ready' });
    this.render();
  }

  /** Espera a que cierren un resumen, y deja cómo cerrarlo si la mesa sigue sin esperar. */
  async #panel(result) {
    const dlg = document.querySelector('dialog.round-end, dialog.finale');
    this.closePanel = () => dlg?.close();
    try { return await result; } finally { this.closePanel = null; }
  }

  #celebrate() {
    const { won, how, tiebreak } = this.sides.outcome(this.game);
    play(won ? 'finale' : 'lose');
    announce(`final-${how}`, [...(tiebreak ? [] : streetLines(how)), ...endLines(how, { tiebreak })]);
  }
}
