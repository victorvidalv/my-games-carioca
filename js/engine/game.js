// Máquina de estados de la partida. No conoce el DOM ni a la CPU.
// Uso: const r = game.dispatch(jugador, acción) → { ok, error?, events }
import { createDeck, cardName } from './cards.js';
import { createRng, shuffle } from './rng.js';
import { DEFAULT_RULES, GROUP_NAMES, getRound, goalOf } from './rules.js';
import { analyzeOpening, extendMeld } from './melds.js';
import { byDuel, byWins, duelOver, duelWinner, handPoints, scoringOf, tableOf, tallyOf, totals } from './scoring.js';

const VERSION = 1;

export class Game {
  constructor(state) { this.state = state; }

  /** tally: el formato (scoring.js); si no se dice, es el del modo. starter: quién comienza la primera ronda; después rota en orden de reloj. Contra la CPU parte la persona. scores: las rondas que ya se jugaron, si se toma una partida a medio camino. */
  static create({ players, rounds, scoring, tally, rules = {}, starter = 0, seed = Date.now(), scores = [] }) {
    if (players.length < 2 || players.length > 4) throw new Error('Se juega de 2 a 4 jugadores');
    if (byDuel(scoring) && players.length !== 2) throw new Error('Un duelo es de a dos');
    if (!rounds.length || !rounds.every(getRound) || scores.length >= rounds.length) throw new Error('Rondas inválidas');
    const rng = createRng(seed);
    const game = new Game({
      version: VERSION,
      players, rounds,
      scoring: scoringOf(scoring),
      tally: tallyOf({ tally, scoring }),
      ...(byWins({ scoring, tally }) && { goal: goalOf(rounds) }),
      ...(byDuel(scoring) && { jokers: [0, 0] }), // comodines que cada uno ha puesto en la mesa
      rules: { ...DEFAULT_RULES, ...rules },
      rng: rng.getState(),
      roundIndex: scores.length,
      starter,
      scores: scores.map((row) => [...row]),
    });
    game.#deal();
    return game;
  }

  static restore(state) {
    if (state?.version !== VERSION) throw new Error('Partida guardada incompatible');
    return new Game(state);
  }

  get round() { return getRound(this.state.rounds[this.state.roundIndex]); }
  get totals() { return totals(this.state.scores, this.state.players.length); }
  /** Posiciones según la puntuación de esta partida; las guardadas antes de la 1.22 son clásicas. */
  get ranking() { return tableOf(this.state).map((x) => (this.byWins ? { ...x, goal: this.goal } : x)); }
  /** ¿Es un duelo del torneo? */
  get duel() { return byDuel(this.state.scoring); }
  /** ¿Se cuentan las rondas ganadas? */
  get byWins() { return byWins(this.state); }
  /** Rondas que hay que ganar para llevarse el duelo. No basta con mirar rounds, que crece si una se repite. Hasta la 1.47 no se guardaba y eran siempre 2. */
  get goal() { return this.state.goal ?? 2; }
  /** Lugar de cada jugador, en el orden de la mesa. */
  get places() { return this.ranking.sort((a, b) => a.player - b.player).map((x) => x.place); }
  get winners() { return this.ranking.filter((x) => x.place === 1).map((x) => x.player); }

  canLayOff(p) {
    const s = this.state;
    return s.downTurn[p] !== null && s.turnCount > s.downTurn[p];
  }

  /** Lo que un jugador puede ver legítimamente. La CPU recibe sólo esto. */
  view(p) {
    const s = this.state;
    return {
      me: p,
      hand: s.hands[p].slice(),
      players: s.players.map((pl, i) => ({ count: s.hands[i].length, down: s.downTurn[i] !== null })),
      turn: s.turn,
      phase: s.phase,
      duel: this.duel,
      needs: this.round.needs,
      rules: s.rules,
      melds: s.melds.slice(),
      discardTop: s.discard.at(-1) ?? null,
      stockCount: s.stock.length,
      history: s.history.slice(),
      down: s.downTurn[p] !== null,
      canLayOff: this.canLayOff(p),
    };
  }

  dispatch(player, action) {
    const s = this.state;
    if (action.type === 'nextRound') return this.#nextRound();
    if (s.phase !== 'draw' && s.phase !== 'play') return err('La ronda terminó');
    if (player !== s.turn) return err('No es tu turno');
    const drawing = action.type === 'drawStock' || action.type === 'drawDiscard';
    if (drawing && s.phase !== 'draw') return err('Ya sacaste una carta');
    if (!drawing && s.phase !== 'play') return err('Primero saca una carta');
    switch (action.type) {
      case 'drawStock': return this.#draw('stock');
      case 'drawDiscard': return this.#draw('discard');
      case 'layDown': return this.#layDown(action.groups);
      case 'layOff': return this.#layOff(action.card, action.meld, action.side);
      case 'discard': return this.#discard(action.card);
      default: return err(`Acción desconocida: ${action.type}`);
    }
  }

