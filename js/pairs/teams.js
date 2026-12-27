// Jugar de a dos contra dos. Lo usan el modo Parejas, el juego en línea y su servidor, así que aquí no hay pantalla ni red.
// Para el motor y para las CPU es una partida de cuatro como cualquiera: cada uno juega su mano y sus puntos quedan a su nombre.
// Los equipos son cómo se sientan (uno de cada uno, para que los turnos se intercalen), cómo se cuenta al final (los puntos de los dos, juntos)
// y que en su turno cada uno puede ver las cartas de su compañero: las personas con ui/peek.js, y las CPU con ai/.
import { CLASSIC, MODERN } from '../engine/names.js';
import { byCups, rank, tallyOf, totals } from '../engine/scoring.js';

const TABLE = 4; // la única mesa en que se puede
export const inTeams = ({ table, teams }) => table === TABLE && !!teams;

/** ¿Son del mismo equipo? Se sientan frente a frente, así que vale igual para los puestos de la partida y para los que ve cada persona. Con nadie (null, -1) nunca. */
export const mates = (a, b) => Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= 0 && a % 2 === b % 2;
export const mateOf = (seat) => (seat + 2) % TABLE;

/**
 * La mesa en orden de turno: los números bajo people son personas y los demás, las CPU de cpusFor.
 * host y mate (una persona, o null si juega con una CPU) quedan frente a frente, y los otros dos entre medio.
 */
export function lineUp(people, host = 0, mate = null) {
  const partner = mate ?? people, [left, right] = [0, 1, 2, 3].filter((i) => i !== host && i !== partner);
  return [host, left, partner, right];
}

/** La tabla de los equipos, del primero al último: [{ players, total, cup, place }]. cup es null en Clásica. */
export function sidesOf({ scores, scoring, tally }, upTo = scores.length) {
  const rounds = scores.slice(0, upTo), each = totals(rounds, TABLE);
  return rank([[0, 2], [1, 3]].map((players) => {
    const total = players.reduce((sum, p) => sum + each[p], 0), won = rounds.filter((r) => players.some((p) => r[p] === 0)).length;
    return { players, total, cup: byCups({ scoring, tally }) ? won - Math.floor(total / 100) : null };
  }));
}

/** El lugar de cada puesto: el de su equipo. */
export const placesOf = (state) => { const sides = sidesOf(state); return state.players.map((_, p) => sides.find((x) => x.players.includes(p)).place); };

const RULE = { [CLASSIC]: 'Los puntos de los dos se suman. Gana el equipo que termina con menos.', [MODERN]: '+1 por cada ronda que gana el equipo y −1 por cada 100 puntos entre los dos. Si empatan, gana el que tenga menos puntos.' };
export const ruleOf = (s) => RULE[tallyOf(s)];
/** Lo que se dice de cada formato al elegirlo. */
export const TEAM_ABOUT = { [CLASSIC]: 'Gana el equipo con menos puntos', [MODERN]: '+1 por ronda, −1 por cada 100 puntos del equipo' };
