// La memoria de la partida: mira cada jugada y dice qué recordaría cualquiera en la mesa.
// No sabe de frases ni de pantalla. Sólo usa lo que todos ven: nunca las cartas de una mano, sólo cuántas quedan.
// Casi todo sale del estado del juego, así que sigue ahí al retomar una partida guardada.
import { byDuel, tableOf } from '../engine/scoring.js';

const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
const TELLS = new Set(['start', 'turn', 'slow', 'drew', 'laidDown', 'laidOff', 'discarded', 'roundEnd', 'left', 'returned']);
const NEAR = 20; // en un tour clásico, los puntos que da vuelta una carta
const only = (list, test) => (list.filter(test).length === 1 ? list.findIndex(test) : undefined);

/** Cómo terminó una ronda, según lo que sumó cada uno: sólo quien cierra queda en 0. */
function ending(scores, at) {
  const row = scores[at], most = Math.max(...row), closer = (r) => r.indexOf(0);
  let streak = 0;
  while (closer(row) >= 0 && scores[at - streak] && closer(scores[at - streak]) === closer(row)) streak++;
  return { won: closer(row) >= 0 ? closer(row) : undefined, stuck: only(row, (v) => v === most), pts: most, streak, first: scores.slice(0, at).every((r) => closer(r) !== closer(row)) };
}

export class Chronicle {
  /** people: los puestos en que hay personas. Casi siempre una, en el 0. */
  constructor(people = [0]) { this.people = people; }

  notes = []; // [puesto] → lo que dijo que haría en esta ronda
  waits = []; // [puesto] → turnos seguidos que termina con una sola carta
  adds = []; // [puesto] → cartas agregadas a sus juegos en este turno
  late = []; // [puesto de una persona] → turnos que lleva siendo la única sin bajarse
  took = null; // la carta del pozo que tomó quien está jugando

  #newRound() { this.notes = []; this.waits = []; this.adds = []; this.late = []; this.took = null; }

  /** Cuántas cartas que botó uno se las llevó el otro en esta ronda. */
  #gifts(s, from, to) {
    const moves = s.history.filter((x) => x.type !== 'reshuffle');
    return moves.filter((x, i) => x.type === 'take' && x.player === to && moves[i - 1]?.player === from).length;
  }

  /** Mira la jugada y devuelve los hechos, con los jugadores por su puesto. null si no hay nada que comentar. */
  on(e, s) {
    if (e.type === 'deal') this.#newRound();
    if (!TELLS.has(e.type) || (e.over && e.type !== 'roundEnd')) return null;
    const n = s.players.length, round = s.rounds[s.roundIndex], down = s.downTurn.map((x) => x !== null), left = s.hands[e.player]?.length;
    const f = { on: e.type, crowd: n > 2, duel: byDuel(s.scoring), final: !!e.final, down, round: s.roundIndex + 1, lastRound: s.roundIndex === s.rounds.length - 1, seats: { actor: e.player } };
    // En la escala real el joker no sirve: ahí botarlo o dejarlo pasar es lo lógico.
    const joker = !!e.card?.joker && (round !== 'real' || s.rules.fullJokers?.real > 0);

    if (e.type === 'start') {
      f.play = round;
      f.rematch = !!e.rematch;
      if (s.scores.length) {
        const table = tableOf(s), { won, stuck, pts, streak } = ending(s.scores, s.scores.length - 1);
        Object.assign(f.seats, { won, stuck, leader: table[1].place > 1 ? table[0].player : undefined });
        Object.assign(f, { pts, streak });
        const of = (i) => table.find((x) => x.player === i);
        f.tied = this.people.length > 1 && this.people.every((i) => of(i).total === of(this.people[0]).total && of(i).cup === of(this.people[0]).cup);
        if (f.lastRound && table[0].cup !== null) f.tight = table[1].cup >= table[0].cup - 1;
        else if (f.lastRound && table[0].won !== undefined) f.tight = table[1].total - table[0].total <= NEAR;
      }
    }
    if (e.type === 'turn') {
      this.took = null; this.adds = [];
      if (this.people.includes(e.player)) f.late = this.late[e.player] = down.every((x, i) => x === (i !== e.player)) ? (this.late[e.player] ?? 0) + 1 : 0;
    }
    if (e.type === 'drew') {
      Object.assign(f, { from: e.from, joker });
      if (e.from === 'discard' && e.giver >= 0) {
        this.took = { card: e.card.id, giver: e.giver };
        f.seats.giver = e.giver; f.times = this.#gifts(s, e.giver, e.player);
      }
    }
    if (e.type === 'laidDown') {
      const others = down.filter((x, i) => x && i !== e.player).length;
      Object.assign(f, { first: !others, last: others === n - 1, lap: Math.floor(s.turnCount / n) + 1, left });
      // La carta que acaba de tomar del pozo está entre las que bajó: quien la botó le dio el juego.
      if (this.took && e.cards.includes(this.took.card)) f.seats.fed = this.took.giver;
    }
    if (e.type === 'laidOff') {
      this.adds[e.owner] = (this.adds[e.owner] ?? 0) + (e.count ?? 1);
      f.seats.owner = e.owner;
      Object.assign(f, { times: this.adds[e.owner], adds: this.adds.reduce((a, b) => a + (b ?? 0), 0), left });
    }
    if (e.type === 'discarded') {
      f.waits = this.waits[e.player] = left === 1 ? (this.waits[e.player] ?? 0) + 1 : 0;
      Object.assign(f, { left, joker, reshuffled: !!e.reshuffled });
    }
    if (e.type === 'roundEnd') {
      const { won, stuck, ...rest } = ending(s.scores, s.scores.length - 1);
      Object.assign(f.seats, { won, stuck });
      Object.assign(f, rest, { nobody: won === undefined, over: s.phase === 'gameEnd', near: s.hands.map((h) => h.length === 1) });
      if (f.duel && f.over) f.seats.champion = tableOf(s)[0].player; // no siempre es quien cerró
    }
    return f;
  }

  note(seat, what) { (this.notes[seat] ??= {})[what] = true; }

  /** Los mismos hechos vistos por quien habla: cada puesto pasa a ser 'me', 'you' (la persona a quien se le habla) u 'other'. Al contestar llega además a quién (asker): aquí da igual, de a dos no (js/pairs). */
  seenBy(seat, f, you = this.people[0]) {
    const role = (i) => (!(i >= 0) ? undefined : i === seat ? 'me' : i === you ? 'you' : 'other');
    const roles = Object.fromEntries(Object.entries(f.seats).map(([k, i]) => [k, role(i)]));
    return { ...f, ...roles, meWon: roles.won === 'me', meNear: !!f.near?.[seat], youNear: !!f.near?.[you], you, meDown: !!f.down[seat], boasted: !!this.notes[seat]?.boast };
  }

  /** Lo que se puede nombrar en una frase: {veces} y {pts}. */
  words(f) { const n = f.times ?? f.waits ?? f.streak; return { veces: n > 1 ? WORDS[n] : null, pts: f.pts }; }
}
