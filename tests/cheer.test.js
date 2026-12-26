// Tessa en la mesa del tour: a lo más una vez por ronda y cinco por partida, sólo mientras juega un rival, y siempre por algo cierto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/engine/game.js';
import { roundsOf } from '../js/engine/league.js';
import { createRng } from '../js/engine/rng.js';
import { Cpu } from '../js/ai/cpu.js';
import { TESSA } from '../js/audio/tessa.js';
import { CHEERS, MAX, cheerFor } from '../js/talk/cheer.js';
import { MOODS } from '../js/ui/tessa.js';

test('cada ocasión tiene sus frases y su cara', () => {
  for (const c of CHEERS) { assert.ok(TESSA[c.id], c.id); assert.ok(MOODS.includes(c.mood), c.mood); }
});

test('una por ronda, cinco por partida, y lo que dice es cierto', () => {
  const seen = new Set(), counts = [];
  for (let seed = 1; seed <= 24; seed++) {
    const rng = createRng(seed), game = Game.create({ players: [0, 1, 2].map((i) => ({ name: `J${i}`, cpu: i > 0, level: 'normal' })), rounds: roundsOf(seed % 4 ? 0 : 3), scoring: 'invertido', seed });
    const cpus = [0, 1, 2].map(() => new Cpu('normal', rng)), said = [];
    let memo = { said: [], tried: [] }, turn = '';
    while (game.state.phase !== 'gameEnd') {
      const s = game.state;
      if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); continue; }
      const now = `${s.roundIndex}-${s.turnCount}`;
      if (s.turn !== 0 && now !== turn) {
        turn = now;
        const c = cheerFor(s, memo, rng);
        memo = JSON.parse(JSON.stringify(memo)); // va guardado con la partida
        if (c) {
          said.push(s.roundIndex); seen.add(c.id);
          const last = s.scores.at(-1), down = s.downTurn[0] !== null, others = s.downTurn.slice(1).filter((t) => t !== null);
          const ok = {
            abre: () => down && others.every((t) => t > s.downTurn[0]), baja: () => down && s.turnCount - s.downTurn[0] <= 2, casi: () => down && s.hands[0].length <= 2, ultima: () => s.roundIndex === 7, mitad: () => s.roundIndex === 4,
            racha: () => last[0] === 0, revancha: () => last[0] > 0, calma: () => !down && others.length === 2, larga: () => !down && !others.length && s.turnCount >= 24,
            primero: () => game.ranking[0].player === 0 && game.ranking[1].place > 1, remontar: () => game.ranking.at(-1).player === 0 && s.roundIndex >= 4,
          }[c.id];
          assert.ok(ok(), `${c.id} en la ronda ${s.roundIndex + 1}`);
        }
        const before = JSON.stringify(memo);
        if (c) { assert.equal(cheerFor(s, memo, rng), null, 'una sola por ronda, aunque se recargue'); assert.equal(JSON.stringify(memo), before); }
      }
      game.dispatch(s.turn, cpus[s.turn].next(game.view(s.turn)));
    }
    assert.equal(new Set(said).size, said.length);
    assert.ok(said.length <= MAX, `${said.length} en una partida`);
    counts.push(said.length);
  }
  const mean = counts.reduce((a, b) => a + b) / counts.length;
  console.log('por partida:', counts.join(' '), 'media', mean.toFixed(1), [...seen].join());
  assert.ok(mean > 2.2 && mean < 4, `media ${mean}`);
  assert.ok(seen.size >= 8, [...seen].join());
});
