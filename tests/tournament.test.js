// El torneo: las reglas del duelo, el cuadro y sus sorteos, lo guardado y torneos completos jugados por CPU.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RULES, STAGES, getRound, goalOf, meldSize, roundsIn } from '../js/engine/rules.js';
import { tournamentTally, duelWinner, duelWins, duelOver, outcomeOf, ranking } from '../js/engine/scoring.js';
import { createTournament, settle, stageOf, isOver, championOf, reachOf, myDuel, restoreTournament, ME, SIZE } from '../js/engine/tournament.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { rosterOf } from '../js/people/characters.js';
import { LEVELS } from '../js/ai/levels.js';

const ids = rosterOf('eliminatoria'), levels = Object.keys(LEVELS);
const DUEL_ROUNDS = STAGES[0].rounds, FINAL = STAGES[3].rounds, goals = STAGES.map((s) => goalOf(s.rounds));
const start = (seed = 1, level = 'normal') => createTournament({ ids, level, seed });
const duel = (seed = 1, rounds = DUEL_ROUNDS) => Game.create({ players: [{ name: 'Yo' }, { name: 'Ana', cpu: true }], rounds: [...rounds], scoring: 'eliminatoria', seed });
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

test('los duelos llevan las rondas acordadas, y las de las primeras fases no piden la mano entera', () => {
  const names = (rounds) => rounds.map((id) => getRound(id).name);
  for (const s of STAGES.slice(0, 3)) assert.deepEqual(names(s.rounds), ['2 tríos', '1 trío y 1 escala', '3 tríos']);
  assert.deepEqual(names(FINAL), ['2 tríos', '1 trío y 1 escala', '3 tríos', '2 escalas', 'Escala sucia']);
  assert.deepEqual(goals, [2, 2, 2, 3]);
  for (const id of DUEL_ROUNDS) assert.ok(getRound(id).needs.reduce((n, type) => n + meldSize(type, DEFAULT_RULES), 0) < DEFAULT_RULES.handSize, id);
});

test('la ronda es de quien cierra o de quien tiene menos puntos, y el duelo termina al juntar las que hacen falta', () => {
  assert.deepEqual([[0, 5], [40, 0], [12, 30], [31, 30], [9, 9]].map(duelWinner), [0, 1, 0, 1, null]);
  assert.deepEqual(duelWins([[0, 90], [20, 20], [50, 0]]), [1, 1]);
  assert.deepEqual([[[0, 9]], [[0, 9], [8, 8]], [[0, 9], [0, 1]], [[0, 9], [9, 0], [3, 4]]].map((x) => duelOver(x, 2)), [false, false, true, true]);
  assert.deepEqual([[[0, 9], [0, 1]], [[0, 9], [0, 1], [0, 1]], [[0, 9], [9, 0], [0, 4], [4, 0]], [[0, 9], [9, 0], [0, 4], [4, 0], [5, 0]]].map((x) => duelOver(x, 3)), [false, true, false, true]);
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
  assert.equal(g.round.id, DUEL_ROUNDS[1]);
  runOut(g, [2], [0]);
  assert.equal(g.state.phase, 'gameEnd');
  assert.deepEqual([g.places, g.state.scores.length], [[1, 2], 2]);
});

test('un empate en puntos repite la misma ronda, también en la definición', () => {
  const g = duel(), [one, two, three] = DUEL_ROUNDS;
  const next = (mine, theirs) => { runOut(g, mine, theirs); const { phase, result } = g.state; if (phase === 'roundEnd') g.dispatch(0, { type: 'nextRound' }); return [phase, result.winner, phase === 'roundEnd' ? g.round.id : null]; };
  assert.deepEqual(next([10], [13]), ['roundEnd', null, one]);
  assert.deepEqual(next([2], [13]), ['roundEnd', 0, two]);
  assert.deepEqual(next([13], [2]), ['roundEnd', 1, three]);
  assert.deepEqual(next([7, 3], [13]), ['roundEnd', null, three]);
  assert.equal(g.state.roundIndex, g.state.rounds.length - 1);
  assert.deepEqual(next([13], [4]), ['gameEnd', 1, null]);
  assert.deepEqual(g.ranking.map((x) => [x.player, x.wins]), [[1, 2], [0, 1]]);
});

