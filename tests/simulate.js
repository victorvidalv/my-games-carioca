import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';

/** Juega una partida completa sólo con CPU. onStep permite revisar invariantes. */
export function playGame({ levels, rounds, seed, rules, styles = [], onStep }) {
  const game = Game.create({ players: levels.map((l) => ({ name: l })), rounds, seed, rules });
  const rng = createRng(seed * 7 + 1);
  const cpus = levels.map((l, i) => new Cpu(l, rng, styles[i]));
  const info = { turns: [], closed: 0 };
  while (game.state.phase !== 'gameEnd') {
    const p = game.state.turn;
    const action = game.state.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[p].next(game.view(p));
    const res = game.dispatch(p, action);
    if (!res.ok) throw new Error(`${levels[p]} hizo una jugada inválida: ${res.error} ${JSON.stringify(action)}`);
    const end = res.events.find((e) => e.type === 'roundEnd' || e.type === 'gameEnd');
    if (end) { info.turns.push(game.state.turnCount / levels.length); if (end.winner === null) info.closed++; }
    onStep?.(game, res);
  }
  return { game, info };
}
