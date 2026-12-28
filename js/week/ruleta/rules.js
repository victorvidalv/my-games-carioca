// Las reglas de la ruleta: cinco rondas de las ocho de siempre, sin repetir, en el orden en que salgan. No conoce la pantalla.
// Lo que va a salir se sortea al crear la partida y queda guardado con ella: cerrar el juego no sirve para girar de nuevo.
import { Game } from '../../engine/game.js';
import { CLASSIC } from '../../engine/names.js';
import { createRng, newSeed, shuffle } from '../../engine/rng.js';
import { MODE, seat } from '../cast.js';

export const TURNS = 5;
/** Las casillas, en el orden en que van en la rueda: las parecidas, lejos entre sí. */
export const SLICES = ['2t', '2e', '4t', '1t1e', 'sucia', '3t', '1t2e', '2t1e'];

export function newWheel({ me, cast, level, seed = newSeed() }) {
  return Game.create({ players: [{ ...me, cpu: false }, ...cast.map((id) => seat(id, level))], rounds: shuffle(SLICES, createRng(seed)).slice(0, TURNS), scoring: MODE, tally: CLASSIC, seed });
}
/** Quién gira: la persona parte y, después, quien cerró la ronda anterior. Si nadie cerró, la persona. */
export const spinner = ({ scores }) => Math.max(0, scores.at(-1)?.indexOf(0) ?? 0);
/** Las casillas que ya salieron: { [ronda]: quién la cerró, o null }. */
export const spent = ({ rounds, scores }) => Object.fromEntries(scores.map((row, i) => { const p = row.indexOf(0); return [rounds[i], p < 0 ? null : p]; }));
