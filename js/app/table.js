// Controlador de la mesa: traduce gestos en acciones del motor, mueve a la CPU
// y mantiene el estado que es sólo de la persona (orden del atril y zona de armado).
import { sortCards } from '../engine/cards.js';
import { analyzeOpening, extendMeld, jokerSpots, layOffCards, tidy } from '../engine/melds.js';
import { buildGroups } from '../engine/solver.js';
import { Cpu } from '../ai/cpu.js';
import { getCharacter } from './characters.js';
import { TableView } from '../ui/table-view.js';
import { createDnd } from '../ui/dnd.js';
import { fly } from '../ui/anim.js';
import { showScores } from '../ui/dialogs.js';
import { tied, versus } from '../ui/points.js';
import { showRoundEnd } from '../ui/round-end.js';
import { showFinale } from '../ui/finale.js';
import { showDuelRound, showDuelScores } from '../ui/duel-end.js';
import { play, hushVoice, voiceBusy } from '../audio/index.js';
import { roundLines, endLines, cupEndLines, leagueEndLines, leagueRoundLines, pointLines, firstDownLines, duelRoundLines } from '../audio/voice.js';
import { announce, canExclaim, exclaim } from './announcer.js';
import { FULL_GAME, INVERTED, STAGES } from '../engine/rules.js';
import { POINTS } from '../engine/league.js';
import { byCups, duelWinner, duelWins } from '../engine/scoring.js';
import { cheerFor, faceFor } from '../talk/cheer.js';
import { showCheer, hideCheer } from '../ui/cheer.js';
import { bubbled, canSpeak } from '../ui/speech.js';
import { pose } from '../ui/tessa.js';
import { showTurn, hideTurn } from '../ui/turn-sign.js';
import { Talker } from './talker.js';
import { showRound, shuffleShow, flipToDiscard, clearIntro } from '../ui/round-intro.js';

const ME = 0;
const SIGN_MS = 1800; // letrero de cambio de turno
const SIGN_LEAD_MS = 1100; // el rival empieza a pensar con su letrero aún a la vista
// Ritmo de los rivales, en ms: pensar cada jugada, vuelo de la carta y bajada.
const PACE = { think: 1000, fly: 520, meld: 1500 };
/** Nadie piensa siempre lo mismo: entre 70 % y 150 % de la pausa. */
const ponder = (ms) => wait(ms * (.7 + Math.random() * .8));
const CHEER_MS = 2300; // lo que se ve Tessa cuando se asoma: cabe en el turno de un rival
const ROUND_MS = 3000; // letrero de ronda
const DEAL_MS = 1100;
const SLOW_MS = 30000; // turno de la persona sin jugar: alguien comenta, una vez por ronda
const VOICE_MS = { round: 4000, down: 2200, point: 2700 }; // lo que suele hablar Luisa
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const newMotion = () => ({ origins: new Map(), delays: new Map(), reveal: null, deal: false });

let dnd = null, current = null; // un solo juego de listeners para toda la app

/** opts.stage: fase del torneo, si es un duelo. opts.league: fecha del tour, desde 1, si es una de ellas, con opts.season, cómo llegan los tres, y opts.city, la ciudad (talk/cities.js). */
export class TableController {
  constructor(root, game, opts) {
    this.game = game;
    this.opts = opts;
    this.cpus = game.state.players.map((p) => (p.cpu ? new Cpu(p.level, Math.random, getCharacter(p.character, game.state.scoring)?.plays) : null));
    this.ui = opts.ui ?? { order: [], slots: [], round: -1 };
    this.selected = new Set();
    this.fresh = null;
    this.notice = null;
    this.alive = true;
    this.motion = newMotion();
    this.view = new TableView(root, {
      card: (id) => this.tapCard(id),
      zone: (zone) => this.tapZone(zone),
      sort: (mode) => this.sort(mode),
      suggest: () => this.suggest(),
      clear: () => this.clearSlots(),
      layDown: () => this.layDown(),
      discard: () => this.discard([...this.selected][0]),
      scores: () => (this.game.duel ? showDuelScores(this.game, opts.stage, opts.board) : showScores(this.game)),
      exit: () => { if (this.s.phase === 'gameEnd') return; this.save(); this.opts.onExit(true); }, // terminada, falta sólo mostrar el final
    });
    this.talker = new Talker({ busy: () => dnd.dragging, final: opts.stage === STAGES.length - 1, season: opts.season });
    current = this;
    dnd ??= createDnd({
      lift: (el) => current?.lift(el),
      accepts: (item, zone) => current.accepts(item, zone.dataset.drop),
      drop: (item, zone, info) => current.drop(item, zone.dataset.drop, info),
      enter: (zone) => { if (zone.dataset.drop !== 'hand') play('enter'); },
      cancel: () => { play('place'); current?.render(); },
    });
  }

