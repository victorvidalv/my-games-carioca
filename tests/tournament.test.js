// El torneo: las reglas del duelo, el cuadro y sus sorteos, lo guardado y torneos completos jugados por CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, FULL_GAME, getRound } from '../js/engine/rules.js';
import { duelWinner, duelWins, duelOver, ranking } from '../js/engine/scoring.js';
import { createTournament, settle, stageOf, isOver, championOf, reachOf, myDuel, restoreTournament, ME, SIZE } from '../js/engine/tournament.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { CHARACTERS } from '../js/app/characters.js';
import { LEVELS } from '../js/ai/levels.js';
import { cleanReach, addReach, reachStars } from '../js/app/stars.js';

const ids = CHARACTERS.map((c) => c.id), levels = Object.keys(LEVELS);
const start = (seed = 1, level = 'normal') => createTournament({ ids, level, seed });
const duel = (stage = 0, seed = 1) => Game.create({ players: [{ name: 'Yo' }, { name: 'Ana', cpu: true }], rounds: [...STAGES[stage].rounds], scoring: 'eliminatoria', seed });
/** Deja a cada uno con esas cartas al agotarse el mazo sin barajadas: nadie cierra. */
function runOut(g, mine, theirs) {
  const s = g.state, all = [...s.hands.flat(), ...s.stock, ...s.discard, ...s.melds.flatMap((m) => m.cards)];
  const card = (rank) => all.splice(all.findIndex((c) => (rank ? c.rank === rank : c.joker)), 1)[0];
  const extra = card(5);
  s.hands = [mine.map(card), theirs.map(card)];
  s.hands[s.turn].push(extra);
  Object.assign(s, { stock: [], discard: all, melds: [], reshuffles: s.rules.maxReshuffles, phase: 'play' });
  return g.dispatch(s.turn, { type: 'discard', card: extra.id });
}

test('las fases y sus rondas son las acordadas, siempre con la escala sucia para el 1–1 y sin la escala real', () => {
  assert.deepEqual(STAGES.map((s) => s.rounds.map((id) => getRound(id).name)), [
    ['3 tríos', '3 escalas', 'Escala sucia'],
    ['2 tríos y 1 escala', '4 tríos', 'Escala sucia'],
    ['1 trío y 2 escalas', '3 escalas', 'Escala sucia'],
    ['3 escalas', '4 tríos', 'Escala sucia'],
  ]);
  assert.ok(STAGES.every((s) => s.rounds.every((id) => FULL_GAME.includes(id) && id !== 'real')));
});

test('la ronda es de quien cierra o de quien tiene menos puntos, y el duelo termina con dos', () => {
  assert.deepEqual([[0, 5], [40, 0], [12, 30], [31, 30], [9, 9]].map(duelWinner), [0, 1, 0, 1, null]);
  assert.deepEqual(duelWins([[0, 90], [20, 20], [50, 0]]), [1, 1]);
  assert.deepEqual([[[0, 9]], [[0, 9], [8, 8]], [[0, 9], [0, 1]], [[0, 9], [9, 0], [3, 4]]].map(duelOver), [false, false, true, true]);
});

test('en el duelo los puntos de cartas no cuentan: 1–1 es empate y 2–1 gana aunque sume más', () => {
  assert.deepEqual(ranking([[0, 10], [150, 0]], 2, 'eliminatoria').map((x) => [x.player, x.wins, x.place, x.cup]), [[0, 1, 1, null], [1, 1, 1, null]]);
  assert.deepEqual(ranking([[0, 10], [150, 0], [0, 5]], 2, 'eliminatoria').map((x) => [x.player, x.wins, x.place]), [[0, 2, 1], [1, 1, 2]]);
});

test('si nadie cierra gana quien tiene menos en la mano, y con 2–0 no se juega la tercera', () => {
  const g = duel();
  assert.equal(runOut(g, [2, 3], [13]).ok, true);
  assert.deepEqual(g.state.result, { winner: 0, points: [5, 10], closed: false });
  assert.equal(g.state.phase, 'roundEnd');
  g.dispatch(0, { type: 'nextRound' });
  assert.equal(g.round.id, '3e');
  runOut(g, [2], [0]);
  assert.equal(g.state.phase, 'gameEnd');
  assert.deepEqual([g.places, g.state.scores.length], [[1, 2], 2]);
});

