// Cómo juegan las CPU de a dos (js/pairs/ai): cuánto les sirve tener pareja, si los niveles siguen ordenados y cuánto gana una persona en cada uno.
//   node tests/equipos-cpu.js [segundos]                       todo, con un proceso por medida
//   node tests/equipos-cpu.js segundos juntas nivel            la pareja que juega en equipo contra dos que juegan cada una por su lado
//   node tests/equipos-cpu.js segundos nivel nivel             una pareja contra otra de distinto nivel
//   node tests/equipos-cpu.js segundos persona nivel           alguien que juega como una CPU Difícil, con su pareja, contra dos rivales
// Con un número más se cambia de repartos. Cada uno se juega dos veces, cambiando de lado. Al final se cuenta en los dos formatos: las CPU juegan igual en ambos.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Game } from '../js/engine/game.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';
import { LEVELS } from '../js/ai/levels.js';
import { Cpu } from '../js/ai/cpu.js';
import { getCharacter } from '../js/people/characters.js';
import { MODE, RIVALS } from '../js/modes/online/cast.js';
import { mateOf, sidesOf } from '../js/pairs/teams.js';
import { playWith } from '../js/pairs/ai/index.js';

const [seconds = '20', what, level, first = '1'] = process.argv.slice(2), IDS = Object.keys(LEVELS);

/** Una partida. ours: qué puestos (pares o impares) son de la pareja que se mide. Devuelve lo que ganó: 1, 0 o ½ por formato, y la diferencia de puntos. */
function play(seed, ours) {
  const rng = createRng(seed), cast = [0, 1, 2, 3].map((i) => RIVALS[(seed * 7 + i * 5) % RIVALS.length]), mine = (i) => i % 2 === ours, person = (i) => what === 'persona' && i === ours;
  const levels = cast.map((_, i) => (person(i) ? 'dificil' : LEVELS[what] && mine(i) ? what : level));
  const game = Game.create({ players: cast.map((c, i) => ({ name: c, character: c, cpu: true, level: levels[i] })), rounds: [...GAME_ROUNDS], scoring: 'torneo', starter: seed % 4, seed });
  const cpus = cast.map((c, i) => new Cpu(levels[i], rng, person(i) ? null : getCharacter(c, MODE).plays));
  while (game.state.phase !== 'gameEnd') {
    const { phase, turn, hands } = game.state, view = phase === 'roundEnd' ? null : game.view(turn), alone = person(turn) || (what === 'juntas' && !mine(turn));
    const res = game.dispatch(turn, !view ? { type: 'nextRound' } : alone ? cpus[turn].next(view) : playWith(cpus[turn], view, hands[mateOf(turn)], { person: person(mateOf(turn)) }));
    if (!res.ok) throw new Error(`semilla ${seed}: ${res.error}`);
  }
  const [clasico, copa] = ['clasico', 'copa'].map((tally) => { const [first, second] = sidesOf({ ...game.state, tally }); return second.place === 1 ? .5 : first.players[0] === ours ? 1 : 0; });
  const sides = sidesOf(game.state), total = (side) => sides.find((x) => x.players[0] === side).total;
  return { clasico, copa, gap: total(ours) - total(1 - ours) };
}

if (!what) {
  const jobs = IDS.flatMap((id, i) => [['juntas', id], ...(i ? [[id, IDS[i - 1]]] : []), ['persona', id]]);
  const next = () => { const job = jobs.shift(); if (job) spawn(process.execPath, [fileURLToPath(import.meta.url), seconds, ...job], { stdio: 'inherit' }).on('exit', next); };
  for (let i = 0; i < availableParallelism(); i++) next();
} else {
  const end = Date.now() + seconds * 1000, sum = {}, squares = {};
  let n = 0;
  for (; Date.now() < end; n++) {
    const a = play(first * 1e6 + n, 0), b = play(first * 1e6 + n, 1);
    for (const k in a) { const x = (a[k] + b[k]) / 2; sum[k] = (sum[k] ?? 0) + x; squares[k] = (squares[k] ?? 0) + x * x; }
  }
  const show = (k, by) => `${(by * sum[k] / n).toFixed(by > 1 ? 1 : 0)} ±${(by * Math.sqrt((squares[k] / n - (sum[k] / n) ** 2) / n)).toFixed(by > 1 ? 1 : 0)}`;
  console.log(`${what} ${level}`.padEnd(18), `${2 * n} partidas`.padEnd(15), `gana en Clásica ${show('clasico', 100)} %, en Moderna ${show('copa', 100)} %; diferencia de puntos ${show('gap', 1)}`);
}
