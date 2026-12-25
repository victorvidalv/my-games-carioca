// Cuánto vale una mano que aún no se baja: turnos que le faltan y puntos que arriesga mientras tanto.
import { handPoints } from '../engine/scoring.js';
import { costOf } from '../engine/cost.js';
import { isFull } from '../engine/rules.js';

const LOOKS = 1.5; // cada turno se ve la carta del pozo y, si no sirve, una del mazo
const STUCK = 40; // turnos que se le suponen a una mano sin salida
/** Turnos que suele tomar cada carta que falta cuando faltan k: las primeras llegan rápido, la última cuesta. */
const STEP = [0, 6, 3.2, 2.3, 1.8, 1.5, 1.3, 1.2, 1.1, 1, 1, 1, 1, 1];
const REST = STEP.map((_, k) => STEP.slice(0, k + 1).reduce((a, b) => a + b, 0));

/** Una carta sin ninguna parecida en la mano nunca acerca a bajarse: ni se calcula. */
function related(count, key, trio, run) {
  if (key === 52) return true;
  const suit = key - (key % 13), rank = key % 13;
  if (trio && (count[rank] || count[rank + 13] || count[rank + 26] || count[rank + 39])) return true;
  if (run) for (let d = 1; d <= 3; d++) if (count[suit + ((rank + d) % 13)] || count[suit + ((rank + 13 - d) % 13)]) return true;
  return false;
}

/** Cuántas cartas que todavía pueden salir acercan la mano a bajarse. `count` es la mano resumida con tally(). */
function copiesThatHelp(count, { needs, rules }, cost, deck) {
  const full = isFull(needs[0]), trio = needs.includes('trio'), run = needs.includes('escala');
  let copies = 0;
  for (const key of deck.keys) {
    if (!(full || related(count, key, trio, run))) continue;
    count[key]++;
    if (costOf(count, needs, rules, cost) < cost) copies += deck.left[key];
    count[key]--;
  }
  return copies;
}

const turnsFor = (copies, deck) => (copies ? Math.min(STUCK, Math.max(1, deck.total / (copies * LOOKS))) : STUCK);

/** Turnos esperados para poder bajarse con esta mano. */
export function turnsToGo(count, view, deck, cost) {
  if (cost <= 0) return 0;
  return turnsFor(copiesThatHelp(count, view, cost, deck), deck) + REST[cost - 1];
}

/** Puntos que se espera perder con esta mano: lo que cuesta demorarse más lo que pesa si otro cierra antes. */
export function expectedLoss(hand, turns, danger, { pace, caution }) {
  const caught = 1 - (1 - danger) ** Math.max(1, turns);
  return turns * pace + caught * handPoints(hand) * caution;
}
