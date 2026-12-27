import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeck } from '../js/engine/cards.js';
import { analyze, extendMeld, tidy, jokerSpots, jokerStands, layOffCards } from '../js/engine/melds.js';
import { DEFAULT_RULES as R, ROUNDS, getRound, meldSize } from '../js/engine/rules.js';
import { solve, readyGroups } from '../js/engine/solver.js';
import { createRng } from '../js/engine/rng.js';
import { cardPoints, cups, rank, ranking, tallyOf, ruleOf, tableOf, tourTally } from '../js/engine/scoring.js';
import { Game } from '../js/engine/game.js';
import { playGame } from './simulate.js';

// c('5h') → cinco de corazones; '*' → comodín
const NO_WRAP = { ...R, wrapRuns: false };
let uid = 0;
const c = (t) => t === '*'
  ? { id: uid++, rank: 0, suit: -1, joker: true }
  : { id: uid++, rank: { A: 1, J: 11, Q: 12, K: 13 }[t.slice(0, -1)] ?? +t.slice(0, -1), suit: 'shcd'.indexOf(t.at(-1)), joker: false };
const hand = (s) => s.split(' ').map(c);
const good = (type, s, r = R) => analyze(type, hand(s), r).ok;

test('mazo de 108 cartas con 4 comodines', () => {
  const d = createDeck();
  assert.equal(d.length, 108);
  assert.equal(d.filter((x) => x.joker).length, 4);
  assert.ok(d.every((x, i) => x.id === i));
});

test('tríos', () => {
  assert.ok(good('trio', '5h 5h 5s'));
  assert.ok(good('trio', '5h * 5s'));
  assert.ok(!good('trio', '5h * *'));
  assert.ok(!good('trio', '5h 5s'));
  assert.ok(!good('trio', '5h 5s 6s'));
});

test('escalas', () => {
  assert.ok(good('escala', 'Ah 2h 3h 4h'));
  assert.ok(good('escala', 'Jh Qh Kh Ah'));
  assert.ok(good('escala', '7h 4h * 5h'));
  assert.ok(good('escala', 'Qh Kh Ah 2h'));
  assert.ok(!good('escala', 'Qh Kh Ah 2h', NO_WRAP));
  assert.ok(!good('escala', '4h 5h 6h'));
  assert.ok(!good('escala', '4h 5h 6h 7s'));
  assert.ok(!good('escala', '4h 5h 5h 6h'));
  assert.ok(!good('escala', '4h * * 7h'));
  assert.ok(!good('escala', '4h 5h 6h 8h'));
});

test('el comodín de la punta respeta el orden dado', () => {
  assert.equal(analyze('escala', hand('* 5h 6h 7h'), R).start, 4);
  assert.equal(analyze('escala', hand('5h 6h 7h *'), R).start, 5);
});

test('escala sucia, color y real', () => {
  const sucia = 'Ah 2s 3c 4d 5h 6s 7c 8d 9h 10s Jc Qd Kh';
  const color = 'Ah 2d 3h 4d 5h 6d 7h 8d 9h 10d Jh Qd Kh';
  const real = 'Kh 2h 3h 4h 5h 6h 7h 8h 9h 10h Jh Qh Ah';
  assert.deepEqual(['sucia', 'color', 'real'].map((t) => good(t, sucia)), [true, false, false]);
  assert.deepEqual(['sucia', 'color', 'real'].map((t) => good(t, color)), [true, true, false]);
  assert.deepEqual(['sucia', 'color', 'real'].map((t) => good(t, real)), [true, true, true]);
  assert.ok(good('sucia', sucia.replace('3c', '*')));
  assert.ok(!good('sucia', sucia.replace('3c', '*').replace('4d', '*')));
  assert.ok(!good('real', real.replace('7h', '*')), 'la real va sin comodines');
  assert.ok(!good('real', real.replace('Kh', 'Qh')));
});

