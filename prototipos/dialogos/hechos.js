// La memoria de la partida: mira cada jugada y anota lo que cualquiera en la mesa recordaría.
// No sabe de frases ni de pantalla. Sólo usa lo que todos ven: nunca las cartas de una mano, sólo cuántas quedan.
import { ranking, byDuel } from '../../js/engine/scoring.js';

const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
const TELLS = new Set(['start', 'turn', 'slow', 'drew', 'laidDown', 'laidOff', 'discarded', 'roundEnd']);

export class Chronicle {
  closers = []; // quién cerró cada ronda
  notes = []; // [puesto] → lo que prometió esta ronda
  last = null; // cómo terminó la ronda anterior

  #newRound(n) {
    this.gifts = Array.from({ length: n }, () => Array(n).fill(0)); // [quien botó][quien tomó]
    this.took = null; this.adds = 0; this.late = 0;
    this.waits = Array(n).fill(0); // turnos seguidos que cada uno termina con una carta
    this.notes = Array.from({ length: n }, () => ({}));
  }

  /** Anota la jugada y devuelve los hechos, con los jugadores por su puesto. null si no hay nada que mirar. */
  on(e, s) {
    const n = s.players.length, down = (i) => s.downTurn[i] !== null;
    if (e.type === 'deal') { this.#newRound(n); return null; }
    if (!TELLS.has(e.type) || (e.over && e.type !== 'roundEnd')) return null;
    const f = { on: e.type, crowd: n > 2, down: s.downTurn.map((t) => t !== null), round: s.roundIndex + 1, lastRound: s.roundIndex === s.rounds.length - 1, seats: { actor: e.player } };
    const table = ranking(s.scores, n, s.scoring);
    if (s.scores.length && table[1].place > 1) f.seats.leader = table[0].player;
    if (!byDuel(s.scoring) && f.lastRound && s.scores.length && table[0].cup !== null) f.tight = table[1].cup >= table[0].cup - 1;

    if (e.type === 'turn') {
      this.took = null; this.adds = 0;
      if (e.player === 0) this.late = !down(0) && s.downTurn.slice(1).every((t) => t !== null) ? this.late + 1 : 0;
      f.late = e.player === 0 ? this.late : 0;
    }
    if (e.type === 'start' && this.last) {
      Object.assign(f.seats, { won: this.last.winner ?? undefined, stuck: this.last.stuck });
      f.pts = this.last.pts; f.streak = this.last.streak;
    }
    if (e.type === 'drew') {
      f.from = e.from; f.joker = !!e.card.joker && s.rounds[s.roundIndex] !== 'real';
      if (e.from === 'discard' && e.giver >= 0) {
        this.took = { card: e.card.id, giver: e.giver };
        f.seats.giver = e.giver; f.times = ++this.gifts[e.giver][e.player];
      }
    }
    if (e.type === 'laidDown') {
      const others = s.downTurn.filter((t, i) => t !== null && i !== e.player).length;
      f.first = !others; f.last = others === n - 1; f.lap = Math.floor(s.turnCount / n) + 1; f.left = s.hands[e.player].length;
      // La carta que acaba de tomar del pozo está entre las que bajó: quien la botó le dio el juego.
      if (this.took && e.cards.includes(this.took.card)) f.seats.fed = this.took.giver;
    }
    if (e.type === 'laidOff') { f.adds = ++this.adds; f.seats.owner = e.owner; f.left = s.hands[e.player].length; }
    if (e.type === 'discarded') {
      f.left = s.hands[e.player].length; f.joker = !!e.card.joker && s.rounds[s.roundIndex] !== 'real'; f.reshuffled = !!e.reshuffled;
      f.waits = this.waits[e.player] = f.left === 1 ? this.waits[e.player] + 1 : 0;
    }
    if (e.type === 'roundEnd') {
      const points = s.result.points, winner = e.winner ?? null, most = Math.max(...points);
      this.closers.push(winner);
      f.streak = 0;
      for (let i = this.closers.length; winner !== null && this.closers[--i] === winner;) f.streak++;
      f.nobody = winner === null;
      f.first = winner !== null && this.closers.filter((x) => x === winner).length === 1;
      f.seats.won = winner ?? undefined; f.seats.stuck = points.filter((x) => x === most).length === 1 ? points.indexOf(most) : undefined;
      f.pts = most;
      f.near = s.hands.flatMap((h, i) => (h.length === 1 ? [i] : [])); // les faltaba una
      this.last = { winner, stuck: f.seats.stuck, pts: most, streak: f.streak };
    }
    return f;
  }

  note(seat, what) { this.notes[seat][what] = true; }

  /** Los mismos hechos vistos por quien habla: cada puesto pasa a ser 'me', 'you' (la persona) u 'other'. */
  seenBy(seat, f, asked = null) {
    const role = (i) => (i === undefined || i < 0 ? undefined : i === seat ? 'me' : i === 0 ? 'you' : 'other');
    const roles = Object.fromEntries(Object.entries(f.seats).map(([k, i]) => [k, role(i)]));
    return { ...f, ...roles, near: undefined, meNear: !!f.near?.includes(seat), youNear: !!f.near?.includes(0), meWon: roles.won === 'me', boasted: !!this.notes[seat]?.boast, meDown: f.down[seat], asked };
  }

  words(f) { const n = f.times ?? f.waits ?? f.streak; return { veces: n > 1 ? WORDS[n] : null, pts: f.pts }; }
}
