// Quiénes se sientan en un minievento: gente de Individual que la persona ya conoce.
import { INDIVIDUAL } from '../engine/names.js';
import { isOpen, ROAD } from '../rewards/unlocks.js';
import { getCharacter } from '../people/characters.js';

export const MODE = INDIVIDUAL;
/** n personajes al azar entre los que ya se abrieron. last: los de la vez pasada, que sólo vuelven si no alcanzan los demás. */
export function pickCast(n, { stars, kept }, last = [], rng = Math.random) {
  const open = ROAD[MODE].filter((id) => isOpen(id, MODE, stars[MODE], kept)).map((id) => [last.includes(id) ? 1 : 0, rng(), id]);
  return open.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, n).map((x) => x[2]);
}
export const seat = (id, level) => ({ name: getCharacter(id, MODE).name, cpu: true, level, character: id });