test('agregar cartas a la mesa', () => {
  const run = analyze('escala', hand('10h Jh Qh Kh'), R);
  assert.equal(extendMeld(run, c('Ah'), R).cards.length, 5);
  assert.equal(extendMeld(run, c('9h'), R).start, 9);
  assert.equal(extendMeld(run, c('9s'), R), null);
  assert.equal(extendMeld(run, c('*'), R, 'start').start, 9);
  assert.equal(extendMeld(extendMeld(run, c('Ah'), NO_WRAP), c('2h'), NO_WRAP), null);
  assert.equal(extendMeld(extendMeld(run, c('Ah'), R), c('2h'), R).cards.length, 6, 'da la vuelta');
  const low = analyze('escala', hand('Ah 2h 3h 4h'), R);
  assert.equal(extendMeld(low, c('Kh'), NO_WRAP), null);
  const trio = analyze('trio', hand('5h 5s *'), R);
  assert.ok(extendMeld(trio, c('5c'), R));
  assert.equal(extendMeld(trio, c('*'), R), null, 'un comodín por combinación');
});

test('el solucionador mide cuántas cartas faltan', () => {
  assert.equal(solve(hand('5h 5s 5c 9h 9s 9c 2d'), ['trio', 'trio'], R).cost, 0);
  assert.equal(solve(hand('5h 5s 9h 9s 2d'), ['trio', 'trio'], R).cost, 2);
  assert.equal(solve(hand('5h 5s 9h 9s * *'), ['trio', 'trio'], R).cost, 0);
  // El 6h debe ir al trío y un comodín ocupar su lugar en la escala.
  assert.equal(solve(hand('5h 6h 7h 8h 6s * *'), ['trio', 'escala'], R).cost, 0);
});

test('puntaje', () => {
  assert.deepEqual(hand('2h 10h Kh Ah *').map(cardPoints), [2, 10, 10, 20, 30]);
});

test('el motor rechaza jugadas fuera de turno o de fase', () => {
  const g = Game.create({ players: [{}, {}], rounds: ['2t'], seed: 1 });
  const p = g.state.turn;
  const card = g.state.hands[p][0].id;
  assert.ok(!g.dispatch(1 - p, { type: 'drawStock' }).ok);
  assert.ok(!g.dispatch(p, { type: 'discard', card }).ok);
  assert.ok(g.dispatch(p, { type: 'drawStock' }).ok);
  assert.ok(!g.dispatch(p, { type: 'drawStock' }).ok);
  assert.ok(!g.dispatch(p, { type: 'layOff', card, meld: 1 }).ok);
  assert.ok(!g.dispatch(p, { type: 'layDown', groups: [[card, card, card], [card]] }).ok);
  assert.ok(g.dispatch(p, { type: 'discard', card }).ok);
  assert.equal(g.state.turn, 1 - p);
});

test('la vista de la CPU no revela manos ajenas ni el mazo', () => {
  const g = Game.create({ players: [{}, {}, {}], rounds: ['2t'], seed: 3 });
  const json = JSON.stringify(g.view(0));
  for (const x of [...g.state.hands[1], ...g.state.hands[2], ...g.state.stock])
    assert.ok(!json.includes(`"id":${x.id},`), `se filtró la carta ${x.id}`);
});

test('partidas completas: siempre hay 108 cartas y todo lo de la mesa es válido', () => {
  const rounds = ROUNDS.map((r) => r.id);
  for (let seed = 0; seed < 40; seed++) {
    const levels = ['facil', 'normal', 'dificil', 'experto'].slice(0, 2 + (seed % 3));
    let downAt = -1;
    playGame({
      levels, rounds, seed,
      rules: { wrapRuns: seed % 4 > 0 },
      onStep({ state: s }, { events }) {
        const down = events.find((e) => e.type === 'laidDown');
        if (down) {
          const needs = getRound(s.rounds[s.roundIndex]).needs;
          assert.equal(down.cards.length, needs.reduce((n, t) => n + meldSize(t, s.rules), 0), 'nadie baja cartas de más');
          downAt = s.turnCount;
        }
        if (events.some((e) => e.type === 'laidOff')) assert.notEqual(downAt, s.turnCount, 'nadie agrega en el turno en que se baja');
        if (events.some((e) => e.type === 'dealt')) downAt = -1;
        const all = [...s.hands.flat(), ...s.stock, ...s.discard, ...s.melds.flatMap((m) => m.cards)];
        assert.equal(new Set(all.map((x) => x.id)).size, 108);
        assert.equal(all.length, 108);
        for (const m of s.melds) assert.ok(analyze(m.type, m.cards, s.rules).ok);
      },
    });
  }
});