  thinking = null; // rival que está pensando su jugada
  get s() { return this.game.state; }
  opening = false; // mientras se abre la ronda nadie juega
  get myTurn() { return !this.opening && this.s.turn === ME && (this.s.phase === 'draw' || this.s.phase === 'play'); }
  get down() { return this.s.downTurn[ME] !== null; }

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

  /** Apertura: letrero de lo que toca, barajar, repartir y dar vuelta la primera carta. Un toque cierra el letrero y otro salta el resto. */
  async openRound() {
    const { view, s } = this;
    this.opening = true;
    this.talk({ type: 'deal' });
    this.syncHand();
    view.stage('undealt', 'unflipped');
    this.commit();
    this.talker.luisa(this.announceRound(), VOICE_MS.round);
    await showRound({ round: this.game.round, label: this.label }, ROUND_MS);
    if (!this.alive) return;
    let hurried = false;
    const hurry = new Promise((r) => { this.hurry = () => { hurried = true; this.stopIntroSound?.(); clearIntro(); r(); }; });
    document.addEventListener('pointerdown', this.hurry, { once: true });
    await Promise.race([hurry, shuffleShow(view.rect('stock'), () => { if (!hurried) this.stopIntroSound = play('shuffle'); })]);
    if (!this.alive) return;
    view.stage('unflipped');
    this.motion.deal = !hurried;
    if (!hurried) this.stopIntroSound = play('deal', { count: s.hands[ME].length });
    this.render();
    if (!hurried) await Promise.race([hurry, wait(DEAL_MS)]);
    if (!this.alive) return;
    if (!hurried) {
      play('flip');
      await Promise.race([hurry, flipToDiscard(view.rect('stock'), view.rect('discard'), s.discard.at(-1))]);
      if (!this.alive) return;
    }
    document.removeEventListener('pointerdown', this.hurry);
    view.stage();
    this.opening = false;
    this.render();
    this.talk({ type: 'start' });
    await wait(300);
    if (this.alive) this.runCpus();
  }

  destroy() {
    this.alive = false;
    this.stopIntroSound?.();
    document.removeEventListener('pointerdown', this.hurry);
    clearTimeout(this.slowTimer);
    this.talker.stop();
    hushVoice();
    hideTurn();
    hideCheer();
    clearIntro();
    clearTimeout(this.noticeTimer);
    this.view.destroy();
    if (current === this) current = null;
  }

  // ── Estado propio de la mano ────────────────────────────────────────────

  syncHand(insertAt = null) {
    const needs = this.game.round.needs;
    if (this.ui.round !== this.s.roundIndex || this.ui.slots.length !== needs.length) {
      this.ui = { ...(this.ui.tessa && { tessa: this.ui.tessa }), round: this.s.roundIndex, slots: needs.map(() => []), order: [] };
      this.ui.order = sortCards(this.s.hands[ME], 'suit').map((c) => c.id);
    }
    const mine = new Set(this.s.hands[ME].map((c) => c.id));
    const keep = (ids) => ids.filter((id) => mine.has(id));
    this.ui.slots = this.ui.slots.map(keep);
    this.ui.order = keep(this.ui.order);
    const placed = new Set([...this.ui.order, ...this.ui.slots.flat()]);
    const extra = [...mine].filter((id) => !placed.has(id));
    this.ui.order.splice(insertAt ?? this.ui.order.length, 0, ...extra);
    for (const id of this.selected) if (!mine.has(id)) this.selected.delete(id);
  }

  cardsOf(ids) {
    const byId = new Map(this.s.hands[ME].map((c) => [c.id, c]));
    return ids.map((id) => byId.get(id)).filter(Boolean);
  }

  slotStatus(i) {
    const type = this.game.round.needs[i];
    const cards = this.cardsOf(this.ui.slots[i]);
    return cards.length ? analyzeOpening(type, cards, this.s.rules) : { ok: false, reason: '' };
  }

  get slotsReady() { return !this.down && this.ui.slots.every((_, i) => this.slotStatus(i).ok); }

