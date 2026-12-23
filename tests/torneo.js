// Mide los niveles entre sí. Uso: node tests/torneo.js [partidas] [nivelA nivelB]
// Sin niveles, lanza cada enfrentamiento en su propio proceso.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROUNDS } from '../js/engine/rules.js';
import { playGame } from './simulate.js';

const [N = '300', a, b] = process.argv.slice(2);
if (!a) {
  for (const pair of [['normal', 'facil'], ['dificil', 'normal'], ['experto', 'dificil']])
    spawn(process.execPath, [fileURLToPath(import.meta.url), N, ...pair], { stdio: 'inherit' });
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
