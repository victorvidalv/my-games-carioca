// Comprueba el motor contra una segunda versión de las reglas, escrita aparte y por fuerza bruta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeck } from '../js/engine/cards.js';
import { createRng, shuffle } from '../js/engine/rng.js';
import { analyze, extendMeld } from '../js/engine/melds.js';
import { solve, readyGroups } from '../js/engine/solver.js';
import { DEFAULT_RULES as R, ROUNDS } from '../js/engine/rules.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { cardPoints } from '../js/engine/scoring.js';

const rng = createRng(2024);
const deck = createDeck();
const pick = (n, from = deck) => shuffle(from, rng).slice(0, n);

/** Reglas de referencia: prueba cada escala posible carta por carta. */
function valid(type, cards, wrap = true) {
  const nat = cards.filter((c) => !c.joker), jokers = cards.length - nat.length;
  if (type === 'trio') return cards.length >= 3 && jokers <= 1 && nat.every((c) => c.rank === nat[0].rank);
  if (type === 'escala') {
    if (cards.length < 4 || cards.length > 13 || jokers > 1 || nat.some((c) => c.suit !== nat[0].suit)) return false;
    for (let s = 1; s <= 13; s++) {
      if (!wrap && s + cards.length - 1 > 14) continue;
      const want = cards.map((_, i) => ((s + i - 1) % 13) + 1);
      let miss = 0;
      for (const r of want) if (nat.filter((c) => c.rank === r).length !== 1) miss++;
      if (miss === jokers && nat.every((c) => want.includes(c.rank))) return true;
    }
    return false;
  }
  if (cards.length !== 13 || jokers > (type === 'real' ? 0 : 1)) return false;
  for (let r = 1, used = 0; r <= 13; r++) {
    const n = nat.filter((c) => c.rank === r).length;
    if (n > 1 || (n === 0 && ++used > jokers)) return false;
  }
  if (type === 'real') return new Set(nat.map((c) => c.suit)).size === 1;
  if (type === 'color') return new Set(nat.map((c) => c.suit % 2)).size === 1;
  return true;
}

test('tríos y escalas: 60.000 combinaciones al azar coinciden con la referencia', () => {
  let ok = 0;
  for (let i = 0; i < 60000; i++) {
    const type = i % 2 ? 'trio' : 'escala';
    // Se eligen de un grupo chico para que muchas sean válidas o casi.
    const suit = i % 4, rank = 1 + (i % 13);
    const pool = type === 'trio' ? deck.filter((c) => c.joker || c.rank === rank || c.id % 37 === 0)
      : deck.filter((c) => c.joker || (c.suit === suit && (c.rank + 13 - rank) % 13 < 6));
    const cards = pick(2 + (i % 5), pool);
    if (cards.every((c) => c.joker)) continue;
    const wrap = i % 3 > 0;
    const got = analyze(type, cards, { ...R, wrapRuns: wrap }).ok;
    assert.equal(got, valid(type, cards, wrap), JSON.stringify({ type, wrap, cards }));
    ok += got;
  }
  assert.ok(ok > 1000, `pocas válidas: ${ok}`);
});

test('escalas de 13: coinciden con la referencia', () => {
  const counts = { sucia: 0, color: 0, real: 0 };
  for (let i = 0; i < 9000; i++) {
    const type = ['sucia', 'color', 'real'][i % 3];
    const cards = Array.from({ length: 13 }, (_, r) => pick(1, deck.filter((c) => c.rank === r + 1 &&
      (type === 'sucia' || (type === 'color' ? c.suit % 2 === 0 : c.suit === 1))))[0]);
    if (i % 5 === 1) cards[i % 13] = pick(1)[0];
    if (i % 7 === 1) cards[i % 13] = deck.find((c) => c.joker);
    if (new Set(cards).size < 13) continue;
    const got = analyze(type, cards, R).ok;
    assert.equal(got, valid(type, cards), JSON.stringify({ type, cards }));
    counts[type] += got;
  }
  assert.ok(Object.values(counts).every((n) => n > 100));
});

test('agregar a la mesa: sólo se acepta si el resultado sigue siendo válido', () => {
  let added = 0, checked = 0;
  while (checked < 20000) {
    const type = checked % 2 ? 'trio' : 'escala';
    const start = 1 + Math.floor(rng() * 13), suit = Math.floor(rng() * 4), n = 4 + Math.floor(rng() * 6);
    const base = type === 'trio' ? pick(3, deck.filter((c) => c.rank === start))
      : Array.from({ length: n }, (_, i) => deck.find((c) => c.suit === suit && c.rank === ((start + i - 1) % 13) + 1));
    if (checked % 5 === 0) base[1] = deck.find((c) => c.joker);
    const meld = analyze(type, base, R);
    const card = pick(1, deck.filter((c) => !base.includes(c)))[0];
    // Un comodín bajado no se mueve: su lugar no se puede ocupar después.
    const joker = type === 'escala' ? meld.cards.findIndex((c) => c.joker) : -1;
    if (joker >= 0 && card.suit === suit && card.rank === ((meld.start + joker - 1) % 13) + 1) {
      assert.equal(extendMeld(meld, card, R), null);
      checked++;
      continue;
    }
    const next = extendMeld(meld, card, R);
    assert.equal(!!next, valid(type, [...base, card]), JSON.stringify({ base, card }));
    if (next) { added++; assert.ok(analyze(type, next.cards, R).ok); assert.equal(next.cards.length, base.length + 1); }
    checked++;
  }
  assert.ok(added > 300);
});

