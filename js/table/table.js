// La mesa contra la CPU: aplica las jugadas de la persona en el motor, mueve a los rivales y sigue de una ronda a otra.
// La mano, el arrastre y el pintado están en table-base.js. Así se juega en Individual; los demás modos la extienden en su carpeta
// (js/modes/<modo>/table.js) y dicen lo suyo: cómo decide una CPU, qué anuncia Luisa, qué pantallas cierran la ronda y la partida.
import { Cpu } from '../ai/cpu.js';
import { getCharacter } from '../people/characters.js';
import { showScores } from '../ui/dialogs.js';
import { showRoundEnd } from '../ui/round-end.js';
import { showFinale } from '../ui/finale.js';
import { play, hushVoice } from '../audio/index.js';
import { roundLines, endLines, pointLines } from '../audio/voice.js';
import { announce } from './announcer.js';
import { outcomeOf } from '../engine/scoring.js';
import { showTurn } from '../ui/turn-sign.js';
import { Talker } from './talker.js';
import { dragging, ME, PACE, TableBase, VOICE_MS, wait } from './table-base.js';

const SIGN_MS = 1800; // letrero de cambio de turno
const SIGN_LEAD_MS = 1100; // el rival empieza a pensar con su letrero aún a la vista
/** Nadie piensa siempre lo mismo: entre 70 % y 150 % de la pausa. */
const ponder = (ms) => wait(ms * (.7 + Math.random() * .8));
const SLOW_MS = 30000; // turno de la persona sin jugar: alguien comenta, una vez por ronda

export class TableController extends TableBase {
  /**
   * opts: ui (el orden del atril) y a quién avisar: onSave(datos o null), onFinish(downs) al terminar, con en cuántas rondas se bajó la persona, o null si no se sabe → { stars: las que ganó, said: algo bueno de cómo jugó, o null }, onExit(guardado), onRematch().
   * scores(): abre los puntajes. talk: lo que la conversación tiene que saber de este modo (talker.js).
   */
  constructor(root, game, opts, { scores = () => showScores(game), talk = {} } = {}) {
    super(root, game, opts.ui, {
      scores,
      exit: async () => {
        if (this.s.phase === 'gameEnd') return; // terminada, falta sólo mostrar el final
        this.save();
        if (await this.mayExit() && this.alive && this.s.phase !== 'gameEnd') this.opts.onExit(true);
      },
    });
    this.opts = opts;
    this.cpus = game.state.players.map((p) => (p.cpu ? new Cpu(p.level, Math.random, getCharacter(p.character, game.state.scoring)?.plays) : null));
    this.talker = new Talker({ busy: dragging, ...talk });
  }

  // ── Lo que cada modo hace a su manera ───────────────────────────────────

  /** La próxima jugada de la CPU p, o una promesa si tiene que consultarla. */
  decide(p) { return this.cpus[p].next(this.game.view(p)); }
  /** Las frases con que Luisa abre la ronda. */
  roundLines() {
    const { rounds, roundIndex: i, scoring } = this.s;
    return roundLines(rounds[i], i + 1, rounds.length, scoring);
  }
  pointLines(mine) { return pointLines(mine); }
  /** Las del final. how: 'win' | 'lose' | 'tie'. */
  endLines(how, { tiebreak }) { return endLines(how, { tiebreak }); }
  /** Cómo le fue a la persona (scoring.js, outcomeOf). */
  get outcome() { return outcomeOf(this.game.ranking, ME); }
  showRound() { return showRoundEnd(this.game, play); }
  /** El final de la partida → 'rematch' o lo que sea para salir. */
  showFinale(stars, onReveal, said, tessa, bye) { return showFinale(this.game, stars, onReveal, { said, tessa, bye }); }
  /** El rival que quedó más arriba, que es quien ganó si no fue la persona, le dice algo en el podio. En un empate, nadie. */
  get goodbye() {
    const { how } = this.outcome, rival = this.game.ranking.find((x) => !this.ours(x.player)).player;
    return how === 'tie' ? null : this.talker.goodbye(this.s, rival, how === 'win');
  }
  /** ¿Se puede salir así nomás? O una promesa, si hay que preguntar. */
  mayExit() { return this.opts.mayExit?.() ?? true; }
  /** Empieza a jugar la CPU de turno. */
  cheer() {}
  /** Ya jugaron todas las que tocaban. */
  cpusDone() {}

  start() {
    const over = this.s.phase === 'roundEnd' || this.s.phase === 'gameEnd';
    if (!over && this.ui.round !== this.s.roundIndex) return this.openRound();
    this.syncHand();
    this.commit();
    if (over) this.finishRound();
    else this.runCpus();
  }

  destroy() {
    clearTimeout(this.slowTimer);
    this.talker.stop();
    hushVoice();
    super.destroy();
  }

  save() { this.opts.onSave({ state: this.s, ui: this.ui }); }
  luisa(voice, guess) { this.talker.luisa(voice, guess); }
  carryOn() { this.runCpus(); }
  apply(action) { return this.game.dispatch(ME, action); }
  turnOver() { clearTimeout(this.slowTimer); }

  /** En cuántas rondas se bajó la persona, o null si no se anotó desde la primera. */
  get downs() { const { downs } = this.ui; return downs?.length === this.s.rounds.length ? downs.filter(Boolean).length : null; }

