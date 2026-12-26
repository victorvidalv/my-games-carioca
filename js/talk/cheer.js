// Lo que Tessa grita desde su silla durante una partida del Tour, mientras juega un rival: sólo reacciona a algo que acaba de pasar y que está a la vista de todos.
// Pocas veces: una por ronda y cinco por partida, y casi siempre menos. Nunca da pistas ni habla de cartas ajenas.
// Las frases, una lista por ocasión, están en audio/tessa.js. No conoce la pantalla ni la voz: dice qué ocasión es, y app/table.js la muestra.
import { ranking } from '../engine/scoring.js';

const ME = 0; // la persona, en la mesa
export const MAX = 5; // por partida
/** De la que más importa a la que menos. when(hechos) · odds: qué tan seguido lo comenta · mood: su cara (ui/tessa.js). */
export const CHEERS = [
  { id: 'abre', mood: 'megafono', odds: .3, when: (f) => f.justDown && f.first },
  { id: 'baja', mood: 'aplauso', odds: .2, when: (f) => f.justDown },
  { id: 'casi', mood: 'nervios', odds: .2, when: (f) => f.down && f.cards <= 2 },
  { id: 'ultima', mood: 'decidida', odds: .6, when: (f) => f.opens && f.round === f.rounds },
  { id: 'mitad', mood: 'megafono', odds: .2, when: (f) => f.opens && f.round === f.rounds / 2 + 1 },
  { id: 'primero', mood: 'punta', odds: .12, when: (f) => f.opens && f.round > 2 && f.place === 1 && !f.tied },
  { id: 'remontar', mood: 'animo', odds: .12, when: (f) => f.opens && f.round > 4 && f.place === f.seats },
  { id: 'racha', mood: 'pulgar', odds: .08, when: (f) => f.opens && f.won === true },
  { id: 'revancha', mood: 'animo', odds: .1, when: (f) => f.opens && f.won === false },
  { id: 'calma', mood: 'animo', odds: .12, when: (f) => !f.down && f.theirs === f.seats - 1 },
  { id: 'larga', mood: 'nervios', odds: .1, when: (f) => !f.down && !f.theirs && f.lap >= 9 },
];

/** Lo que está a la vista cuando le toca a un rival. */
export function cheerFacts({ hands, downTurn, turnCount, scores, scoring, rounds, roundIndex, players }) {
  const seats = players.length, table = scores.length ? ranking(scores, seats, scoring) : null, me = table?.find((x) => x.player === ME);
  const last = scores.at(-1);
  return {
    seats, down: downTurn[ME] !== null, first: downTurn.every((t, i) => i === ME || t === null || t > downTurn[ME]),
    justDown: downTurn[ME] !== null && turnCount - downTurn[ME] < seats, theirs: downTurn.filter((t, i) => i !== ME && t !== null).length,
    cards: hands[ME].length, lap: Math.floor(turnCount / seats) + 1, opens: turnCount < seats, round: roundIndex + 1, rounds: rounds.length,
    won: last ? last[ME] === 0 : null, place: me?.place ?? null, tied: !!me && table.filter((x) => x.place === me.place).length > 1,
  };
}

/**
 * Qué dice ahora, si dice algo. memo: { said: rondas en que ya habló, tried: 'ronda-ocasión' ya pensadas }, que se guarda con la partida: así
 * una misma ocasión se sortea una sola vez, aunque se recargue. sayable(id): si le queda alguna frase que no esté muy fresca.
 */
export function cheerFor(state, memo, rng = Math.random, sayable = () => true) {
  const f = cheerFacts(state);
  if (memo.said.length >= (f.round < f.rounds ? MAX - 1 : MAX) || memo.said.includes(f.round)) return null; // la quinta se guarda para la última ronda
  for (const c of CHEERS) {
    const key = `${f.round}-${c.id}`;
    if (memo.tried.includes(key) || !c.when(f)) continue;
    memo.tried.push(key);
    if (rng() < c.odds && sayable(c.id)) { memo.said.push(f.round); return c; }
    return null; // a lo más una idea por turno
  }
  return null;
}
