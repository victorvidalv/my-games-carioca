// Mide los niveles entre sí y los estilos de cada personaje.
// Uso: node tests/torneo.js [partidas] [nivelA nivelB | estilo nivel personaje]
// Sin más datos, lanza cada enfrentamiento en su propio proceso.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FULL_GAME, ROUNDS } from '../js/engine/rules.js';
import { STYLES } from '../js/ai/styles.js';
import { playGame } from './simulate.js';

const [N = '300', a, b, who] = process.argv.slice(2);
if (!a) {
  for (const pair of [['normal', 'facil'], ['dificil', 'normal'], ['experto', 'dificil'], ...Object.keys(STYLES).map((id) => ['estilo', 'dificil', id])])
    spawn(process.execPath, [fileURLToPath(import.meta.url), N, ...pair], { stdio: 'inherit' });
} else if (a === 'estilo') {
  // Un personaje contra tres rivales sin estilo, de su mismo nivel: debería quedar cerca de 0.
  const rounds = FULL_GAME.slice(0, 9);
  let gap = 0, takes = 0, draws = 0, opens = 0, played = 0;
  for (let i = 0; i < +N; i++) {
    const seat = i % 4, styles = Array(4).fill('neutral');
    styles[seat] = who;
    const t = playGame({ levels: Array(4).fill(b), styles, rounds, seed: 5000 + (i >> 2), onStep: (g, res) => {
      const e = res.events[0];
      if (e.type === 'drew' && e.player === seat) { draws++; if (e.from === 'discard') takes++; }
      if (e.type === 'laidDown' && g.state.downTurn.filter((x) => x !== null).length === 1) { played++; if (e.player === seat) opens++; }
    } }).game.totals;
    gap += t[seat] - (t.reduce((x, y) => x + y) - t[seat]) / 3;
  }
  console.log(`${who.padEnd(8)} (${b}): ${(gap / N).toFixed(0)} pts contra el resto · toma del pozo ${(100 * takes / draws).toFixed(0)}% · primero en bajarse ${(100 * opens / played).toFixed(0)}%`);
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
