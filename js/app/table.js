// La mesa contra la CPU: aplica las jugadas de la persona en el motor, mueve a los rivales y sigue de una ronda a otra.
// La mano, el arrastre y el pintado están en table-base.js.
import { Cpu } from '../ai/cpu.js';
import { getCharacter } from './characters.js';
import { showScores } from '../ui/dialogs.js';
import { tied, versus } from '../ui/points.js';
import { showRoundEnd } from '../ui/round-end.js';
import { showFinale } from '../ui/finale.js';
import { showDuelRound, showDuelScores } from '../ui/duel-end.js';
import { play, hushVoice, voiceBusy } from '../audio/index.js';
import { roundLines, endLines, cupEndLines, leagueEndLines, leagueRoundLines, pointLines, duelRoundLines } from '../audio/voice.js';
import { announce, canExclaim, exclaim } from './announcer.js';
import { FULL_GAME, INVERTED, STAGES } from '../engine/rules.js';
import { POINTS } from '../engine/league.js';
import { duelWinner, duelWins } from '../engine/scoring.js';
import { cheerFor, faceFor } from '../talk/cheer.js';
import { showCheer, hideCheer } from '../ui/cheer.js';
import { bubbled, canSpeak } from '../ui/speech.js';
import { pose } from '../ui/tessa.js';
import { showTurn } from '../ui/turn-sign.js';
import { Talker } from './talker.js';
import { dragging, ME, PACE, TableBase, VOICE_MS, wait } from './table-base.js';

const SIGN_MS = 1800; // letrero de cambio de turno
const SIGN_LEAD_MS = 1100; // el rival empieza a pensar con su letrero aún a la vista
/** Nadie piensa siempre lo mismo: entre 70 % y 150 % de la pausa. */
const ponder = (ms) => wait(ms * (.7 + Math.random() * .8));
const CHEER_MS = 2300; // lo que se ve Tessa cuando se asoma: cabe en el turno de un rival
const SLOW_MS = 30000; // turno de la persona sin jugar: alguien comenta, una vez por ronda

/** opts.stage: fase del torneo, si es un duelo. opts.league: fecha del tour, desde 1, si es una de ellas, con opts.season, cómo llegan los tres, y opts.city, la ciudad (talk/cities.js). */
export class TableController extends TableBase {
  constructor(root, game, opts) {
    super(root, game, opts.ui, {
      scores: () => (game.duel ? showDuelScores(game, opts.stage, opts.board) : showScores(game)),
      exit: () => { if (this.s.phase === 'gameEnd') return; this.save(); this.opts.onExit(true); }, // terminada, falta sólo mostrar el final
    });
    this.opts = opts;
    this.cpus = game.state.players.map((p) => (p.cpu ? new Cpu(p.level, Math.random, getCharacter(p.character, game.state.scoring)?.plays) : null));
    this.talker = new Talker({ busy: dragging, final: opts.stage === STAGES.length - 1, season: opts.season });
  }

