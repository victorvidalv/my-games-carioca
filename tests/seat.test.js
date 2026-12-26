import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../js/engine/game.js';
import { seatEvent, seatState } from '../js/engine/seat.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';

/** Juega una partida entera y llama a look(partida, resultado de la jugada) después de cada una. */
function play({ seed, n = 3, scoring = 'clasica', starter = 0 }, look) {
  const players = Array.from({ length: n }, (_, i) => ({ name: 'ABCD'[i], character: 'risa' }));
  const game = Game.create({ players, rounds: [...GAME_ROUNDS], scoring, starter, seed }), rng = createRng(seed), cpus = players.map(() => new Cpu('normal', rng));
  look(game, { events: [] });
  while (game.state.phase !== 'gameEnd') {
    const s = game.state;
    look(game, s.phase === 'roundEnd' ? game.dispatch(0, { type: 'nextRound' }) : game.dispatch(s.turn, cpus[s.turn].next(game.view(s.turn))));
  }
}
const idsIn = (x, out = new Set()) => { if (x && typeof x === 'object') { if ('rank' in x && 'id' in x && x.id >= 0 && !Array.isArray(x.cards)) out.add(x.id); Object.values(x).forEach((v) => idsIn(v, out)); } return out; };

test('a un puesto nunca le llegan las cartas de otro ni el orden del mazo', () => {
  for (const seed of [3, 8]) play({ seed }, (game, { events }) => {
    const s = game.state, over = s.phase === 'roundEnd' || s.phase === 'gameEnd';
    for (let p = 0; p < 3; p++) {
      const seen = seatState(s, p), known = idsIn(seen), past = new Set(s.history.map((x) => x.card?.id));
      assert.equal(seen.rng, undefined);
      s.stock.forEach((c) => assert.ok(!known.has(c.id) || past.has(c.id), 'carta del mazo'));
      if (over) continue;
      s.hands.forEach((hand, i) => { if (i !== p) hand.forEach((c) => assert.ok(!known.has(c.id) || past.has(c.id), 'carta de otra mano')); });
      for (const e of events.map((x) => seatEvent(x, p, 3))) if (e.type === 'drew' && e.from === 'stock') assert.equal(e.card === null, e.player !== 0);
    }
  });
});

test('visto desde un puesto, todo calza con la partida de verdad', () => {
  for (const [seed, n, scoring] of [[5, 3, 'clasica'], [6, 3, 'torneo'], [7, 2, 'clasica'], [9, 4, 'torneo']]) play({ seed, n, scoring }, (game) => {
    const s = game.state;
    for (let p = 0; p < n; p++) {
      const mine = Game.restore(seatState(s, p)), real = (i) => (i + p) % n;
      assert.deepEqual(mine.state.hands[0], s.hands[p]);
      assert.deepEqual(mine.state.hands.map((h) => h.length), s.hands.map((_, i) => s.hands[real(i)].length));
      assert.equal(mine.state.stock.length, s.stock.length);
      assert.equal(real(mine.state.turn), s.turn);
      assert.equal(mine.state.players[0].name, s.players[p].name);
      assert.deepEqual(mine.totals, mine.totals.map((_, i) => game.totals[real(i)]));
      assert.deepEqual(mine.places, mine.places.map((_, i) => game.places[real(i)]));
      assert.equal(mine.canLayOff(0), game.canLayOff(p));
      assert.deepEqual(mine.state.melds.map((m) => real(m.owner)), s.melds.map((m) => m.owner));
      assert.equal(mine.round, game.round);
      if (s.result?.winner >= 0 && s.result.winner !== null) assert.equal(real(mine.state.result.winner), s.result.winner);
    }
  });
});

test('mirar no cambia la partida: lo que se entrega es una copia', () => {
  const game = Game.create({ players: [{ name: 'A' }, { name: 'B' }], rounds: ['2t'], seed: 1 }), before = JSON.stringify(game.state), seen = seatState(game.state, 1);
  seen.hands[0].pop(); seen.discard.pop(); seen.players[0].name = 'Z';
  assert.equal(JSON.stringify(game.state), before);
});

test('puede partir cualquiera, y después rota', () => {
  const starts = [];
  play({ seed: 2, starter: 2 }, (game) => { if (game.state.history.length === 1 && game.state.phase === 'draw') starts[game.state.roundIndex] ??= game.state.turn; });
  assert.deepEqual(starts, [2, 0, 1, 2, 0, 1, 2, 0]);
});
