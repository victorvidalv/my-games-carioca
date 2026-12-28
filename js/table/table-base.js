// Lo que tiene toda mesa, juegue uno contra la CPU o varias personas en línea: la mano ordenada a gusto, la zona de armado,
// arrastrar y tocar, abrir la ronda, mostrar lo que hace un rival y pintar. No decide de quién es el turno ni quién mueve a los demás.
// Quien la extiende (table.js, modes/*/table.js) dice cómo se aplica una jugada (apply), qué sigue al abrirse la ronda (carryOn) y después de
// jugar (afterMove) y, si quiere, el resto de lo que está bajo «Lo que cada mesa hace a su manera».
import { sortCards } from '../engine/cards.js';
import { analyzeOpening, extendMeld, jokerSpots, layOffCards, tidy } from '../engine/melds.js';
import { buildGroups } from '../engine/solver.js';
import { TableView } from '../ui/table-view.js';
import { createDnd } from '../ui/dnd.js';
import { fly } from '../ui/anim.js';
import { hideTurn } from '../ui/turn-sign.js';
import { showRound, shuffleShow, flipToDiscard, clearIntro } from '../ui/round-intro.js';
import { play } from '../audio/index.js';
import { firstDownLines } from '../audio/voice.js';
import { announce } from './announcer.js';

export const ME = 0;
// Ritmo de los rivales, en ms: pensar cada jugada, vuelo de la carta y bajada.
export const PACE = { think: 1000, fly: 520, meld: 1500 };
export const VOICE_MS = { round: 4000, down: 2200, point: 2700 }; // lo que suele hablar Luisa
const ROUND_MS = 3000; // letrero de ronda
const DEAL_MS = 1100;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const newMotion = () => ({ origins: new Map(), delays: new Map(), reveal: null, deal: false });

let dnd = null, current = null; // un solo juego de listeners para toda la app
/** ¿La persona tiene una carta en el aire? */
export const dragging = () => !!dnd?.dragging;

