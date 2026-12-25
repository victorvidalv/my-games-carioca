// Juega una partida completa sin pantalla, con los tiempos reales de la mesa (js/app/table.js), y le cuenta cada momento
// a quien escuche. Así dos motores de diálogo comentan exactamente la misma partida, en el mismo segundo.
import { Game } from '../../js/engine/game.js';
import { Cpu } from '../../js/ai/cpu.js';
import { createRng } from '../../js/engine/rng.js';
import { gameRounds, STAGES } from '../../js/engine/rules.js';
import { getCharacter } from '../../js/app/characters.js';

// De table.js y round-intro.js: letrero de ronda, barajar, repartir y dar vuelta; letrero de turno; pensar; vuelo; bajada.
export const PACE = { open: 6300, sign: 1100, think: 1000, fly: 520, meld: 1500, close: 500, panel: 9000 };
// Cuánto demora la persona. No está medido en partidas reales: es un supuesto, igual para los dos motores.
const HUMAN = { draw: [1500, 4500], play: [2500, 9000], more: [1200, 3000] };
export const VOICE = { round: 3500, down: 1900, point: 2500 }; // lo que duran los audios de Luisa, en promedio

/**
 * on(event, state, t): se llama con lo mismo que recibe Chatter.react, más 'roundEnd', 'gameEnd' y 'luisa' ({ until }).
 * Devuelve { game, ms }.
 */
export function playMatch({ cast, scoring = 'torneo', rounds, seed, name = 'Ana', level = 'normal' }, on) {
  const players = [{ name, character: 'risa' }, ...cast.map((character) => ({ name: getCharacter(character, scoring).name, character, cpu: true, level }))];
  const game = Game.create({ players, scoring, rounds: rounds ?? (scoring === 'eliminatoria' ? [...STAGES[seed % 4].rounds] : gameRounds('corta', scoring)), seed });
  const rng = createRng(seed * 7 + 1), pace = createRng(seed * 13 + 5); // los tiempos no tocan la suerte de la partida
  const cpus = players.map((p) => new Cpu(level, rng, p.character));
  const between = ([a, b]) => a + pace() * (b - a), ponder = () => PACE.think * (.7 + pace() * .8);
  let t = 0;
  const tell = (e) => on(e, game.state, t);
  const open = () => { tell({ type: 'deal' }); tell({ type: 'luisa', until: t + VOICE.round }); t += PACE.open; tell({ type: 'start' }); t += 300; };
  open();
  let turn = null, acted = 0;
  while (true) {
    const s = game.state;
    if (s.phase === 'roundEnd' || s.phase === 'gameEnd') {
      t += PACE.close;
      const over = s.phase === 'gameEnd';
      if (scoring !== 'clasica' && s.result.winner !== null) tell({ type: 'luisa', until: t + VOICE.point });
      tell({ type: over ? 'gameEnd' : 'roundEnd', winner: s.result.winner });
      t += PACE.panel;
      if (over) return { game, ms: t };
      game.dispatch(0, { type: 'nextRound' });
      turn = null;
      open();
      continue;
    }
    const p = s.turn;
    if (turn !== p) { turn = p; acted = 0; if (p) t += PACE.sign; tell({ type: 'turn', player: p }); }
    t += p ? ponder() : between(acted === 0 ? HUMAN.draw : acted === 1 ? HUMAN.play : HUMAN.more);
    acted++;
    const giver = s.history.findLast((x) => x.type !== 'reshuffle')?.player ?? -1;
    const first = s.downTurn.every((x) => x === null);
    const res = game.dispatch(p, cpus[p].next(game.view(p)));
    if (!res.ok) throw new Error(res.error);
    const e = res.events[0], over = s.phase === 'roundEnd' || s.phase === 'gameEnd';
    if (e.type === 'laidDown' && first && !over) tell({ type: 'luisa', until: t + VOICE.down });
    tell({ ...e, player: p, giver, owner: s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: res.events.some((x) => x.type === 'reshuffled'), over });
    if (p && e.type !== 'drew') t += e.type === 'laidDown' ? PACE.meld : PACE.fly;
  }
}
