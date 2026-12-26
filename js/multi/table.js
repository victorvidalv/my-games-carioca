// La mesa en línea. La partida está en el servidor: aquí se ve desde el propio puesto, se piden las jugadas y se muestran las de todos, en orden.
// Lo que se puede saber de antemano (botar, bajarse, agregar, tomar del pozo) se ve al tiro, con las mismas reglas; el servidor lo confirma o lo corrige.
import { streetLines } from './voice.js';
import { Game } from '../engine/game.js';
import { roundLines, endLines, cupEndLines, pointLines } from '../audio/voice.js';
import { play, hushVoice } from '../audio/index.js';
import { announce } from '../app/announcer.js';
import { dragging, ME, TableBase, VOICE_MS, wait } from '../app/table-base.js';
import { showScores } from '../ui/dialogs.js';
import { tied } from '../ui/points.js';
import { showRoundEnd } from '../ui/round-end.js';
import { showFinale } from '../ui/finale.js';
import { hush, canSpeak, speak } from '../ui/speech.js';
import { showTurn } from '../ui/turn-sign.js';

const SIGN_MS = 1800;
const BEHIND = 3; // con más jugadas que éstas por mostrar, se muestran seguidas hasta alcanzar
const over = (s) => s.phase === 'roundEnd' || s.phase === 'gameEnd';

export class OnlineTable extends TableBase {
  /**
   * first: el primer mensaje play. opts: ui (orden del atril), room (la sala), send(mensaje) → ¿salió?, save(ui, partida), over(partida) al terminar, exit(), done('again' | 'home') al terminar la partida.
   */
  constructor(root, first, opts) {
    super(root, Game.restore(first.state), opts.ui, { scores: () => showScores(this.game), exit: opts.exit });
    this.opts = opts;
    this.room = opts.room;
    this.id = first.game;
    this.seq = first.seq;
    this.online = true;
    this.queue = [];
    this.sent = 0; // jugadas pedidas
    this.pending = []; // las que faltan por contestar
    this.first = first;
  }

  start() {
    const { events } = this.first;
    if (events.some((e) => e.type === 'dealt')) return this.openRound();
    this.syncHand();
    this.commit();
    this.#next();
  }

  destroy() {
    this.closePanel?.();
    hush();
    hushVoice();
    super.destroy();
  }

  // ── Lo que la mesa común pregunta ───────────────────────────────────────

  get myTurn() { return super.myTurn && !this.asking; }
  save() { this.opts.save(this.ui, this.s); }
  luisa(voice) { if (voice) hush(); }
  announceRound() {
    const { rounds, roundIndex: i, scoring } = this.s;
    if (i === 0) return announce('sala', streetLines(this.id > 1 ? 'rematch' : 'open')); // id: cuántas partidas lleva la sala
    return announce(`ronda-${rounds[i]}`, roundLines(rounds[i], i + 1, rounds.length, scoring));
  }
  /** La partida terminó y se está mirando el final. */
  get ending() { return this.s.phase === 'gameEnd'; }
  /** Quién no está jugando su puesto, y qué se dice de él. */
  get aside() {
    return this.ending ? null : this.room?.seats.map((x) => (!x ? null : x.left ? 'Se fue: juega la CPU' : x.here ? (x.pilot ? 'No responde: juega la CPU' : null) : x.pilot ? 'Salió: juega la CPU' : 'Salió un momento…')) ?? null;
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
    if (!m.events.length) {
      this.queue = []; this.pending = []; this.asking = null;
      this.queue.push(m);
    } else if (m.seq > this.seq) this.queue.push(m);
    if (!this.opening) this.#pump();
  }
  carryOn() { this.render(); this.#next(); this.#pump(); }

  async #pump() {
    if (this.pumping) return;
    this.pumping = true;
    try { while (this.alive && !this.opening && this.queue.length) await this.#show(this.queue.shift()); } finally { this.pumping = false; }
  }

  async #show(m) {
    const before = this.s, [e] = m.events;
    this.seq = m.seq;
    if (m.n) this.pending = this.pending.filter((n) => n > m.n);
    if (e?.type === 'dealt' || (!e && m.state.roundIndex !== before.roundIndex && !over(m.state))) { // también si volvió cuando ya iban en otra ronda
      this.#reset(m);
      if (e) return void this.openRound(); // al abrirse sigue la fila
    }
    if (m.n && this.pending.length) return; // ya se ve algo más nuevo, que todavía no confirman
    this.game = Game.restore(m.state);
    if (!e) { this.asking = null; this.fresh = null; this.thinking = null; this.selected.clear(); this.syncHand(); this.commit(); return this.#next(); }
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
    Object.assign(this, { game: Game.restore(m.state), closed: false, finishing: false, fresh: null, notice: null, asking: null, thinking: null, pending: [] });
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
    if (!online) this.asking = null;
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
      this.opts.over(this.s);
      await wait(500);
      if (!still()) return;
      hush();
      const { game } = this, choice = await this.#panel(showFinale(game, [], () => this.#celebrate()));
      hushVoice();
      if (this.alive) this.opts.done(choice === 'rematch' ? 'again' : 'home');
      return;
    }
    play(winner === ME ? 'win' : 'lose');
    await wait(500);
    if (!still()) return;
    if (this.game.ranking[0].cup !== null && winner !== null) this.luisa(announce(winner === ME ? 'punto' : 'punto-rival', pointLines(winner === ME)), VOICE_MS.point);
    await this.#panel(showRoundEnd(this.game, play));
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
    const { winners, ranking } = this.game, won = winners.includes(ME), how = winners.length > 1 ? 'tie' : won ? 'win' : 'lose', mine = ranking.find((r) => r.player === ME);
    play(won ? 'finale' : 'lose');
    const usual = mine.cup !== null ? cupEndLines(how, this.s.scoring, { tiebreak: mine.cup === ranking[0].cup && tied(mine, ranking) }) : endLines(how);
    announce(`final-${how}`, [...streetLines(how), ...usual]);
  }
}