test('una partida guardada continúa igual', () => {
  const g = Game.create({ players: [{}, {}], rounds: ['2t', '2e'], seed: 9 });
  const copy = Game.restore(JSON.parse(JSON.stringify(g.state)));
  for (const x of [g, copy]) x.dispatch(x.state.turn, { type: 'drawStock' });
  assert.deepEqual(copy.state, g.state);
});

test('las cartas sobrantes no entran en la bajada', () => {
  const h = hand('5h 5s 5c 5d 9h 9s 9c 2d');
  assert.equal(readyGroups(h, ['trio', 'trio'], R).flat().length, 6);
});

test('la persona comienza la primera ronda y después rota en orden de reloj', () => {
  for (const n of [2, 3, 4]) for (const seed of [1, 2, 3, 4, 5]) {
    const g = Game.create({ players: Array.from({ length: n }, () => ({})), rounds: ['2t', '1t1e', '2e', '3t', '2t1e'], seed });
    const starts = [g.state.turn];
    while (starts.length < 5) {
      g.state.phase = 'roundEnd';
      g.dispatch(0, { type: 'nextRound' });
      starts.push(g.state.turn);
    }
    assert.deepEqual(starts, [0, 1, 2, 3, 4].map((i) => i % n));
  }
});

test('el joker queda donde se pone: tríos libres y escalas en la punta elegida', () => {
  const show = (type, s, r = R) => tidy(type, hand(s), r).map((x) => (x.joker ? '*' : x.rank)).join(' ');
  for (const s of ['* 5h 5s', '5h * 5s', '5h 5s *']) assert.equal(analyze('trio', hand(s), R).cards.findIndex((x) => x.joker), s.split(' ').indexOf('*'));
  assert.equal(show('escala', '* 5h 6h 7h'), '* 5 6 7');
  assert.equal(show('escala', '5h 6h 7h *'), '5 6 7 *');
  assert.equal(show('escala', '5h * 6h 7h'), '* 5 6 7', 'a la punta más cercana');
  assert.equal(show('escala', '* 6h 5h'), '* 5 6', 'también sin terminar');
  assert.equal(show('escala', '* 5h 6h 8h'), '5 6 * 8', 'el hueco manda');
  assert.equal(show('escala', '* Ah 2h 3h'), '* 1 2 3');
  assert.equal(show('escala', '* Ah 2h 3h', NO_WRAP), '1 2 3 *', 'sin vuelta no hay nada antes del as');
  assert.equal(show('escala', 'Jh Qh Kh *'), '11 12 13 *');
  assert.equal(show('escala', 'Ah Kh Qh *'), '12 13 1 *');
  assert.equal(show('escala', 'Ah Kh Qh *', NO_WRAP), '* 12 13 1');
  const trio = analyze('trio', hand('5h 5s 5c'), R);
  assert.ok(extendMeld(trio, c('*'), R, 'start').cards[0].joker);
  // Lo que se ve al armar es lo que baja: ordenar otra vez no cambia nada.
  for (const s of ['* 5h 6h 7h', '5h 6h 7h *', '5h 6h * 8h', 'Kh Ah 2h *', '* Kh Ah 2h']) {
    const t = tidy('escala', hand(s), R);
    assert.deepEqual(analyze('escala', t, R).cards, t);
    assert.deepEqual(tidy('escala', t, R), t);
  }
});

test('las posiciones incluyen a todos y los empates comparten lugar', () => {
  assert.deepEqual(ranking([[40, 0, 25]], 3).map((x) => [x.player, x.place, x.total]), [[1, 1, 0], [2, 2, 25], [0, 3, 40]]);
  assert.deepEqual(ranking([[10, 5, 5, 30]], 4).map((x) => [x.player, x.place]), [[1, 1], [2, 1], [0, 3], [3, 4]]);
});

