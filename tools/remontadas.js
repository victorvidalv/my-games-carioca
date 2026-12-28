// Escribe los puntajes con que parte la remontada (js/week/remontada/tables.js):  node tools/remontadas.js
// Juega las cinco primeras rondas entre tres CPU y se queda con las mesas en que alguien va último, pero no perdido: ese es el puesto que se hereda.
import { writeFileSync } from 'node:fs';
import { playGame } from '../tests/simulate.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';
import { totals } from '../js/engine/scoring.js';
import { LEFT } from '../js/week/remontada/rules.js';

const HOW_MANY = 26, GAP = [35, 65], WORST = 90; // medio año sin repetir; a cuántos puntos del primero, y ninguna ronda peor que esto
const tables = [];
for (let seed = 1; tables.length < HOW_MANY; seed++) {
  const { scores } = playGame({ levels: ['normal', 'normal', 'normal'], rounds: GAME_ROUNDS.slice(0, -LEFT), seed }).game.state, sums = totals(scores, 3), last = sums.indexOf(Math.max(...sums)), gap = sums[last] - Math.min(...sums);
  if (gap < GAP[0] || gap > GAP[1] || new Set(sums).size < 3 || scores.flat().some((x) => x > WORST) || !scores.some((row) => row[last] === 0)) continue;
  tables.push(scores.map((row) => [row[last], ...row.filter((_, i) => i !== last)]));
}
writeFileSync(new URL('../js/week/remontada/tables.js', import.meta.url), `// Escrito por tools/remontadas.js: los puntajes de las cinco primeras rondas, con la persona adelante. No se cambia el orden: de él sale cuál toca cada semana.\nexport const TABLES = ${JSON.stringify(tables).replaceAll(']],[[', ']],\n  [[').replace('[[[', '[\n  [[').replace(/\]\]\]$/, ']],\n]')};\n`);
console.log(tables.length, 'mesas; diferencia:', tables.map((t) => { const [a, ...b] = totals(t, 3); return a - Math.min(...b); }).join(' '));