  /** En qué va: la ronda de la partida o, en un duelo, la fase y la ronda, que se repite si empataron. */
  get label() {
    const { roundIndex: i, rounds, scores } = this.s;
    if (!this.game.duel) return `${this.opts.league ? `${this.opts.city.name} · ` : ''}Ronda ${i + 1} de ${rounds.length}`;
    // Con la ronda recién terminada, scores ya trae su resultado: sólo cuentan las anteriores.
    const before = scores.slice(0, i), wins = duelWins(before);
    const which = before.length && duelWinner(before.at(-1)) === null ? 'Se repite la ronda' : wins.every((n) => n === this.game.goal - 1) ? `Van ${versus(...wins)}` : `Ronda ${wins[0] + wins[1] + 1}`;
    return `${STAGES[this.opts.stage].name} · ${which}`;
  }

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
    hideCheer();
    super.destroy();
  }

  get place() { return this.opts.city?.name; }
  save() { this.opts.onSave({ state: this.s, ui: this.ui }); }
  luisa(voice, guess) { this.talker.luisa(voice, guess); }
  carryOn() { this.runCpus(); }

  // ── Acciones en el motor ────────────────────────────────────────────────

  act(action, insertAt = null) {
    if (this.opening) return null;
    const res = this.game.dispatch(ME, action);
    if (!res.ok) { play('error'); this.say(res.error, true); return null; }
    if (res.events.some((x) => x.type === 'reshuffled')) play('shuffle');
    this.notice = null;
    this.syncHand(insertAt);
    this.commit();
    return res;
  }

  draw(pile, { index = null, slot = null, from = null } = {}) {
    const card = this.s[pile].at(-1);
    if (!this.myTurn || this.s.phase !== 'draw' || !card) return this.say(this.myTurn ? 'Ya sacaste una carta.' : 'Espera tu turno.', true);
    this.motion.origins.set(card.id, from ?? this.view.rect(pile));
    if (pile === 'stock') this.motion.reveal = card.id;
    this.fresh = card.id;
    play(pile === 'stock' ? 'flip' : 'draw');
    const event = { type: 'drew', player: ME, from: pile, card, giver: this.lastGiver };
    if (slot === null) {
      if (this.act({ type: pile === 'stock' ? 'drawStock' : 'drawDiscard' }, index)) this.talk(event);
      return;
    }
    this.game.dispatch(ME, { type: pile === 'stock' ? 'drawStock' : 'drawDiscard' });
    this.syncHand();
    this.place([card.id], slot, index);
    this.talk(event);
  }

  discard(id) {
    const res = id === undefined ? null : this.act({ type: 'discard', card: id });
    if (!res) return;
    play('discard');
    this.fresh = null;
    clearTimeout(this.slowTimer);
    this.talkAbout(ME, res);
    this.afterMove();
  }

  layDown() {
    if (!this.slotsReady) return this.say('Completa todas las combinaciones para bajarte.', true);
    const groups = this.ui.slots.map((s) => s.slice());
    const res = this.act({ type: 'layDown', groups });
    if (res) {
      play('meld', { count: groups.flat().length });
      this.announceFirstDown(ME);
      this.talkAbout(ME, res);
      this.afterMove();
    }
  }

  layOff(ids, meld, side) {
    const order = this.layOffOrder(ids, meld, side) ?? ids.slice(0, 1);
    let moved = 0;
    for (const card of order) {
      if (!this.act({ type: 'layOff', card, meld, side })) break;
      moved++;
      if (!this.myTurn) break;
    }
    if (moved) { play('add'); this.talk({ type: 'laidOff', player: ME, count: moved, owner: this.s.melds.find((m) => m.id === meld)?.owner }); this.afterMove(); }
  }

  /** Devuelve lo que tarda en decirlo (announcer.js), o null si no hay nada que decir. */
  announceRound() {
    const { rounds, roundIndex: i, scores } = this.s, id = rounds[i];
    if (this.game.duel) {
      // Lo que se dice del marcador va una vez: si la ronda se repite por empate, sólo se dice lo que toca.
      const wins = duelWins(scores), again = scores.length > 0 && duelWinner(scores.at(-1)) === null;
      return (!again && announce(`duelo-${wins.join('-')}`, duelRoundLines(id, wins, this.game.goal))) || announce(`ronda-${id}`, roundLines(id, i + 1, rounds.length, this.s.scoring));
    }
    if (this.opts.league) return announce(`ronda-${id}`, leagueRoundLines(id, i + 1, rounds.length, this.opts.league));
    // Una partida antigua podía tener otras rondas: ahí los anuncios no calzarían.
    const usual = this.s.scoring === 'invertido' ? INVERTED : FULL_GAME.filter((x) => rounds.includes(x));
    return rounds.join() !== usual.join() ? null : announce(`ronda-${id}`, roundLines(id, i + 1, rounds.length, this.s.scoring));
  }

  /** En el tour, Tessa se asoma mientras juega un rival, si pasó algo que lo merezca y nadie más está hablando. */
  cheer() {
    if (!this.opts.league || voiceBusy() || !canSpeak() || bubbled()) return;
    const memo = this.ui.tessa ??= { said: [], tried: [] }, now = cheerFor(this.s, memo, Math.random, canExclaim), line = now && exclaim(now.id), face = line && faceFor(line.id, memo);
    this.save();
    if (!line) return;
    showCheer({ text: line.text, face: pose(face, this.opts.city.wear), ms: CHEER_MS });
    this.talker.luisa(line.voice.then((ms) => Math.max(ms, CHEER_MS)), CHEER_MS); // los globos esperan a que termine
  }

  /** Quién botó la carta que está arriba del pozo (-1: la puso el reparto). */
  get lastGiver() { return this.s.history.findLast((x) => x.type !== 'reshuffle')?.player ?? -1; }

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
    hideCheer();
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
    let announced = null;
    while (this.alive && this.cpus[this.s.turn] && (this.s.phase === 'draw' || this.s.phase === 'play')) {
      const p = this.s.turn;
      if (announced !== p) {
        announced = p;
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
      const action = this.cpus[p].next(this.game.view(p));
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
    const over = this.s.phase === 'gameEnd';
    this.commit();
    const duel = this.game.duel;
    if (!over || duel) play(this.s.result.winner === ME ? 'win' : 'lose');
    await wait(500);
    if (!this.alive) return;
    if (over && !duel) {
      this.talker.stop();
      const { league } = this.opts, stars = this.opts.onFinish();
      if (!league) this.opts.onSave(null);
      const choice = await showFinale(this.game, stars, () => this.celebrate(stars.length), league && { city: this.opts.city, points: POINTS[this.game.places[ME] - 1] });
      hushVoice();
      if (!this.alive) return;
      if (choice === 'next') return this.opts.onDone();
      return choice === 'rematch' ? this.opts.onRematch() : this.opts.onExit();
    }
    const { winner } = this.s.result;
    if (this.game.ranking[0].cup !== null && winner !== null) this.talker.luisa(announce(winner === ME ? 'punto' : 'punto-rival', pointLines(winner === ME)), VOICE_MS.point);
    if (over) this.opts.onFinish(); // el resultado del duelo queda guardado antes de mostrarlo
    const summary = duel ? showDuelRound(this.game, this.opts.stage) : showRoundEnd(this.game, play);
    this.talk({ type: 'roundEnd' }); // con el resumen ya abierto, que es donde se comenta
    await summary;
    if (!this.alive) return;
    if (over) return this.opts.onDuelEnd();
    this.game.dispatch(ME, { type: 'nextRound' });
    this.finishing = false;
    this.fresh = null;
    this.notice = null;
    this.selected.clear();
    this.openRound();
  }

  celebrate(stars) {
    const { winners, ranking } = this.game, won = winners.includes(ME);
    const how = winners.length > 1 ? 'tie' : won ? 'win' : 'lose';
    play(won ? 'finale' : 'lose');
    const mine = ranking.find((r) => r.player === ME);
    const tiebreak = mine.cup === ranking[0].cup && tied(mine, ranking);
    announce(`final-${how}`, this.opts.league ? leagueEndLines(mine.place, won && how === 'tie') : mine.cup !== null ? cupEndLines(how, this.s.scoring, { stars, tiebreak }) : endLines(how));
  }

  save() { this.opts.onSave({ state: this.s, ui: this.ui }); }

}
