// Las reglas de la remontada: alguien se tuvo que ir y dejó su puesto, último y con tres rondas por jugar. No conoce la pantalla.
// Los puntajes con que se parte salen de partidas de verdad entre las CPU (tools/remontadas.js).
import { Game } from '../../engine/game.js';
import { CLASSIC } from '../../engine/names.js';
import { newSeed } from '../../engine/rng.js';
import { GAME_ROUNDS } from '../../engine/rules.js';
import { totals } from '../../engine/scoring.js';
import { MODE, seat } from '../cast.js';
import { TABLES } from './tables.js';

/** Cuántas rondas quedan. */
export const LEFT = 3;
/** Los puntajes de ese día: cada semana, otros. */
export const tableOn = (day) => TABLES[Math.floor(day / 7) % TABLES.length];
/** A cuántos puntos se parte de quien va primero. */
export const behind = (table) => { const [mine, ...others] = totals(table, 3); return mine - Math.min(...others); };
export function newComeback({ me, cast, level, table, seed = newSeed() }) {
  return Game.create({ players: [{ ...me, cpu: false }, ...cast.map((id) => seat(id, level))], rounds: [...GAME_ROUNDS], scoring: MODE, tally: CLASSIC, scores: table, seed });
}