test('un empate en puntos repite la misma ronda, también en la definición', () => {
  const g = duel(1);
  const next = (mine, theirs) => { runOut(g, mine, theirs); const { phase, result } = g.state; if (phase === 'roundEnd') g.dispatch(0, { type: 'nextRound' }); return [phase, result.winner, phase === 'roundEnd' ? g.round.id : null]; };
  assert.deepEqual(next([10], [13]), ['roundEnd', null, '2t1e']);
  assert.deepEqual(next([2], [13]), ['roundEnd', 0, '4t']);
  assert.deepEqual(next([13], [2]), ['roundEnd', 1, 'sucia']);
  assert.deepEqual(next([7, 3], [13]), ['roundEnd', null, 'sucia']);
  assert.equal(g.state.roundIndex, g.state.rounds.length - 1);
  assert.deepEqual(next([13], [4]), ['gameEnd', 1, null]);
  assert.deepEqual(g.ranking.map((x) => [x.player, x.wins]), [[1, 2], [0, 1]]);
});

test('un duelo es siempre de a dos', () => {
  assert.throws(() => Game.create({ players: [{}, {}, {}], rounds: ['3t', '3e', 'sucia'], scoring: 'eliminatoria', seed: 1 }));
});

test('16 en el cuadro: la persona y 15 de los 18, sin repetidos y en cualquier lugar', () => {
  const places = new Set(), left = new Set();
  for (let seed = 0; seed < 400; seed++) {
    const [slots] = start(seed).slots;
    assert.equal(slots.length, SIZE);
    assert.equal(new Set(slots).size, 16);
    assert.ok(slots.every((id) => id === ME || ids.includes(id)));
    places.add(slots.indexOf(ME));
    ids.filter((id) => !slots.includes(id)).forEach((id) => left.add(id));
  }
  assert.equal(places.size, 16);
  assert.equal(left.size, 18);
  assert.deepEqual(start(5), start(5));
});

test('ganar cuatro duelos es ganar el torneo, y cada fase deja a la mitad', () => {
  let t = start(3);
  for (let f = 0; f < 4; f++) {
    assert.equal(stageOf(t), f);
    const { rival, score } = myDuel(t);
    assert.ok(ids.includes(rival) && score === null);
    const before = structuredClone(t);
    const after = settle(t, 2, f % 2);
    assert.deepEqual(t, before, 'no toca el anterior');
    t = after;
    assert.deepEqual(myDuel(t, f), { rival, score: [2, f % 2] });
    assert.deepEqual(t.slots.map((s) => s.length), [16, 8, 4, 2, 1].slice(0, f + 2));
    assert.ok(!t.slots.at(-1).includes(rival));
    assert.equal(reachOf(t), f + 2);
  }
  assert.ok(isOver(t));
  assert.equal(championOf(t), ME);
  assert.equal(myDuel(t), null);
});

test('al perder queda hasta dónde se llegó y el torneo sigue hasta que alguien gana', () => {
  for (let lost = 0; lost < 4; lost++) {
    let t = start(20 + lost);
    for (let f = 0; f < lost; f++) t = settle(t, 2, 0);
    const { rival } = myDuel(t);
    t = settle(t, 1, 2);
    assert.ok(isOver(t));
    assert.equal(reachOf(t), lost + 1);
    assert.ok(t.slots[lost + 1].includes(rival));
    assert.ok(ids.includes(championOf(t)));
    assert.equal(myDuel(t), null);
    assert.throws(() => settle(t, 2, 0));
  }
  for (const bad of [[2, 2], [1, 1], [3, 0], [2, -1]]) assert.throws(() => settle(start(), ...bad));
});

test('los duelos ajenos se sortean parejo, y la mitad se va a la tercera ronda', () => {
  let first = 0, long = 0, n = 0;
  for (let seed = 0; seed < 600; seed++) {
    const t = settle(start(seed), 2, 0), at = t.slots[0].indexOf(ME) >> 1;
    t.scores[0].forEach(([a, b], m) => {
      if (m === at) return;
      n++;
      assert.equal(Math.max(a, b), 2);
      assert.ok(Math.min(a, b) < 2);
      if (a > b) first++;
      if (a + b === 3) long++;
    });
  }
  assert.ok(Math.abs(first / n - .5) < .03, `${first / n}`);
  assert.ok(Math.abs(long / n - .5) < .03, `${long / n}`);
});

