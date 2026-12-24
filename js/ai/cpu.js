// Decisiones de la CPU. Recibe sólo game.view(p): nunca ve manos ajenas ni el mazo.
import { cardKey, keyToCard } from '../engine/cards.js';
import { analyze, extendMeld } from '../engine/melds.js';
import { isFull } from '../engine/rules.js';
import { solve, readyGroups, affinity } from '../engine/solver.js';
import { cardPoints } from '../engine/scoring.js';
import { LEVELS } from './levels.js';

export class Cpu {
  constructor(level, rng = Math.random) {
    this.cfg = LEVELS[level] ?? LEVELS.normal;
    this.rng = rng;
  }

  /** Próxima acción válida. Se llama repetidamente hasta que descarta. */
  next(view) {
    if (view.phase === 'draw') {
      this.blind = { meld: this.#slip('missMeld'), layOff: this.#slip('missLayOff') };
      return { type: this.#wantsDiscard(view) ? 'drawDiscard' : 'drawStock' };
    }
    if (!view.down && !this.blind?.meld) {
      const plan = this.#planLayDown(view);
      if (plan && !this.#shouldWait(view, plan)) return { type: 'layDown', groups: plan.groups };
    }
    if (view.canLayOff && !this.blind?.layOff) {
      const move = findLayOff(view.hand, view);
      if (move) return move;
    }
    return { type: 'discard', card: (view.down ? this.#discardDown(view) : this.#discardBuilding(view)).id };
  }

  /** Entre las formas posibles de bajarse, la que deja la mano más fácil de soltar. */
  #planLayDown(view) {
    const { hand, needs, rules } = view;
    const first = readyGroups(hand, needs, rules);
    if (!first) return null;
    const rate = (groups) => {
      const used = new Set(groups.flat());
      const left = hand.filter((c) => !used.has(c.id));
      // Lo que calza en la mesa, o en lo que está por bajar, se irá el próximo turno: casi no pesa.
      const own = groups.map((ids, i) => analyze(needs[i], ids.map((id) => hand.find((c) => c.id === id)), rules));
      const table = { ...view, melds: [...view.melds, ...own] };
      const cost = left.reduce((s, c) => s + (findLayOff([c], table) ? 2 : cardPoints(c) + 4), 0);
      return { groups, left, cost };
    };
    let best = rate(first);
    if (!this.cfg.chooses || !best.left.length || isFull(needs[0])) return best;
    for (const card of new Map(hand.map((c) => [cardKey(c), c])).values()) {
      const other = readyGroups(hand.filter((c) => c !== card), needs, rules);
      if (!other) continue;
      const option = rate(other);
      if (option.cost < best.cost) best = option;
    }
    return best;
  }

  /**
   * Guardarse la jugada: mientras nadie se baja, mostrar las cartas sólo ayuda a los demás.
   * Es breve y sólo sin nadie bajado ni cerca de cerrar: esperar más, medido en partidas, cuesta puntos.
   */
  #shouldWait(view, plan) {
    const { patience } = this.cfg;
    if (!patience || isFull(view.needs[0])) return false;
    const spare = plan.left.length - 1; // una se bota
    if (spare < patience.min || spare > patience.max) return false;
    const rivals = view.players.filter((_, i) => i !== view.me);
    if (rivals.some((p) => p.down || p.count <= 4)) return false;
    const deal = view.history[0]?.card.id;
    if (this.waitDeal !== deal) { this.waitDeal = deal; this.waited = 0; }
    if (this.waited >= patience.turns || this.rng() < .35) return false;
    this.waited++;
    return true;
  }

  #slip(what) { return this.rng() < this.cfg[what]; }

  #wantsDiscard(view) {
    const top = view.discardTop;
    if (!top || this.#slip('missTake')) return false;
    // Ya bajado: tomar algo que se puede agregar a la mesa equivale a botar una carta extra.
    if (view.down) return view.canLayOff && !!findLayOff([top], view);
    if (top.joker && usesJokers(view)) return true;
    const now = solve(view.hand, view.needs, view.rules).cost;
    return solve([...view.hand, top], view.needs, view.rules, now).plan !== null;
  }

  /** Aún no se baja: botar lo que menos aleja de cumplir la ronda. */
  #discardBuilding(view) {
    const { hand, needs, rules } = view;
    const naturals = hand.filter((c) => !c.joker);
    // En la escala real el comodín no sirve y pesa 30 puntos: es lo primero que se va.
    if (naturals.length < hand.length && !usesJokers(view)) return hand.find((c) => c.joker);
    if (!naturals.length) return hand[0];
    if (this.#slip('mistake')) {
      // Instinto: suelta una de las cartas que ve más sueltas, sin calcular.
      const loose = naturals.slice().sort((a, b) => affinity(a, hand, needs) - affinity(b, hand, needs));
      return loose[Math.floor(this.rng() * Math.min(5, loose.length))];
    }

    const unique = [...new Map(naturals.map((c) => [cardKey(c), c])).values()];
    let options = unique.map((card) => {
      const rest = hand.filter((c) => c !== card);
      return { card, rest, cost: solve(rest, needs, rules).cost, link: affinity(card, hand, needs) };
    });
    const min = Math.min(...options.map((o) => o.cost));
    options = options.filter((o) => o.cost === min).sort((a, b) => a.link - b.link);

    const rushed = view.players.some((p, i) => i !== view.me && (p.down || p.count <= 3));
    const unseen = this.cfg.outs ? this.#unseen(view) : null;
    if (unseen) options = options.slice(0, 7);
    for (const o of options) {
      o.score = o.link * 2 - cardPoints(o.card) * (rushed && min > 1 ? 1.2 : 0.3);
      if (unseen) o.score -= countOuts(o.rest, needs, rules, min, unseen) * 8;
      if (this.cfg.table && findLayOff([o.card], view)) o.score += this.cfg.table;
      if (this.cfg.danger) o.score += this.#danger(o.card, view) * this.cfg.danger;
    }
    return options.reduce((a, b) => (b.score < a.score ? b : a)).card;
  }

  /** Ya se bajó: guardar lo que podrá agregar luego y soltar los puntos altos. */
  #discardDown(view) {
    const score = (c) =>
      cardPoints(c) - (findLayOff([c], view) ? 25 : 0) - this.#danger(c, view) * this.cfg.danger * 0.3;
    return view.hand.reduce((a, b) => (score(b) > score(a) ? b : a));
  }

  /** Copias que podrían estar en el mazo, según lo que este nivel recuerda. */
  #unseen(view) {
    const left = new Int8Array(53).fill(2);
    left[52] = 4;
    for (const c of view.hand) left[cardKey(c)]--;
    for (const m of view.melds) for (const c of m.cards) left[cardKey(c)]--;
    if (view.discardTop) left[cardKey(view.discardTop)]--;
    for (const c of this.#remembered(view)) left[cardKey(c)]--;
    return left.map((n) => Math.max(0, n));
  }

  /** Cartas del pozo (bajo la de arriba) o tomadas por rivales que aún recuerda. */
  #remembered(view) {
    if (!this.cfg.memory) return [];
    const pile = [], held = new Map();
    for (const h of view.history) {
      if (h.type === 'reshuffle') pile.splice(0, pile.length - 1);
      else if (h.type === 'take') { pile.pop(); if (h.player !== view.me) held.set(h.card.id, h.card); }
      else { pile.push(h.card); held.delete(h.card.id); }
    }
    for (const m of view.melds) for (const c of m.cards) held.delete(c.id);
    const limit = this.cfg.memory;
    const buried = pile.slice(0, -1);
    return [...(limit === Infinity ? buried : buried.slice(-limit)), ...held.values()];
  }

