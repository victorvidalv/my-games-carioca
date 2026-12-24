import test from 'node:test';
import assert from 'node:assert/strict';
import { Chatter, CASES, OWN, MAX_LENGTH } from '../js/app/chatter.js';
import { CHARACTERS } from '../js/app/characters.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';

test('frases cortas, sin duplicados dentro de un caso y con casos que existen', () => {
  for (const [id, c] of Object.entries(CASES)) {
    assert.equal(new Set(c.lines).size, c.lines.length, id);
    assert.ok(c.lines.some((t) => !t.includes('{tu}')), `${id} necesita frases sin nombre`);
    for (const t of c.lines) {
      assert.ok(t.length <= MAX_LENGTH, t);
      assert.ok(!t.includes('{quien}') || id.startsWith('they') || id === 'meTakeTheirs', `${id}: ${t}`);
    }
  }
  for (const c of CHARACTERS) for (const [id, lines] of Object.entries(OWN[c.id])) { assert.ok(CASES[id], id); for (const t of lines) assert.ok(t.length <= MAX_LENGTH, t); }
});

// Qué tiene que ser cierto en la mesa para cada caso, escrito aparte de la lógica que los elige.
const down = (s, i) => s.downTurn[i] !== null;
const TRUE = {
  startFirst: (s) => !s.scores.length, startNext: (s) => s.scores.length > 0, startLast: (s) => s.scores.length === s.rounds.length - 1,
  youWonRound: (s) => s.scores.at(-1)[0] === 0,
  youLead: (s, x, e, t) => t.every((v, i) => !i || v > t[0]), meLead: (s, x, e, t) => t.every((v, i) => i === x.seat || v > t[x.seat]), theyLead: (s, x, e, t) => t.every((v, i) => i === x.about || v > t[x.about]),
  think: (s, x) => s.turn === x.seat, meDraw: (s, x, e) => e.from === 'stock' && e.player === x.seat,
  meTake: (s, x, e) => e.from === 'discard' && e.player === x.seat, meTakeYours: (s, x, e) => e.from === 'discard' && e.player === x.seat && e.giver === 0,
  meTakeTheirs: (s, x, e) => e.from === 'discard' && e.player === x.seat && e.giver === x.about,
  meTakeJoker: (s, x, e) => e.card.joker && e.from === 'discard' && e.player === x.seat, youTakeJoker: (s, x, e) => e.card.joker && e.from === 'discard' && e.player === 0,
  youTake: (s, x, e) => e.from === 'discard' && e.player === 0, youTakeMine: (s, x, e) => e.from === 'discard' && e.player === 0 && e.giver === x.seat,
  youDropJoker: (s, x, e) => e.card.joker && e.player === 0 && s.discard.at(-1).joker,
  meDown: (s, x, e) => e.player === x.seat && down(s, x.seat), meDownFirst: (s, x) => s.players.every((_, i) => down(s, i) === (i === x.seat)), meDownLast: (s, x, e) => e.player === x.seat && s.players.every((_, i) => down(s, i)),
  youDown: (s, x, e) => e.player === 0 && down(s, 0), youDownFirst: (s) => s.players.every((_, i) => down(s, i) === (i === 0)), theyDown: (s, x, e) => e.player === x.about && down(s, x.about),
  youLate: (s) => s.players.every((_, i) => down(s, i) === (i !== 0)),
  meAdd: (s, x, e) => e.player === x.seat, meAddYours: (s, x, e) => e.player === x.seat && e.owner === 0, youAdd: (s, x, e) => e.player === 0, youAddMine: (s, x, e) => e.player === 0 && e.owner === x.seat,
  meLow1: (s, x) => s.hands[x.seat].length === 1, meLow2: (s, x) => s.hands[x.seat].length === 2, youLow1: (s) => s.hands[0].length === 1, youLow2: (s) => s.hands[0].length === 2, theyLow: (s, x) => s.hands[x.about].length <= 2,
  reshuffle: (s, x, e) => e.reshuffled && s.reshuffles > 0, slow: () => true,
};

test('toda frase calza con lo que de verdad pasó, sin repetirse ni atropellarse', () => {
  assert.deepEqual(Object.keys(TRUE).sort(), Object.keys(CASES).sort());
  const seen = {}, everything = new Set();
  let clock = 0, moves = 0, spoken = 0;
  for (let g = 0; g < 24; g++) {
    const n = 2 + (g % 3), name = g % 2 ? 'Tú' : 'Ana';
    const players = [{ name }, ...CHARACTERS.slice(g % 3, g % 3 + n - 1).map((c) => ({ name: c.name, character: c.id, cpu: true }))];
    const game = Game.create({ players, rounds: ['2t', '1t1e', '2e', 'real'], seed: 70 + g });
    let k = 9 + g; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
    const cpus = players.map(() => new Cpu('normal', rng)), chat = new Chatter({ rng, now: () => clock });
    const said = [];
    const check = (e) => {
      const s = game.state;
      if (s.phase === 'roundEnd' || s.phase === 'gameEnd') return;
      const x = chat.react(s, e);
      if (!x) return;
      spoken++;
      assert.ok(TRUE[x.id](s, x, e, game.totals), `"${x.text}" (${x.id}) no calza`);
      assert.ok(x.seat > 0 && x.seat < n && x.seat !== x.about, 'habla un rival, y no de sí mismo');
      assert.ok(!/[{}]|undefined/.test(x.text), x.text);
      if (name === 'Tú') assert.ok(!x.line.includes('{tu}'));
      assert.ok(!said.slice(0, 5).includes(x.line), `se repite: ${x.line}`);
      said.unshift(x.line); seen[x.id] = (seen[x.id] ?? 0) + 1; everything.add(x.line);
    };
    check({ type: 'start' });
    let turn = null;
    while (game.state.phase !== 'gameEnd') {
      const s = game.state, p = s.turn;
      if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); chat.newRound(); clock += 9000; check({ type: 'start' }); turn = null; continue; }
      if (turn !== p) { turn = p; clock += 2000; check({ type: 'turn', player: p }); }
      const giver = s.history.findLast((h) => h.type !== 'reshuffle').player;
      const res = game.dispatch(p, cpus[p].next(game.view(p))), e = res.events[0];
      clock += 1500; moves++;
      check({ ...e, player: p, giver, owner: s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: res.events.some((x) => x.type === 'reshuffled') });
    }
  }
  const missing = Object.keys(CASES).filter((id) => !seen[id] && id !== 'slow' && !/Joker/.test(id));
  assert.deepEqual(missing, [], 'todos los casos ocurren en partidas reales');
  if (process.env.VER) console.log({ moves, spoken, distintas: everything.size, seen });
});