test('el joker ofrece sólo lugares que sirven, también a medio armar', () => {
  const at = (type, s, r = R) => jokerSpots(type, hand(s), r).at;
  assert.deepEqual(at('escala', '5h 6h 7h *'), [0, 3]);
  assert.deepEqual(at('escala', '5h 6h 8h *'), [2]);
  assert.deepEqual(at('escala', '5h 7h *'), [0, 1, 2], 'antes, entremedio o después');
  assert.deepEqual(at('escala', '5h 8h *'), [1]);
  assert.deepEqual(at('escala', 'Ah 2h 3h *', NO_WRAP), [3]);
  assert.deepEqual(at('escala', 'Qh Kh Ah *', NO_WRAP), [0]);
  assert.deepEqual(at('trio', '5h 5s *'), [0, 1, 2]);
  assert.deepEqual(at('sucia', '5h 6s *'), []);
  const fill = tidy('escala', hand('5h 7h *'), R, { fill: true });
  assert.ok(fill[1].joker, 'sin elegir lugar, tapa el hueco');
  assert.equal(jokerStands('escala', fill).rank, 6);
  assert.equal(jokerStands('escala', hand('Jh Qh Kh *')).rank, 1);
  assert.equal(jokerStands('escala', hand('* Ah 2h')).rank, 13);
  // Todo lugar ofrecido en una escala completa es una jugada válida y vale lo que dice.
  for (const s of ['5h 6h 7h *', 'Kh Ah 2h *', 'Jh Qh Kh *', '3h 5h 6h *']) for (const r of [R, NO_WRAP]) {
    const { row, at: places } = jokerSpots('escala', hand(s), r);
    for (const p of places) {
      const cards = row.toSpliced(p, 0, hand('*')[0]), res = analyze('escala', cards, r);
      assert.ok(res.ok, `${s} en ${p}`);
      assert.deepEqual(res.cards, cards);
      assert.equal(jokerStands('escala', cards).rank, (res.start + p - 1) % 13 + 1);
    }
  }
});

test('marca lo que calza en tríos y escalas, y nada más', () => {
  const melds = [analyze('trio', hand('9h 9s 9c'), R), analyze('escala', hand('5h 6h 7h *'), R)];
  const show = (s) => layOffCards(hand(s), melds, R).map((x) => (x.joker ? '*' : x.rank));
  assert.deepEqual(show('9d 4h 9h 8h Kd 2s'), [9, 4, 9], 'el 8 ya lo reemplaza el joker, que ocupa esa punta');
  assert.deepEqual(show('*'), ['*'], 'cabe en el trío, que no tiene joker');
  assert.deepEqual(layOffCards(hand('* 4h'), melds.slice(1), R).map((x) => x.rank), [4]);
  assert.deepEqual(layOffCards(hand('4h'), [], R), []);
});

test('torneo: 1 por ronda ganada, -1 por cada 100 puntos acumulados y desempate por menos puntos', () => {
  assert.deepEqual(cups([[0, 99, 100, 250]], 4), [1, 0, -1, -2]);
  assert.deepEqual(cups([[0, 60], [60, 0], [40, 45]], 2), [0, 0]); // 100 justos cuestan 1; 105 también
  const scores = [[0, 90, 30], [95, 0, 30], [0, 5, 30]]; // copas 2, 1 y 0; en cartas gana el tercero
  assert.deepEqual(ranking(scores, 3, 'torneo').map((x) => [x.player, x.cup, x.total, x.place]), [[0, 2, 95, 1], [1, 1, 95, 2], [2, 0, 90, 3]]);
  assert.deepEqual(ranking(scores, 3, 'invertido'), ranking(scores, 3, 'torneo'));
  assert.deepEqual(ranking(scores, 3, 'clasica').map((x) => [x.player, x.cup, x.place]), [[2, null, 1], [0, null, 2], [1, null, 2]]);
  assert.deepEqual(rank([{ total: 80, cup: 2 }, { total: 30, cup: 2 }, { total: 30, cup: 2 }, { total: 0, cup: -1 }]).map((x) => [x.total, x.place]), [[30, 1], [30, 1], [80, 3], [0, 4]]);
});