  /** Mueve cartas a la posición index del atril o de una combinación en armado. */
  place(ids, slot, index = null) {
    const moving = new Set(ids), before = this.ui.slots[slot]?.join();
    this.notice = null;
    if (slot === null) {
      this.ui.order = this.ui.order.filter((id) => !moving.has(id));
      this.ui.order.splice(index ?? this.ui.order.length, 0, ...ids);
    } else this.ui.order = this.ui.order.filter((id) => !moving.has(id));

    this.ui.slots = this.ui.slots.map((s, i) => {
      const rest = s.filter((id) => !moving.has(id));
      return i === slot ? rest.toSpliced(index ?? rest.length, 0, ...ids) : rest;
    });
    if (slot !== null) {
      const asked = this.ui.slots[slot].join();
      this.tidySlot(slot, index === null && this.cardsOf(ids).some((c) => c.joker));
      if (asked !== before && this.ui.slots[slot].join() === before && this.cardsOf(ids).every((c) => c.joker))
        this.tell('El joker va en una punta o donde falta un número.');
    }
    this.selected.clear();
    play('place');
    this.commit();
  }

  /** Deja la combinación en orden natural, válida o no. */
  tidySlot(i, fill = false) {
    this.ui.slots[i] = tidy(this.game.round.needs[i], this.cardsOf(this.ui.slots[i]), this.s.rules, { fill }).map((c) => c.id);
  }

  /** Pasa el joker al siguiente lugar posible. Devuelve false si no tiene otro. */
  nextJokerSpot(i) {
    const cards = this.cardsOf(this.ui.slots[i]);
    const { row, at } = jokerSpots(this.game.round.needs[i], cards, this.s.rules);
    if (at.length < 2) return false;
    const joker = cards.find((c) => c.joker), now = cards.indexOf(joker);
    this.ui.slots[i] = row.toSpliced(at.find((p) => p > now) ?? at[0], 0, joker).map((c) => c.id);
    this.notice = null;
    play('place');
    this.commit();
    return true;
  }

  sort(mode) {
    this.ui.order = sortCards(this.cardsOf(this.ui.order), mode).map((c) => c.id);
    play('sort');
    this.commit();
  }

  suggest() {
    if (this.down) return;
    const needs = this.game.round.needs;
    const { cost, groups } = buildGroups(this.s.hands[ME], needs, this.s.rules);
    this.ui.slots = groups.map((g) => g.map((c) => c.id));
    const used = new Set(this.ui.slots.flat());
    this.ui.slots.forEach((_, i) => this.tidySlot(i, true));
    const old = [...this.ui.order, ...this.s.hands[ME].map((c) => c.id)];
    this.ui.order = [...new Set(old)].filter((id) => !used.has(id));
    this.selected.clear();
    play('sort');
    this.say(cost ? `Lo más cerca que estás: ${cost === 1 ? 'falta 1 carta' : `faltan ${cost} cartas`}.` : 'Ya tienes todo para bajarte.');
    this.commit();
  }

  clearSlots() {
    this.notice = null;
    this.ui.order.push(...this.ui.slots.flat());
    this.ui.slots = this.ui.slots.map(() => []);
    play('sort');
    this.commit();
  }

  // ── Arrastrar ───────────────────────────────────────────────────────────

  lift(el) {
    const kind = el.dataset.drag;
    if (kind === 'stock' || kind === 'discard') {
      if (!this.myTurn || this.s.phase !== 'draw') return null;
      const card = kind === 'discard' ? this.s.discard.at(-1) : null;
      return { kind, ids: [], elements: [], ghost: this.view.ghost([card]) };
    }
    if (kind === 'laydown') {
      if (!this.slotsReady || !this.myTurn || this.s.phase !== 'play') return null;
      return { kind, ids: [], carried: this.ui.slots.flat(), elements: [], ghost: this.view.ghost(this.cardsOf(this.ui.slots.flat())) };
    }
    const id = Number(el.dataset.card);
    const all = [...this.ui.slots.flat(), ...this.ui.order];
    const ids = this.selected.has(id) ? all.filter((x) => this.selected.has(x)) : [id];
    play('lift');
    return { kind: 'cards', ids, carried: ids, elements: this.view.elementsOf(ids), ghost: this.view.ghost(this.cardsOf(ids)) };
  }