  /** Qué tan útil parece una carta para el jugador siguiente. */
  #danger(card, view) {
    const next = (view.me + 1) % view.players.length;
    if (view.players[next].down) return findLayOff([card], view) ? 40 : 0;
    const full = isFull(view.needs[0]);
    let risk = 0;
    for (const h of view.history) {
      if (h.player !== next || h.card.joker) continue;
      const near = Math.abs(h.card.rank - card.rank);
      const related = full
        ? view.needs[0] === 'real' && h.card.suit === card.suit
        : (view.needs.includes('trio') && near === 0) ||
          (view.needs.includes('escala') && h.card.suit === card.suit && near > 0 && near <= 3);
      if (related) risk += h.type === 'take' ? 14 : -4;
    }
    return Math.max(-8, Math.min(40, risk));
  }
}

const usesJokers = ({ needs, rules }) => !isFull(needs[0]) || rules.fullJokers[needs[0]] > 0;

export function findLayOff(cards, view) {
  for (const card of cards)
    for (const meld of view.melds)
      if (extendMeld(meld, card, view.rules)) return { type: 'layOff', card: card.id, meld: meld.id };
  return null;
}

function countOuts(rest, needs, rules, cost, unseen) {
  let outs = 0;
  for (let key = 0; key < 53; key++)
    if (unseen[key] && solve([...rest, keyToCard(key)], needs, rules, cost).plan) outs += unseen[key];
  return outs;
}