  get isCup() { return this.game.ranking[0].cup !== null; }

  /** Devuelve lo que tarda en decirlo (announcer.js), o null si no hay nada que decir. */
  announceRound() { return announce(`ronda-${this.s.rounds[this.s.roundIndex]}`, this.roundLines()); }

  /** Les cuenta a los rivales lo que acaba de pasar; ellos ven si lo comentan. */
  talk(event) { this.talker.tell({ ...event, over: this.s.phase === 'roundEnd' || this.s.phase === 'gameEnd' }, this.s); }

  talkAbout(player, res, giver = null) {
    const e = res.events[0];
    this.talk({ ...e, player, giver, owner: this.s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: res.events.some((x) => x.type === 'reshuffled') });
  }

  afterMove() {
    if (this.s.phase === 'roundEnd' || this.s.phase === 'gameEnd') this.finishRound();
    else if (!this.myTurn) this.runCpus();
  }

  // ── CPU ─────────────────────────────────────────────────────────────────

  /** Un solo ciclo a la vez, aunque la persona juegue antes de que termine el reparto. */
  async runCpus() {
    if (this.cpusRunning) return;
    this.cpusRunning = true;
    try { await this.playCpus(); } finally { this.cpusRunning = false; }
    if (!this.alive) return;
    this.cpusDone();
    if (this.s.phase === 'roundEnd' || this.s.phase === 'gameEnd') this.finishRound();
    else {
      play('turn');
      this.notice = null; // empieza el turno: la guía manda
      this.render();
      if (this.myTurn) {
        showTurn(this.s.players[0], SIGN_MS, true);
        this.talk({ type: 'turn', player: ME });
        clearTimeout(this.slowTimer);
        this.slowTimer = setTimeout(() => { if (this.alive && this.myTurn && !document.hidden) this.talk({ type: 'slow' }); }, SLOW_MS);
      }
    }
  }

  async playCpus() {
    let announced = null; // el turno, no quién: en un duelo la persona puede contestar antes de que termine este ciclo, y le toca al mismo rival
    while (this.alive && this.cpus[this.s.turn] && (this.s.phase === 'draw' || this.s.phase === 'play')) {
      const p = this.s.turn;
      if (announced !== this.s.turnCount) {
        announced = this.s.turnCount;
        this.notice = null;
        this.render();
        showTurn(this.s.players[p], SIGN_MS);
        await wait(SIGN_LEAD_MS);
        if (!this.alive) return;
        this.talk({ type: 'turn', player: p });
        this.cheer();
      }
      if (this.thinking !== p) { this.thinking = p; this.render(); }
      await ponder(PACE.think);
      if (!this.alive) return;
      const action = await this.decide(p);
      if (!this.alive) return;
      const giver = this.lastGiver;
      const res = this.game.dispatch(p, action);
      if (!res.ok) { console.error('Jugada de CPU rechazada', action, res.error); return; }
      const ms = this.showMove(p, res), drew = res.events[0].type === 'drew';
      this.talkAbout(p, res, drew ? giver : null);
      if (!drew) await wait(ms);
    }
  }

  async finishRound() {
    if (this.finishing) return;
    this.finishing = true;
    clearTimeout(this.slowTimer);
    const over = this.s.phase === 'gameEnd', { winner } = this.s.result, mine = over && this.closesWithRound ? this.outcome.won : this.ours(winner);
    if (this.ui.downs) this.ui.downs[this.s.roundIndex] = this.down;
    this.commit();
    if (!over || this.closesWithRound) play(mine ? 'win' : 'lose');
    await wait(500);
    if (!this.alive) return;
    if (over && !this.closesWithRound) return this.finale();
    if (this.isCup && winner !== null) this.talker.luisa(announce(mine ? 'punto' : 'punto-rival', this.pointLines(mine)), VOICE_MS.point);
    if (over) this.opts.onFinish(); // el resultado queda guardado antes de mostrarlo
    const summary = this.showRound();
    this.talk({ type: 'roundEnd' }); // con el resumen ya abierto, que es donde se comenta
    await summary;
    if (!this.alive) return;
    if (over) return this.opts.onDone();
    this.game.dispatch(ME, { type: 'nextRound' });
    this.finishing = false;
    this.fresh = null;
    this.notice = null;
    this.selected.clear();
    this.openRound();
  }
  /** ¿Basta el resumen de la última ronda para contar cómo terminó? Entonces no hay podio. */
  get closesWithRound() { return false; }

  /** Terminó la partida: el podio y qué hacer después. */
  async finale() {
    this.talker.stop();
    const { stars, said, tessa } = this.opts.onFinish(this.downs);
    this.opts.onSave(null);
    const choice = await this.showFinale(stars, () => this.celebrate(stars.length), said, tessa, tessa ? null : this.goodbye);
    hushVoice();
    if (this.alive) (choice === 'rematch' ? this.opts.onRematch : this.opts.onExit)();
  }

  sayEnd(how, lines) { announce(`final-${how}`, lines); }

  celebrate(stars) {
    const { won, how, tiebreak } = this.outcome;
    play(won ? 'finale' : 'lose');
    this.sayEnd(how, this.endLines(how, { stars, tiebreak }));
  }
}