  accepts(item, target) {
    const [zone, arg] = target.split(':');
    if (item.kind === 'laydown') return zone === 'table';
    if (item.kind !== 'cards') return zone === 'hand' || (zone === 'slot' && !this.down);
    if (zone === 'hand') return true;
    if (zone === 'slot') return !this.down;
    const playing = this.myTurn && this.s.phase === 'play';
    if (zone === 'discard') return playing && item.ids.length === 1;
    if (zone === 'meld') {
      return playing && this.game.canLayOff(ME) && this.layOffOrder(item.ids, Number(arg)) !== null;
    }
    return false;
  }

  drop(item, target, { index, side, rects }) {
    const [zone, arg] = target.split(':');
    // Las cartas siguen viaje desde donde las soltaste.
    item.carried?.forEach((id, i) => this.motion.origins.set(id, rects[i]));
    if (item.kind === 'stock' || item.kind === 'discard') {
      this.draw(item.kind, { index, slot: zone === 'slot' ? Number(arg) : null, from: rects[0] });
    } else if (item.kind === 'laydown') this.layDown();
    else if (zone === 'hand') this.place(item.ids, null, index);
    else if (zone === 'slot') this.place(item.ids, Number(arg), index);
    else if (zone === 'discard') this.discard(item.ids[0]);
    else if (zone === 'meld') this.layOff(item.ids, Number(arg), side);
  }

  // ── Tocar (alternativa a arrastrar, también con teclado) ────────────────

  tapCard(id) {
    const slot = this.ui.slots.findIndex((s) => s.includes(id));
    const others = [...this.selected].filter((x) => !this.ui.slots[slot]?.includes(x));
    if (slot >= 0 && others.length) return this.place([...this.selected], slot);
    if (slot >= 0 && !this.selected.size && this.cardsOf([id])[0]?.joker && this.nextJokerSpot(slot)) return;
    play(this.selected.has(id) ? 'release' : 'lift');
    this.selected.has(id) ? this.selected.delete(id) : this.selected.add(id);
    this.render();
  }

  tapZone(target) {
    const [zone, arg] = target.split(':');
    const ids = [...this.ui.slots.flat(), ...this.ui.order].filter((x) => this.selected.has(x));
    if (zone === 'stock') return this.draw('stock');
    if (zone === 'discard') {
      if (this.myTurn && this.s.phase === 'draw') return this.draw('discard');
      if (ids.length === 1) return this.discard(ids[0]);
      return this.say(ids.length ? 'Se bota una sola carta.' : 'Arrastra aquí la carta que quieres botar.');
    }
    if (!ids.length) return;
    if (zone === 'hand') this.place(ids, null);
    else if (zone === 'slot') this.place(ids, Number(arg));
    else if (zone === 'meld') this.layOff(ids, Number(arg), 'end');
  }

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

  /** Orden en que varias cartas pueden agregarse a una combinación, o null. */
  layOffOrder(ids, meldId, side = 'end') {
    let meld = this.s.melds.find((m) => m.id === meldId);
    let left = this.cardsOf(ids);
    const order = [];
    while (left.length) {
      // Los naturales primero: así el comodín no ocupa el lugar de otra carta elegida.
      const next = [...left].sort((a, b) => a.joker - b.joker).find((c) => extendMeld(meld, c, this.s.rules, side));
      if (!next) return null;
      meld = extendMeld(meld, next, this.s.rules, side);
      order.push(next.id);
      left = left.filter((c) => c !== next);
    }
    return order;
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

  /** Sólo con la primera bajada, y si la ronda sigue: al cerrar bajándose ya no hay a quién avisar. */
  announceFirstDown(player) {
    const { phase, downTurn } = this.s;
    if (phase === 'roundEnd' || phase === 'gameEnd' || downTurn.filter((t) => t !== null).length !== 1) return;
    this.talker.luisa(announce('bajada', firstDownLines(player !== ME)), VOICE_MS.down);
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
      const name = this.s.players[p].name;
      const ms = PACE.fly;
      const e = res.events[0];
      this.notice = null;
      if (e.type === 'drew') {
        const from = this.view.rect(e.from);
        if (e.from === 'discard') this.tell(`${name} toma del pozo`);
        this.commit();
        fly(from, this.view.rect(`seat:${p}`), e.from === 'discard' ? e.card : null, ms);
        play('draw');
        this.talkAbout(p, res, giver);
        continue;
      }
      this.thinking = null;
      const seat = this.view.rect(`seat:${p}`);
      if (e.type === 'laidDown') {
        e.cards.forEach((id, i) => { this.motion.origins.set(id, seat); this.motion.delays.set(id, i * 45); });
        this.tell(`¡${name} se bajó!`);
        play('meld', { count: e.cards.length });
        this.announceFirstDown(p);
      } else {
        this.motion.origins.set(e.card.id, seat);
        if (e.type === 'laidOff') this.tell(`${name} agrega a la mesa`);
        play(e.type === 'laidOff' ? 'add' : 'discard');
        if (res.events.some((x) => x.type === 'reshuffled')) play('shuffle');
      }
      this.commit();
      this.talkAbout(p, res);
      await wait(e.type === 'laidDown' ? PACE.meld : ms); // que se alcance a ver la carta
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
    if (byCups(this.s.scoring) && winner !== null) this.talker.luisa(announce(winner === ME ? 'punto' : 'punto-rival', pointLines(winner === ME)), VOICE_MS.point);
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
    announce(`final-${how}`, this.opts.league ? leagueEndLines(mine.place, won && how === 'tie') : byCups(this.s.scoring) ? cupEndLines(how, this.s.scoring, { stars, tiebreak }) : endLines(how));
  }

  // ── Pintado ─────────────────────────────────────────────────────────────

  /** Aviso sin repintar: lo muestra el próximo render. */
  tell(text, bad = false) {
    this.notice = { notice: text, bad };
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => { this.notice = null; if (this.alive) this.render(); }, 2400);
  }