test('la final es de cinco y termina con tres ganadas: 3–0, 3–1, 3–2 y también al perder', () => {
  // Quién se lleva cada ronda, 0 la persona; n: se empata y se repite.
  for (const [plan, wins, played] of [['000', [3, 0], '2t 1t1e 3t'], ['0100', [3, 1], '2t 1t1e 3t 2e'], ['01010', [3, 2], '2t 1t1e 3t 2e sucia'], ['111', [0, 3], '2t 1t1e 3t'], ['00111', [2, 3], '2t 1t1e 3t 2e sucia'],
    ['n0n101n0', [3, 2], '2t 2t 1t1e 1t1e 3t 2e sucia sucia']]) {
    let g = duel(1, FINAL);
    const seen = [];
    for (const who of plan) {
      assert.notEqual(g.state.phase, 'gameEnd', plan);
      if (g.state.phase === 'roundEnd') g.dispatch(0, { type: 'nextRound' });
      seen.push(g.round.id);
      runOut(g, [who === '0' ? 2 : 13], [who === '1' ? 2 : 13]);
      g = Game.restore(JSON.parse(JSON.stringify(g.state))); // cerrar y volver a abrir no cambia nada
    }
    assert.deepEqual([g.state.phase, duelWins(g.state.scores), seen.join(' ')], ['gameEnd', wins, played], plan);
    assert.deepEqual(g.places, wins[0] === 3 ? [1, 2] : [2, 1]);
  }
});

test('un duelo es siempre de a dos', () => {
  assert.throws(() => Game.create({ players: [{}, {}, {}], rounds: [...DUEL_ROUNDS], scoring: 'eliminatoria', seed: 1 }));
});

test('16 en el cuadro: la persona y 15 de los 36, sin repetidos y en cualquier lugar', () => {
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
  assert.equal(left.size, 36);
  assert.deepEqual(start(5), start(5));
});

test('ganar cuatro duelos es ganar el torneo, y cada fase deja a la mitad', () => {
  let t = start(3);
  for (let f = 0; f < 4; f++) {
    assert.equal(stageOf(t), f);
    const { rival, score } = myDuel(t);
    assert.ok(ids.includes(rival) && score === null);
    const before = structuredClone(t);
    const after = settle(t, goals[f], f % 2);
    assert.deepEqual(t, before, 'no toca el anterior');
    t = after;
    assert.deepEqual(myDuel(t, f), { rival, score: [goals[f], f % 2] });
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
    t = settle(t, 1, goals[lost]);
    t.scores.forEach((s, f) => s.forEach((x) => assert.equal(Math.max(...x), goals[f])));
    assert.ok(isOver(t));
    assert.equal(reachOf(t), lost + 1);
    assert.ok(t.slots[lost + 1].includes(rival));
    assert.ok(ids.includes(championOf(t)));
    assert.equal(myDuel(t), null);
    assert.throws(() => settle(t, 2, 0));
  }
  for (const bad of [[2, 2], [1, 1], [3, 0], [2, -1]]) assert.throws(() => settle(start(), ...bad));
  const final = [0, 1, 2].reduce((t) => settle(t, 2, 1), start());
  for (const bad of [[2, 1], [3, 3], [4, 1]]) assert.throws(() => settle(final, ...bad));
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
    if (f < 4) { assert.deepEqual(settle(copy, goals[f], 1), settle(t, goals[f], 1)); t = settle(t, goals[f], 1); }
  }
  const broken = (change) => { const x = structuredClone(settle(start(8), 2, 1)); change(x); return restore(x); };
  for (const bad of [null, undefined, 7, 'x', [], {}, { version: 1 }]) assert.equal(restore(bad), null);
  for (const change of [(x) => { x.level = 'dios'; }, (x) => { x.slots[0][0] = 'nadie'; }, (x) => { x.slots[0] = x.slots[0].map((id) => (id === ME ? x.slots[0][0] : id)); }, (x) => { x.slots.pop(); }, (x) => { x.scores[0][3] = null; },
    (x) => { x.scores[0][0] = x.scores[0][0].toReversed(); }, (x) => { x.slots[1].reverse(); }, (x) => { x.version = 2; }, (x) => { x.rng = 'x'; }]) assert.equal(broken(change), null, String(change));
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
      assert.equal(Math.max(mine, theirs), goals[stageOf(t)]);
      if (g.state.scores.length === g.state.rounds.length) assert.equal(mine + theirs, STAGES[stageOf(t)].rounds.length);
      t = settle(t, mine, theirs, { goal: g.goal });
    }
    assert.ok(reachOf(t) >= 1 && championOf(t));
  }
});