test('el torneo guardado sigue igual, y uno dañado no se abre', () => {
  const restore = (t) => restoreTournament(t, ids, levels);
  let t = start(8, 'experto');
  for (let f = 0; f <= 4; f++) {
    const copy = JSON.parse(JSON.stringify(t));
    assert.deepEqual(restore(copy), t);
    if (f < 4) { assert.deepEqual(settle(copy, 2, 1), settle(t, 2, 1)); t = settle(t, 2, 1); }
  }
  const broken = (change) => { const x = structuredClone(settle(start(8), 2, 1)); change(x); return restore(x); };
  for (const bad of [null, undefined, 7, 'x', [], {}, { version: 1 }]) assert.equal(restore(bad), null);
  for (const change of [(x) => { x.level = 'dios'; }, (x) => { x.slots[0][0] = 'nadie'; }, (x) => { x.slots[0] = x.slots[0].map((id) => (id === ME ? x.slots[0][0] : id)); }, (x) => { x.slots.pop(); }, (x) => { x.scores[0][3] = null; },
    (x) => { x.scores[0][0] = x.scores[0][0].toReversed(); }, (x) => { x.slots[1].reverse(); }, (x) => { x.version = 2; }, (x) => { x.rng = 'x'; }]) assert.equal(broken(change), null, String(change));
});

test('4 estrellas, una por nivel; el mejor avance nunca baja', () => {
  let r = cleanReach(null);
  assert.deepEqual(r, { facil: 0, normal: 0, dificil: 0, experto: 0 });
  r = addReach(r, 'normal', 3);
  r = addReach(r, 'normal', 1);
  assert.equal(r.normal, 3);
  assert.equal(reachStars(r), 0);
  r = addReach(r, 'normal', 5);
  r = addReach(r, 'normal', 2);
  assert.deepEqual([r.normal, reachStars(r)], [5, 1]);
  for (const l of levels) r = addReach(r, l, 5);
  assert.equal(reachStars(r), 4);
  for (const bad of [7, 'x', [], { normal: 'x', facil: 99, dificil: -1, experto: 2.5 }]) assert.deepEqual(cleanReach(bad), cleanReach(null));
});

test('torneos completos: cada duelo se juega entero y con cartas de verdad', () => {
  const rng = createRng(99);
  for (let seed = 0; seed < 12; seed++) {
    let t = start(seed, levels[seed % 4]);
    while (!isOver(t)) {
      const { rival } = myDuel(t), g = Game.create({ players: [{ name: 'Yo' }, { name: rival, cpu: true, level: t.level, character: rival }], rounds: [...STAGES[stageOf(t)].rounds], scoring: 'eliminatoria', seed: seed * 10 + stageOf(t) });
      const cpus = [new Cpu('experto', rng), new Cpu(t.level, rng, rival)];
      while (g.state.phase !== 'gameEnd') {
        const p = g.state.turn;
        const res = g.dispatch(p, g.state.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[p].next(g.view(p)));
        assert.ok(res.ok, res.error);
      }
      const [mine, theirs] = duelWins(g.state.scores);
      assert.equal(Math.max(mine, theirs), 2);
      if (g.state.rounds.at(-1) === 'sucia' && g.state.scores.length === g.state.rounds.length) assert.equal(mine + theirs, 3);
      t = settle(t, mine, theirs);
    }
    assert.ok(reachOf(t) >= 1 && championOf(t));
  }
});

test('el primer rival se puede elegir: parte siempre contra la persona y los demás siguen al azar', () => {
  const ids = CHARACTERS.map((c) => c.id), seats = new Set(), others = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const first = ids[seed % ids.length], t = createTournament({ ids, level: 'normal', seed, first });
    assert.equal(myDuel(t).rival, first);
    assert.equal(new Set(t.slots[0]).size, SIZE);
    assert.ok(restoreTournament(JSON.parse(JSON.stringify(t)), ids, ['normal']));
    seats.add(t.slots[0].indexOf(ME));
    t.slots[0].forEach((id) => others.add(id));
  }
  assert.equal(seats.size, SIZE);
  assert.equal(others.size, ids.length + 1);
  assert.equal(new Set(createTournament({ ids, level: 'normal', seed: 3, first: 'nadie' }).slots[0]).size, SIZE);
});