  say(text, bad = false) {
    this.tell(text, bad);
    this.render();
  }

  save() { this.opts.onSave({ state: this.s, ui: this.ui }); }

  commit() {
    this.save();
    this.render();
  }

  /** Qué paso del turno toca y cómo se dice; un aviso reemplaza el texto, no el paso. */
  get prompt() { return { ...this.guide, ...this.notice }; }

  get guide() {
    const { phase, turn, players } = this.s;
    if (this.opening) return { text: 'Repartiendo…' };
    if (phase !== 'draw' && phase !== 'play') return { text: 'Fin de la ronda' };
    if (!this.myTurn) return { who: turn, text: `${players[turn].name} ${this.thinking === turn ? 'está pensando…' : 'juega'}` };
    if (phase === 'draw') return { step: 0, text: 'Saca del mazo o del pozo' };
    if (this.slotsReady) return { step: 1, text: '¡Ya puedes bajarte!' };
    const throwing = this.selected.size === 1 ? 'Bota la carta elegida' : 'Bota una carta';
    if (!this.game.canLayOff(ME)) return { step: 2, text: throwing, skip: !this.down };
    const n = layOffCards(this.s.hands[ME], this.s.melds, this.s.rules).length;
    if (!n) return { step: 2, text: throwing };
    return { step: 1, text: n === 1 ? 'Agrega la que calza o bota' : `Agrega las ${n} que calzan o bota` };
  }

  /** Con una carta en la mano no se redibuja nada debajo del dedo. */
  repaintLater() {
    if (!this.alive || this.waiting) return;
    this.waiting = setInterval(() => {
      if (this.alive && dnd.active) return;
      clearInterval(this.waiting);
      this.waiting = null;
      this.render();
    }, 50);
  }

  render() {
    if (!this.alive || dnd?.active) return this.repaintLater();
    const layOffIds = this.selected.size && this.myTurn && this.s.phase === 'play' && this.game.canLayOff(ME)
      ? this.s.melds.filter((m) => this.layOffOrder([...this.selected], m.id)).map((m) => m.id) : [];
    const canAdd = this.myTurn && this.s.phase === 'play' && this.game.canLayOff(ME);
    const useful = new Set(layOffCards(this.s.hands[ME], this.s.melds, this.s.rules).map((c) => c.id)); // vacío mientras nadie se baje
    this.view.render({
      useful,
      canAdd,
      state: this.s,
      label: this.game.duel ? this.label : null, place: this.opts.city?.name,
      round: this.game.round,
      ranking: this.game.ranking,
      me: ME,
      myTurn: this.myTurn,
      thinking: this.thinking,
      down: this.down,
      rack: this.cardsOf(this.ui.order),
      slots: this.ui.slots.map((ids, i) => ({ cards: this.cardsOf(ids), status: this.slotStatus(i) })),
      canLayDown: this.slotsReady && this.myTurn && this.s.phase === 'play',
      selected: this.selected,
      fresh: this.fresh,
      layOffIds,
      prompt: this.prompt,
      canDiscard: this.myTurn && this.s.phase === 'play' && this.selected.size === 1,
    }, this.motion);
    this.motion = newMotion();
  }
}