test('el sorteo evita a los que se enfrentaron hace poco: los más recientes ni juegan, y a los otros sólo podrían tocarle en la final', () => {
  const seats = new Set(), firsts = new Set();
  for (let seed = 1; seed <= 400; seed++) {
    const met = ids.toSorted((a, b) => (seed * 31 + a.charCodeAt(1) * 7) % 13 - (seed * 31 + b.charCodeAt(1) * 7) % 13).slice(0, seed % 11);
    const t = createTournament({ ids, level: 'normal', seed, met }), [slots] = t.slots, at = slots.indexOf(ME);
    assert.equal(new Set(slots).size, SIZE);
    assert.deepEqual(restoreTournament(JSON.parse(JSON.stringify(t)), ids, levels), t);
    const half = at < SIZE / 2 ? slots.slice(0, SIZE / 2) : slots.slice(SIZE / 2);
    assert.ok(!half.some((id) => met.includes(id)), `${seed}: ${half}`);
    assert.ok(!met.slice(0, 3).some((id) => slots.includes(id)));
    seats.add(at); firsts.add(myDuel(t).rival);
  }
  assert.equal(seats.size, SIZE);
  assert.equal(firsts.size, ids.length);
  // Una lista vieja, dañada o con todos no impide jugar.
  for (const met of [['nadie', null, 7], ids, [...ids, 'nadie']]) assert.equal(new Set(createTournament({ ids, level: 'normal', seed: 3, met }).slots[0]).size, SIZE);
});

test('jugando un torneo tras otro van pasando todos, y con más rivales demoran más en repetirse', () => {
  for (const extra of [0, 12]) for (const wins of [0, 1, 4]) {
    const all = [...ids, ...Array.from({ length: extra }, (_, i) => `nuevo-${i}`)], gap = all.length - SIZE / 2;
    let met = [], faced = [];
    for (let n = 0; n < 90; n++) {
      let t = createTournament({ ids: all, level: 'normal', seed: n * 7 + wins, met });
      while (!isOver(t)) {
        const { rival } = myDuel(t), f = stageOf(t), ago = faced.toReversed().indexOf(rival);
        if (f < 3) assert.ok(ago < 0 || ago >= gap, `${n}, fase ${f}: ${rival} hace ${ago}`);
        faced.push(rival);
        met = [rival, ...met.filter((id) => id !== rival)];
        t = f < wins ? settle(t, goals[f], 0) : settle(t, 0, goals[f]);
      }
    }
    assert.equal(new Set(faced).size, all.length);
  }
});