test('"puedes bajarte" coincide con probar todas las particiones', () => {
  const subsets = (cards, k, from = 0) => k === 0 ? [[]]
    : cards.slice(from).flatMap((c, i) => subsets(cards, k - 1, from + i + 1).map((s) => [c, ...s]));
  const can = (cards, needs) => !needs.length || subsets(cards, needs[0] === 'trio' ? 3 : 4)
    .some((s) => valid(needs[0], s) && can(cards.filter((c) => !s.includes(c)), needs.slice(1)));
  let yes = 0;
  for (let i = 0; i < 500; i++) {
    const needs = [['trio', 'trio'], ['trio', 'escala'], ['escala', 'escala']][i % 3];
    const pool = deck.filter((c) => c.joker || (c.suit < 2 && c.rank >= 4 && c.rank <= 9));
    const cards = pick(9, pool);
    const expected = can(cards, needs);
    assert.equal(solve(cards, needs, R).cost === 0, expected, JSON.stringify({ needs, cards }));
    if (expected) {
      yes++;
      const groups = readyGroups(cards, needs, R).map((ids) => ids.map((id) => deck[id]));
      groups.forEach((g, j) => assert.ok(valid(needs[j], g)));
    }
  }
  assert.ok(yes > 50 && yes < 450, `${yes} de 500`);
});

test('mazo agotado sin cartas para barajar: la ronda se cierra en vez de trabarse', () => {
  const g = Game.create({ players: [{}, {}], rounds: ['2t'], seed: 4 });
  const s = g.state;
  s.stock = s.stock.slice(-1);
  s.discard = [];
  const p = s.turn;
  assert.ok(g.dispatch(p, { type: 'drawStock' }).ok);
  assert.ok(g.dispatch(p, { type: 'discard', card: s.hands[p][0].id }).ok);
  assert.equal(s.phase, 'gameEnd');
  assert.equal(s.result.winner, null);
});

test('quien cierra suma 0 y los demás suman su mano: as 20, figuras 10, comodín 30', () => {
  assert.deepEqual([1, 2, 9, 10, 11, 12, 13].map((r) => cardPoints({ rank: r })), [20, 2, 9, 10, 10, 10, 10]);
  assert.equal(cardPoints({ joker: true }), 30);
  const g = Game.create({ players: [{}, {}], rounds: ['2t'], seed: 4 });
  const s = g.state, p = s.turn;
  const cards = (...ids) => ids.map((id) => deck[id]);
  s.hands[p] = cards(4, 17, 30, 8, 21, 34); // tres 5 y tres 9
  s.hands[1 - p] = cards(0, 10, 52, 3);       // A, J, comodín, 4
  s.phase = 'play';
  assert.ok(g.dispatch(p, { type: 'layDown', groups: [[4, 17, 30], [8, 21, 34]] }).ok);
  assert.equal(s.scores[0][p], 0);
  assert.equal(s.scores[0][1 - p], 64);
});

test('no se puede agregar a la mesa en el turno en que te bajas, sí en el siguiente', () => {
  const g = Game.create({ players: [{}, {}], rounds: ['2t'], seed: 4 });
  const s = g.state, p = s.turn;
  s.hands[p] = [4, 17, 30, 8, 21, 34, 43, 1, 2].map((id) => deck[id]);
  s.phase = 'play';
  g.dispatch(p, { type: 'layDown', groups: [[4, 17, 30], [8, 21, 34]] });
  const add = { type: 'layOff', card: 43, meld: s.melds[0].id };
  assert.ok(!g.dispatch(p, add).ok);
  g.dispatch(p, { type: 'discard', card: 1 });
  g.dispatch(1 - p, { type: 'drawStock' });
  g.dispatch(1 - p, { type: 'discard', card: s.hands[1 - p][0].id });
  g.dispatch(p, { type: 'drawStock' });
  assert.ok(g.dispatch(p, add).ok);
});

test('Experto puede guardarse la jugada; Normal no, y nadie espera si hay peligro', () => {
  const setup = (rivalCards) => {
    const g = Game.create({ players: [{}, {}], rounds: ['2t'], seed: 4 });
    const s = g.state;
    s.turn = 0; s.phase = 'play';
    s.hands[0] = [4, 17, 30, 8, 21, 34, 0, 15, 45, 50, 11, 27, 38].map((id) => deck[id]);
    s.hands[1] = s.hands[1].slice(0, rivalCards);
    return g.view(0);
  };
  const act = (level, cards, roll) => new Cpu(level, () => roll).next(setup(cards)).type;
  assert.equal(act('experto', 12, .9), 'discard', 'espera');
  assert.equal(act('experto', 12, .1), 'layDown', 'a veces no espera');
  assert.equal(act('experto', 3, .9), 'layDown', 'rival cerca de cerrar');
  assert.equal(act('normal', 12, .9), 'layDown');
  const cpu = new Cpu('experto', () => .9), view = setup(12);
  assert.equal(cpu.next(view).type, 'discard');
  assert.equal(cpu.next(view).type, 'layDown', 'espera sólo un turno');
});