test('tour clásico: gana quien tiene menos puntos; si empatan, quien ganó más rondas, y si también ahí, comparten el lugar', () => {
  const places = (scores) => ranking(scores, 3, 'invertido', 'clasico').sort((a, b) => a.player - b.player).map((x) => x.place);
  assert.deepEqual(places([[0, 5, 90], [90, 5, 0], [0, 5, 90]]), [2, 1, 3], 'aunque otro haya ganado más rondas');
  assert.deepEqual(places([[0, 30, 90], [0, 30, 90], [60, 0, 0]]), [1, 2, 3], 'empate en el primer lugar: 60 y 60, con 2 rondas contra 1');
  assert.deepEqual(places([[30, 0, 90], [30, 0, 90], [0, 60, 0]]), [2, 1, 3]);
  assert.deepEqual(places([[30, 0, 0], [30, 0, 60], [0, 5, 0]]), [3, 1, 2], 'empate en el segundo lugar: 60 y 60, con 1 ronda contra 2');
  assert.deepEqual(places([[0, 40, 90], [40, 0, 90]]), [1, 1, 3], 'iguales en todo: comparten el primero');
  assert.deepEqual(places([[0, 40, 5], [40, 0, 5]]), [2, 2, 1], 'y el segundo');
  assert.deepEqual(places([[0, 0, 60], [30, 0, 0], [30, 60, 0]]), [3, 1, 1], 'tres con 60: dos rondas, dos y una');
  // Contra la regla escrita de otra manera, con puntajes que empatan seguido.
  const rng = createRng(8);
  for (let k = 0; k < 4000; k++) {
    const scores = Array.from({ length: 1 + Math.floor(rng() * 8) }, () => { const w = Math.floor(rng() * 4); return [0, 1, 2].map((p) => (p === w ? 0 : 10 * (1 + Math.floor(rng() * 3)))); });
    const key = [0, 1, 2].map((p) => 1000 * scores.reduce((n, r) => n + r[p], 0) - scores.filter((r) => r[p] === 0).length);
    assert.deepEqual(places(scores), key.map((x) => 1 + key.filter((y) => y < x).length));
  }
});

test('el formato se elige en todos los modos, y sin elegir es el de cada uno', () => {
  const make = (scoring, tally) => Game.create({ players: [{}, {}, {}], rounds: ['2t'], seed: 3, scoring, tally }), scores = [[0, 90, 30], [95, 0, 30], [0, 5, 30]];
  for (const id of ['clasica', 'torneo']) { assert.equal(make(id).state.tally, id === 'clasica' ? 'clasico' : 'copa'); for (const t of ['copa', 'clasico']) { const g = make(id, t); assert.equal(g.state.tally, t); assert.equal(g.ranking[0].cup !== null, t === 'copa'); assert.equal(Game.restore(JSON.parse(JSON.stringify(g.state))).state.tally, t); } }
  for (const tally of ['copa', 'clasico']) assert.equal(Game.create({ players: [{}, {}], rounds: ['2t'], seed: 3, scoring: 'eliminatoria', tally }).state.tally, tally);
  assert.deepEqual([tallyOf({ scoring: 'clasica' }), tallyOf({ scoring: 'torneo' }), tallyOf({ scoring: 'invertido' }), tallyOf({}), tourTally({}), tourTally({ tally: 'clasico' })], ['clasico', 'copa', 'copa', 'clasico', 'copa', 'clasico']);
  assert.deepEqual(ranking(scores, 3, 'clasica', 'copa'), ranking(scores, 3, 'torneo'), 'Moderna se cuenta igual en cualquier modo');
  assert.deepEqual([undefined, 'x', 'toString', 'copa', 'clasico'].map((t) => make('invertido', t).state.tally), ['copa', 'copa', 'copa', 'copa', 'clasico']);
  assert.deepEqual(ranking(scores, 3, 'clasica', 'clasico'), ranking(scores, 3, 'clasica'), 'fuera del tour no se desempata por rondas');
  const old = { ...make('invertido').state, scores }; delete old.tally;
  assert.deepEqual(tableOf(old), ranking(scores, 3, 'torneo'), 'una fecha guardada antes de poder elegir sigue siendo Moderna');
  assert.match(ruleOf(old), /^\+1 por ronda/);
  assert.match(ruleOf({ ...old, tally: 'clasico' }), /menos puntos.*más rondas/);
  assert.equal(ruleOf({ ...old, scoring: 'clasica' }), 'Gana quien termina con menos puntos.');
});

test('una partida guarda su puntuación; las antiguas y las desconocidas son clásicas', () => {
  const make = (scoring) => Game.create({ players: [{}, {}], rounds: ['2t'], seed: 3, scoring });
  for (const id of ['torneo', 'invertido']) assert.equal(make(id).state.scoring, id);
  for (const odd of [undefined, 'toString', 'x']) assert.equal(make(odd).state.scoring, 'clasica');
  const old = make('clasica').state;
  delete old.scoring;
  old.scores.push([120, 0]);
  const g = Game.restore(JSON.parse(JSON.stringify(old)));
  assert.deepEqual([g.winners, g.places, g.ranking[0].cup], [[1], [2, 1], null]);
});