test('el duelo cuenta los comodines que cada uno pone en la mesa, no los que bota', () => {
  const rng = createRng(4);
  let laid = [0, 0];
  for (let seed = 0; seed < 8; seed++) {
    const g = duel(seed, FINAL), cpus = [new Cpu('experto', rng), new Cpu('normal', rng)], mine = [0, 0];
    while (g.state.phase !== 'gameEnd') {
      const p = g.state.turn, before = g.state.hands[p].filter((c) => c.joker).length, a = g.state.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[p].next(g.view(p));
      assert.ok(g.dispatch(p, a).ok);
      if (a.type === 'layDown' || a.type === 'layOff') mine[p] += before - g.state.hands[p].filter((c) => c.joker).length;
    }
    assert.deepEqual(g.state.jokers, mine);
    laid = laid.map((n, i) => n + mine[i]);
  }
  assert.ok(laid.every((n) => n > 0));
  assert.equal(Game.create({ players: [{}, {}], rounds: ['2t'], scoring: 'clasica', seed: 1 }).state.jokers, undefined);
});

test('un duelo guardado con las rondas de antes se termina con ellas', () => {
  // Hasta la 1.47 no se guardaba cuántas rondas hacían falta.
  const g = duel(1, ['3e', '4t', 'sucia']);
  delete g.state.goal;
  runOut(g, [2], [13]);
  const back = Game.restore(JSON.parse(JSON.stringify(g.state)));
  back.dispatch(0, { type: 'nextRound' });
  assert.equal(back.round.id, '4t');
  runOut(back, [13], [2]);
  back.dispatch(0, { type: 'nextRound' });
  assert.equal(back.round.id, 'sucia');
  runOut(back, [2], [13]);
  assert.deepEqual([back.state.phase, duelWins(back.state.scores)], ['gameEnd', [2, 1]]);
  // Y si era la final, el torneo se cierra con ese 2–1 aunque ahora sea a 5.
  const final = [0, 1, 2].reduce((t) => settle(t, 2, 0), start()), t = settle(final, ...duelWins(back.state.scores), { goal: back.goal });
  assert.deepEqual([championOf(t), t.scores[3]], [ME, t.slots[3][0] === ME ? [[2, 1]] : [[1, 2]]]);
  assert.deepEqual(restoreTournament(JSON.parse(JSON.stringify(t)), ids, levels), t);
});

// ── En Clásica: se juegan todas las rondas y gana quien suma menos puntos ──

const restore = (t) => restoreTournament(t, ids, levels);
const classic = (seed = 1, rounds = DUEL_ROUNDS) => Game.create({ players: [{ name: 'Yo' }, { name: 'Ana', cpu: true }], rounds: [...rounds], scoring: 'eliminatoria', tally: 'clasico', seed });
/** Juega las rondas con esas cartas en mano y devuelve la partida, pidiendo la siguiente entre una y otra. */
const playOut = (g, ...rounds) => { rounds.forEach((hands, i) => { if (i) assert.ok(g.dispatch(0, { type: 'nextRound' }).ok); assert.ok(runOut(g, ...hands).ok); }); return g; };

test('en Clásica se juegan todas las rondas aunque alguien gane las primeras, y gana quien suma menos', () => {
  const g = playOut(classic(), [[2], [3]], [[2], [3]]);
  assert.deepEqual([g.state.phase, g.byWins, g.ranking[0].wins], ['roundEnd', false, undefined]);
  g.dispatch(0, { type: 'nextRound' });
  runOut(g, [13, 12], [2]);
  assert.deepEqual([g.state.phase, g.totals, g.winners, g.places], ['gameEnd', [24, 8], [1], [2, 1]]);
  assert.deepEqual(outcomeOf(g.ranking), { won: false, how: 'lose', tiebreak: false });
});