test('cada ronda pide lo que dice su nombre', () => {
  for (const r of ROUNDS.filter((x) => /^\d/.test(x.name))) {
    const n = (w) => Number(r.name.match(new RegExp(`(\\d) ${w}`))?.[1] ?? 0);
    assert.equal(r.needs.filter((x) => x === 'trio').length, n('trío'));
    assert.equal(r.needs.filter((x) => x === 'escala').length, n('escala'));
  }
});

test('al bajarse van las cartas justas: ni tríos de 4 ni escalas de 5', () => {
  const setup = (round, ids) => {
    const g = Game.create({ players: [{}, {}], rounds: [round], seed: 4 });
    g.state.hands[0] = ids.map((id) => deck[id]);
    g.state.phase = 'play';
    return g;
  };
  // Cuatro 5 y tres 9: el motor rechaza el trío de 4 y acepta el justo.
  const trios = setup('2t', [4, 17, 30, 43, 8, 21, 34, 1]);
  const extra = trios.dispatch(0, { type: 'layDown', groups: [[4, 17, 30, 43], [8, 21, 34]] });
  assert.ok(!extra.ok);
  assert.match(extra.error, /Sobra 1 carta/);
  assert.equal(trios.state.hands[0].length, 8, 'la mano queda intacta');
  assert.ok(trios.dispatch(0, { type: 'layDown', groups: [[4, 17, 30], [8, 21, 34]] }).ok);
  assert.ok(!trios.dispatch(0, { type: 'layOff', card: 43, meld: 1 }).ok, 'recién el turno siguiente');
  const runs = setup('2e', [1, 2, 3, 4, 5, 14, 15, 16, 17, 30]);
  assert.ok(!runs.dispatch(0, { type: 'layDown', groups: [[1, 2, 3, 4, 5], [14, 15, 16, 17]] }).ok);
  assert.ok(runs.dispatch(0, { type: 'layDown', groups: [[1, 2, 3, 4], [14, 15, 16, 17]] }).ok);
});

test('un joker por combinación: dos tríos con uno cada uno sí, dos en el mismo no', () => {
  const jokers = deck.filter((c) => c.joker).map((c) => c.id);
  const setup = () => {
    const g = Game.create({ players: [{}, {}], rounds: ['2t'], seed: 4 });
    g.state.hands[0] = [4, 17, 30, 8, 21, 34, 1, ...jokers].map((id) => deck[id]);
    g.state.phase = 'play';
    return g;
  };
  assert.match(setup().dispatch(0, { type: 'layDown', groups: [[4, jokers[0], jokers[1]], [8, 21, 34]] }).error, /Máximo 1/);
  const g = setup();
  assert.ok(g.dispatch(0, { type: 'layDown', groups: [[4, 17, jokers[0]], [8, 21, jokers[1]]] }).ok);
  g.state.turnCount += 2; // su turno siguiente
  assert.ok(!g.dispatch(0, { type: 'layOff', card: jokers[2], meld: 1 }).ok, 'tampoco después, en la mesa');
  assert.ok(g.dispatch(0, { type: 'layOff', card: 30, meld: 1 }).ok);
  assert.ok(!analyze('escala', [deck[1], deck[2], deck[jokers[0]], deck[jokers[1]]], R).ok);
});

test('el rival ve y juega lo mismo aunque cambien las cartas ocultas', () => {
  let checked = 0;
  for (const level of ['facil', 'normal', 'dificil', 'experto']) {
    const g = Game.create({ players: [{}, {}, {}], rounds: ['2t', '1t1e'], seed: 21 });
    const cpus = [0, 1, 2].map(() => new Cpu(level, () => .5));
    for (let i = 0; i < 150 && g.state.phase !== 'gameEnd'; i++) {
      const p = g.state.turn;
      if (g.state.phase === 'roundEnd') { g.dispatch(0, { type: 'nextRound' }); continue; }
      const fake = Game.restore(structuredClone(g.state)), s = fake.state;
      const hidden = [...s.stock, ...s.hands.flatMap((h, j) => (j === p ? [] : h))].reverse();
      s.stock = hidden.splice(0, s.stock.length);
      s.hands = s.hands.map((h, j) => (j === p ? h : hidden.splice(0, h.length)));
      assert.deepEqual(fake.view(p), g.view(p));
      const twin = Object.assign(new Cpu(level, () => .5), structuredClone({ blind: cpus[p].blind, waitDeal: cpus[p].waitDeal, waited: cpus[p].waited }));
      const move = cpus[p].next(g.view(p));
      assert.deepEqual(twin.next(fake.view(p)), move);
      assert.ok(g.dispatch(p, move).ok);
      checked++;
    }
  }
  assert.ok(checked > 200);
});