export class TableBase {
  /** ui: el orden del atril y lo que se está armando, si se retoma. on: qué hacen los botones de puntajes y salir. */
  constructor(root, game, ui, on) {
    this.game = game;
    this.ui = ui ?? { order: [], slots: [], round: -1 };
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
      scores: on.scores,
      exit: on.exit,
    });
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
  get label() { return `Ronda ${this.s.roundIndex + 1} de ${this.s.rounds.length}`; }

  // Lo que cada mesa hace a su manera.
  get city() { return undefined; } // la ciudad, si es una fecha del tour
  get aside() { return null; } // quien no está jugando su puesto: { [puesto]: lo que se dice de él }
  apply() { throw new Error('Falta decir cómo se aplica una jugada'); } // lo que contesta el motor, o null si la jugada quedó en camino
  carryOn() {} // la ronda ya está abierta
  afterMove() {} // la persona jugó
  turnOver() {} // la persona botó
  save() {}
  talk() {}
  talkAbout() {}
  luisa() {}
  announceRound() { return null; }
  /** ¿Se reparte antes de saber qué toca? Entonces se dice con las cartas ya en la mano. */
  get blind() { return false; }
  /** Un dibujo para el letrero de la ronda, en vez del ejemplo de siempre; o null. */
  get goalArt() { return null; }
  /** Dice qué toca en esta ronda. */
  async showGoal() {
    this.luisa(this.announceRound(), VOICE_MS.round);
    await showRound({ round: this.game.round, label: this.label, art: this.goalArt }, ROUND_MS);
  }

  /** Apertura: letrero de lo que toca, barajar, repartir y dar vuelta la primera carta. Un toque cierra el letrero y otro salta el resto. */
  async openRound() {
    const { view, s, blind } = this, dark = blind ? ['secret'] : [];
    this.opening = true;
    this.talk({ type: 'deal' });
    this.syncHand();
    view.stage('undealt', 'unflipped', ...dark);
    this.commit();
    if (!blind) await this.showGoal();
    if (!this.alive) return;
    let hurried = false;
    const hurry = new Promise((r) => { this.hurry = () => { hurried = true; this.stopIntroSound?.(); clearIntro(); r(); }; });
    document.addEventListener('pointerdown', this.hurry, { once: true });
    await Promise.race([hurry, shuffleShow(view.rect('stock'), () => { if (!hurried) this.stopIntroSound = play('shuffle'); })]);
    if (!this.alive) return;
    view.stage('unflipped', ...dark);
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
    if (blind) {
      view.stage(...dark);
      await this.showGoal();
      if (!this.alive) return;
    }
    view.stage();
    this.opening = false;
    this.render();
    this.talk({ type: 'start' });
    await wait(300);
    if (this.alive) this.carryOn();
  }

  destroy() {
    this.alive = false;
    this.stopIntroSound?.();
    document.removeEventListener('pointerdown', this.hurry);
    hideTurn();
    clearIntro();
    clearTimeout(this.noticeTimer);
    this.view.destroy();
    if (current === this) current = null;
  }

  // ── Estado propio de la mano ────────────────────────────────────────────

  syncHand(insertAt = null) {
    const needs = this.game.round.needs;
    if (this.ui.round !== this.s.roundIndex || this.ui.slots.length !== needs.length) {
      this.ui = { ...(this.ui.tessa && { tessa: this.ui.tessa }), downs: this.s.roundIndex ? this.ui.downs : [], round: this.s.roundIndex, slots: needs.map(() => []), order: [] };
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

  // ── Acciones en el motor ────────────────────────────────────────────────

  /** Quién botó la carta que está arriba del pozo (-1: la puso el reparto). */
  get lastGiver() { return this.s.history.findLast((x) => x.type !== 'reshuffle')?.player ?? -1; }

  /** Una jugada de la persona. Devuelve lo que contesta el motor, o null si no se pudo. */
  act(action, insertAt = null) {
    if (this.opening) return null;
    const res = this.apply(action);
    if (!res) return null;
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
    if (!this.apply({ type: pile === 'stock' ? 'drawStock' : 'drawDiscard' })?.ok) return;
    this.syncHand();
    this.place([card.id], slot, index);
    this.talk(event);
  }

  discard(id) {
    const res = id === undefined ? null : this.act({ type: 'discard', card: id });
    if (!res) return;
    play('discard');
    this.fresh = null;
    this.turnOver();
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

  // ── Jugadas de otros ────────────────────────────────────────────────────

  /** Muestra lo que hizo otro jugador; el motor ya lo aplicó. Devuelve cuánto esperar para que se alcance a ver. */
  showMove(p, { events }) {
    const { name } = this.s.players[p], e = events[0];
    this.notice = null;
    if (e.type === 'drew') {
      const from = this.view.rect(e.from);
      if (e.from === 'discard') this.tell(`${name} toma del pozo`);
      this.commit();
      fly(from, this.view.rect(`seat:${p}`), e.from === 'discard' ? e.card : null, PACE.fly);
      play('draw');
      return 0;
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
      if (events.some((x) => x.type === 'reshuffled')) play('shuffle');
    }
    this.commit();
    return e.type === 'laidDown' ? PACE.meld : PACE.fly; // que se alcance a ver la carta
  }

  /** Sólo con la primera bajada, y si la ronda sigue: al cerrar bajándose ya no hay a quién avisar. */
  announceFirstDown(player) {
    const { phase, downTurn } = this.s;
    if (phase === 'roundEnd' || phase === 'gameEnd' || downTurn.filter((t) => t !== null).length !== 1) return;
    this.luisa(announce('bajada', this.downLines(player)), VOICE_MS.down);
  }

  /** ¿Lo que hace ese puesto le sirve a la persona? */
  ours(player) { return player === ME; }
  /** Lo que dice Luisa cuando ese puesto es el primero en bajarse. */
  downLines(player) { return firstDownLines(!this.ours(player)); }
  /** Cómo va cada uno, junto a su nombre. */
  get standings() { return this.game.ranking; }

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
    const chosen = this.selected.size;
    // Sin bajarse todavía, armar los grupos y botar son la misma decisión.
    if (!this.down) return { step: 1, text: !chosen ? 'Arma tus grupos o bota una carta' : chosen === 1 ? 'Ponla en un grupo o bótala' : 'Ponlas en un grupo' };
    const throwing = chosen === 1 ? 'Bota la carta elegida' : 'Bota una carta';
    if (!this.game.canLayOff(ME)) return { step: 2, text: throwing };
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
    this.view.render(this.model, this.motion);
    this.motion = newMotion();
  }

  /** Lo que se dibuja (table-view.js). */
  get model() {
    const layOffIds = this.selected.size && this.myTurn && this.s.phase === 'play' && this.game.canLayOff(ME)
      ? this.s.melds.filter((m) => this.layOffOrder([...this.selected], m.id)).map((m) => m.id) : [];
    const canAdd = this.myTurn && this.s.phase === 'play' && this.game.canLayOff(ME);
    const useful = new Set(layOffCards(this.s.hands[ME], this.s.melds, this.s.rules).map((c) => c.id)); // vacío mientras nadie se baje
    return {
      useful,
      canAdd,
      state: this.s,
      label: this.game.duel ? this.label : null, place: this.city,
      round: this.game.round,
      ranking: this.standings,
      me: ME,
      myTurn: this.myTurn,
      thinking: this.thinking,
      aside: this.aside,
      down: this.down,
      rack: this.cardsOf(this.ui.order),
      slots: this.ui.slots.map((ids, i) => ({ cards: this.cardsOf(ids), status: this.slotStatus(i) })),
      canLayDown: this.slotsReady && this.myTurn && this.s.phase === 'play',
      selected: this.selected,
      fresh: this.fresh,
      layOffIds,
      prompt: this.prompt,
      canDiscard: this.myTurn && this.s.phase === 'play' && this.selected.size === 1,
    };
  }
}