test('en Clásica, con los mismos puntos pasa quien ganó más rondas, y si también son iguales se juega otra', () => {
  // Iguales a 20, pero la persona cerró dos veces.
  assert.deepEqual(ranking([[0, 5], [20, 5], [0, 10]], 2, 'eliminatoria', 'clasico').map((x) => [x.player, x.total, x.won, x.place]), [[0, 20, 2, 1], [1, 20, 0, 2]]);
  assert.deepEqual(outcomeOf(ranking([[0, 5], [20, 5], [0, 10]], 2, 'eliminatoria', 'clasico')), { won: true, how: 'win', tiebreak: true });
  const g = playOut(classic(), [[2], [3]], [[3], [2]], [[4], [4]]);
  assert.deepEqual([g.state.phase, g.totals, g.state.rounds.length], ['roundEnd', [9, 9], 4]);
  g.dispatch(0, { type: 'nextRound' });
  assert.equal(g.round.id, DUEL_ROUNDS[2]);
  runOut(g, [2], [9]);
  assert.deepEqual([g.state.phase, g.winners], ['gameEnd', [0]]);
});

test('la final de Clásica no lleva la escala sucia, que sola la decidía casi siempre; la de Moderna, sí', () => {
  assert.deepEqual([roundsIn(STAGES[3], 'copa').at(-1), roundsIn(STAGES[3], 'clasico').includes('sucia'), roundsIn(STAGES[3], 'clasico').length], ['sucia', false, 5]);
  for (const s of STAGES.slice(0, 3)) assert.deepEqual(roundsIn(s, 'clasico'), roundsIn(s, 'copa'));
});

test('torneos completos en Clásica: pasa siempre quien suma menos, y lo guardado entre duelo y duelo se puede seguir', () => {
  const rng = createRng(31), reached = new Set();
  for (let seed = 0; seed < 12; seed++) {
    let t = createTournament({ ids, level: levels[seed % 4], tally: 'clasico', seed });
    while (!isOver(t)) {
      const { rival } = myDuel(t), f = stageOf(t), g = classic(seed * 10 + f, roundsIn(STAGES[f], 'clasico')), cpus = [new Cpu('experto', rng), new Cpu(t.level, rng, rival)];
      while (g.state.phase !== 'gameEnd') { const p = g.state.turn, res = g.dispatch(p, g.state.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[p].next(g.view(p))); assert.ok(res.ok, res.error); }
      assert.ok(g.state.scores.length >= STAGES[f].rounds.length);
      const [mine, theirs] = g.totals, won = g.winners.includes(0);
      if (mine !== theirs) assert.equal(won, mine < theirs);
      t = settle(t, mine, theirs, { won });
      assert.equal(reachOf(t) > f + 1, won);
      assert.deepEqual(myDuel(t, f).score, [mine, theirs]);
      assert.deepEqual(restore(JSON.parse(JSON.stringify(t))), t);
    }
    reached.add(reachOf(t));
    // En todo el cuadro, el que sigue es el de menos puntos.
    t.scores.forEach((list, f) => list.forEach(([a, b], m) => { if (a !== b) assert.equal(t.slots[f + 1][m], t.slots[f][m * 2 + (a < b ? 0 : 1)]); }));
  }
  assert.ok(reached.size > 1);
});

test('un torneo de antes de elegir formato es Moderna, y un cuadro de Clásica que no cuadra no se abre', () => {
  const old = settle(start(5), 2, 1);
  delete old.tally;
  assert.equal(tournamentTally(restore(JSON.parse(JSON.stringify(old)))), 'copa');
  assert.equal(settle(old, 2, 0).scores.length, 2);
  const now = settle(createTournament({ ids, level: 'normal', tally: 'clasico', seed: 5 }), 12, 40);
  assert.ok(restore(now));
  const at = now.slots[0].indexOf(ME) >> 1, bad = structuredClone(now);
  bad.scores[0][at].reverse();
  assert.equal(restore(bad), null);
  // Con los mismos puntos manda quién pasó.
  const even = settle(createTournament({ ids, level: 'normal', tally: 'clasico', seed: 5 }), 30, 30, { won: true });
  assert.ok(restore(even) && even.slots[1].includes(ME));
  for (const args of [[12, 40, { won: false }], [-1, 4], [NaN, 3]]) assert.throws(() => settle(createTournament({ ids, level: 'normal', tally: 'clasico', seed: 5 }), ...args));
});
