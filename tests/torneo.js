// Mide los niveles entre sí y cómo se notan los diez estilos en cada uno.
// Uso: node tests/torneo.js [partidas] [nivelA nivelB | estilos nivel [modo]]
// Sin más datos, lanza cada medición en su propio proceso.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROUNDS } from '../js/engine/rules.js';
import { LEVELS } from '../js/ai/levels.js';
import { SIGNS, watchStyles } from './estilos.js';
import { playGame } from './simulate.js';

const [N = '300', a, b, scoring = 'clasica'] = process.argv.slice(2);
if (!a) {
  const run = (...args) => spawn(process.execPath, [fileURLToPath(import.meta.url), N, ...args], { stdio: 'inherit' });
  const ids = Object.keys(LEVELS);
  ids.forEach((id, i) => { if (i) run(id, ids[i - 1]); run('estilos', id); });
} else if (a === 'estilos') {
  // De a cuatro y del mismo nivel: cada uno debería ganar cerca de 25 % (en el Torneo, 50 %).
  const table = watchStyles({ level: b, scoring, games: +N }), row = (name, cells) => name.padEnd(11) + cells.map((x) => String(x).padStart(8)).join('');
  console.log([`${LEVELS[b].name}, ${scoring}`, row('', Object.keys(SIGNS)), ...Object.entries(table).map(([id, t]) => row(id, Object.entries(t).map(([sign, x]) => (SIGNS[sign][2] ? x.toFixed(1) : `${x.toFixed(0)}%`)))), ''].join('\n'));
} else {
  const rounds = ROUNDS.filter((r) => !r.optional).map((r) => r.id);
  let wins = 0, pa = 0, pb = 0;
  for (let i = 0; i < +N; i++) {
    const levels = i % 2 ? [a, b] : [b, a];
    const t = playGame({ levels, rounds, seed: 1000 + (i >> 1) }).game.totals;
    const ia = levels.indexOf(a);
    pa += t[ia]; pb += t[1 - ia];
    if (t[ia] < t[1 - ia]) wins++;
  }
  console.log(`${a} vs ${b}: gana ${(100 * wins / N).toFixed(0)}% · promedio ${(pa / N).toFixed(0)} vs ${(pb / N).toFixed(0)} pts`);
}