  #rng(fn) {
    const rng = createRng(this.state.rng);
    const out = fn(rng);
    this.state.rng = rng.getState();
    return out;
  }

  #deal() {
    const s = this.state;
    const n = s.players.length;
    const deck = this.#rng((r) => shuffle(createDeck(), r));
    s.hands = Array.from({ length: n }, () => deck.splice(-s.rules.handSize));
    s.discard = [deck.pop()];
    s.stock = deck;
    s.melds = [];
    s.nextMeldId = 1;
    s.downTurn = Array(n).fill(null);
    s.turn = (s.starter + s.roundIndex) % n;
    s.turnCount = 0;
    s.reshuffles = 0;
    s.phase = 'draw';
    s.history = [{ type: 'discard', player: -1, card: s.discard[0] }];
    s.result = null;
  }

  #nextRound() {
    const s = this.state;
    if (s.phase !== 'roundEnd') return err('La ronda no ha terminado');
    s.roundIndex++;
    this.#deal();
    return ok([{ type: 'dealt' }]);
  }

  #draw(from) {
    const s = this.state;
    const card = s[from].pop();
    if (!card) return err('No quedan cartas ahí');
    s.hands[s.turn].push(card);
    s.phase = 'play';
    if (from === 'discard') s.history.push({ type: 'take', player: s.turn, card });
    return ok([{ type: 'drew', player: s.turn, from, card }]);
  }

  #layDown(groups) {
    const s = this.state, p = s.turn, needs = this.round.needs;
    if (s.downTurn[p] !== null) return err('Ya te bajaste');
    if (!Array.isArray(groups) || groups.length !== needs.length) return err('Faltan combinaciones');
    const ids = groups.flat();
    if (new Set(ids).size !== ids.length) return err('Hay cartas repetidas');
    const byId = new Map(s.hands[p].map((c) => [c.id, c]));
    if (!ids.every((id) => byId.has(id))) return err('Esa carta no está en tu mano');

    const melds = [];
    for (let i = 0; i < needs.length; i++) {
      const res = analyzeOpening(needs[i], groups[i].map((id) => byId.get(id)), s.rules);
      if (!res.ok) return err(`${GROUP_NAMES[needs[i]]}: ${res.reason}`);
      const { ok: _, ...meld } = res;
      melds.push({ ...meld, owner: p });
    }
    for (const m of melds) s.melds.push({ ...m, id: s.nextMeldId++ });
    this.#countJokers(p, ids.map((id) => byId.get(id)));
    const used = new Set(ids);
    s.hands[p] = s.hands[p].filter((c) => !used.has(c.id));
    s.downTurn[p] = s.turnCount;
    return this.#checkOut([{ type: 'laidDown', player: p, cards: ids }]);
  }

  #layOff(cardId, meldId, side) {
    const s = this.state, p = s.turn;
    if (s.downTurn[p] === null) return err('Primero tienes que bajarte');
    if (!this.canLayOff(p)) return err('Puedes agregar cartas a la mesa desde tu próximo turno');
    const card = s.hands[p].find((c) => c.id === cardId);
    if (!card) return err('Esa carta no está en tu mano');
    const i = s.melds.findIndex((m) => m.id === meldId);
    if (i < 0) return err('Esa combinación no existe');
    const bigger = extendMeld(s.melds[i], card, s.rules, side);
    if (!bigger) return err(`${cardName(card)} no calza ahí`);
    s.melds[i] = bigger;
    this.#countJokers(p, [card]);
    s.hands[p] = s.hands[p].filter((c) => c !== card);
    return this.#checkOut([{ type: 'laidOff', player: p, card, meld: meldId }]);
  }

  #countJokers(p, cards) { if (this.state.jokers) this.state.jokers[p] += cards.filter((c) => c.joker).length; }

  #discard(cardId) {
    const s = this.state, p = s.turn;
    const card = s.hands[p].find((c) => c.id === cardId);
    if (!card) return err('Esa carta no está en tu mano');
    s.hands[p] = s.hands[p].filter((c) => c !== card);
    s.discard.push(card);
    s.history.push({ type: 'discard', player: p, card });
    const events = [{ type: 'discarded', player: p, card }];
    if (!s.hands[p].length) return this.#checkOut(events);

    if (!s.stock.length) {
      // Sin barajadas restantes, o sin nada que barajar: nadie más puede sacar.
      if (s.reshuffles >= s.rules.maxReshuffles || s.discard.length < 2) return this.#endRound(null, events);
      const top = s.discard.pop();
      s.stock = this.#rng((r) => shuffle(s.discard, r));
      s.discard = [top];
      s.reshuffles++;
      s.history.push({ type: 'reshuffle' });
      events.push({ type: 'reshuffled' });
    }
    s.turn = (p + 1) % s.players.length;
    s.turnCount++;
    s.phase = 'draw';
    return ok(events);
  }

  #checkOut(events) {
    return this.state.hands[this.state.turn].length ? ok(events) : this.#endRound(this.state.turn, events);
  }

  #endRound(winner, events) {
    const s = this.state;
    const points = s.hands.map(handPoints);
    s.scores.push(points);
    const { byWins } = this, last = s.roundIndex === s.rounds.length - 1;
    // Por rondas siempre hay quien se lleve ésta, aunque nadie cierre; si empatan en puntos, se repite la misma.
    s.result = { winner: byWins ? duelWinner(points) : winner, points, ...(byWins && { closed: winner !== null }) };
    const again = byWins ? s.result.winner === null : last && this.duel && this.winners.length > 1; // de un duelo sale uno solo: si terminan iguales en todo, se juega otra
    if (again) s.rounds = s.rounds.toSpliced(s.roundIndex, 0, s.rounds[s.roundIndex]);
    s.phase = (byWins ? duelOver(s.scores, this.goal) : last && !again) ? 'gameEnd' : 'roundEnd';
    return ok([...events, { type: s.phase, winner: s.result.winner, points }]);
  }
}

const ok = (events) => ({ ok: true, events });
const err = (error) => ({ ok: false, error, events: [] });
