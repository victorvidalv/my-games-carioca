// ¿Les sirve a dos CPU jugar en equipo? Una pareja ve las cartas de su compañero (server/rooms/teammate.js) y la otra juega cada una por su lado. Cada reparto se juega dos veces, cambiando de lado.
//   node tests/equipos-cpu.js [segundos] [nivel] [puntaje] [semilla]
import { Game } from '../js/engine/game.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';
import { Cpu } from '../js/ai/cpu.js';
import { getCharacter } from '../js/app/characters.js';
import { MODE, RIVALS } from '../js/multi/cast.js';
import { mateOf, sidesOf } from '../js/multi/teams.js';
import { playWith } from '../server/rooms/teammate.js';

const [seconds = 20, level = 'normal', scoring = 'clasica', first = 1] = process.argv.slice(2), end = Date.now() + seconds * 1000;
let games = 0, won = 0, ties = 0, gap = 0, squares = 0;
for (let k = 0; Date.now() < end || k % 2; k++) {
  const seed = first * 1e6 + (k >> 1), ours = k % 2, rng = createRng(seed), cast = [0, 1, 2, 3].map((i) => RIVALS[(seed * 7 + i * 5) % RIVALS.length]);
  const game = Game.create({ players: cast.map((c) => ({ name: c, character: c, cpu: true, level })), rounds: [...GAME_ROUNDS], scoring, starter: seed % 4, seed }), cpus = cast.map((c) => new Cpu(level, rng, getCharacter(c, MODE).plays));
  while (game.state.phase !== 'gameEnd') {
    const { phase, turn, hands } = game.state, view = phase === 'roundEnd' ? null : game.view(turn);
    const res = game.dispatch(turn, !view ? { type: 'nextRound' } : turn % 2 === ours ? playWith(cpus[turn], view, hands[mateOf(turn)]) : cpus[turn].next(view));
    if (!res.ok) throw new Error(`semilla ${seed}: ${res.error}`);
  }
  const sides = sidesOf(game.state), mine = sides.find((x) => x.players[0] === ours), other = sides.find((x) => x !== mine), d = mine.total - other.total;
  games++; gap += d; squares += d * d;
  if (sides[1].place === 1) ties++; else if (mine === sides[0]) won++;
}
const n = games - ties, rate = won / n, mean = gap / games;
console.log(`${level}, ${scoring}: ${games} partidas. La pareja que juega en equipo gana el ${(100 * rate).toFixed(1)} % (±${(100 * Math.sqrt(rate * (1 - rate) / n)).toFixed(1)}) y termina con ${Math.abs(mean).toFixed(0)} puntos ${mean < 0 ? 'menos' : 'más'} (±${(Math.sqrt(squares / games - mean * mean) / Math.sqrt(games)).toFixed(0)}).`);
