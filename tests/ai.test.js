// Cómo piensan los rivales: que cada parte haga lo suyo, sin trampas y sin fijarse en quién es la persona.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeck } from '../js/engine/cards.js';
import { createRng, shuffle } from '../js/engine/rng.js';
import { costOf, tally } from '../js/engine/cost.js';
import { solve } from '../js/engine/solver.js';
import { analyze } from '../js/engine/melds.js';
import { DEFAULT_RULES as R, ROUNDS, FULL_GAME } from '../js/engine/rules.js';
import { Game } from '../js/engine/game.js';
import { CHARACTERS } from '../js/app/characters.js';
import { Cpu } from '../js/ai/cpu.js';
import { LEVELS } from '../js/ai/levels.js';
import { STYLES, PLAYS_LIKE, getStyle } from '../js/ai/styles.js';
import { bestLayOffs } from '../js/ai/layoff.js';
import { hazard, wanted } from '../js/ai/reader.js';
import { chanceItHelps, trail } from '../js/ai/clues.js';
import { unseen } from '../js/ai/memory.js';
import { playGame } from './simulate.js';

const deck = createDeck(), jokers = deck.filter((c) => c.joker);
/** '5h' → esa carta; repetirla usa la segunda copia. '*' es un comodín. */
function hand(text) {
  const used = new Set();
  return text.split(' ').map((t) => {
    const rank = { A: 1, J: 11, Q: 12, K: 13 }[t.slice(0, -1)] ?? +t.slice(0, -1), suit = 'shcd'.indexOf(t.at(-1));
    const card = deck.find((c) => !used.has(c.id) && (t === '*' ? c.joker : c.rank === rank && c.suit === suit));
    used.add(card.id);
    return card;
  });
}
const meld = (type, text, id) => ({ ...analyze(type, hand(text), R), id, owner: 1 });
const view = (cards, over = {}) => ({
  me: 0, hand: hand(cards), players: [{ count: 13, down: false }, { count: 12, down: false }, { count: 12, down: false }], turn: 0, phase: 'play',
  needs: ['trio', 'trio'], rules: R, melds: [], discardTop: null, stockCount: 60, history: [{ type: 'discard', player: -1, card: deck[50] }], down: false, canLayOff: false, ...over,
});
const steady = () => .99; // sin descuidos
const down = (count) => ({ count, down: true }), up = { count: 12, down: false };

test('el cálculo rápido da lo mismo que el completo', () => {
  const rng = createRng(77);
  for (let i = 0; i < 4000; i++) {
    const { needs, id } = ROUNDS[i % ROUNDS.length];
    const cards = [...new Set([...(i % 3 ? [] : jokers.slice(0, 1 + (i % 4))), ...shuffle(deck, rng).slice(0, 6 + (i % 9))])];
    const cost = solve(cards, needs, R).cost, count = tally(cards);
    assert.equal(costOf(count, needs, R), cost, id);
    assert.equal(costOf(count, needs, R, cost), cost);
  }
});

test('Experto se guarda la jugada mientras nadie se baja, y se baja apenas otro abre', () => {
  const ready = '5s 5h 5c 9s 9h 9c 2d 3h 7s 8d Js Qd Kc';
  const cpu = new Cpu('experto', steady);
  assert.equal(cpu.next(view(ready)).type, 'discard', 'espera');
  assert.equal(cpu.next(view(ready, { players: [{ count: 13, down: false }, down(6), up] })).type, 'layDown', 'otro abrió');
  const bored = new Cpu('experto', steady);
  let turns = 0;
  while (bored.next(view(ready)).type === 'discard') assert.ok(++turns < 5, 'no espera para siempre');
  assert.equal(turns, 4);
  assert.equal(new Cpu('experto', steady).next(view(ready, { players: [{ count: 13, down: false }, { count: 3, down: false }, up] })).type, 'layDown', 'rival cerca de cerrar');
  assert.equal(new Cpu('normal', steady).next(view(ready)).type, 'layDown', 'Normal se baja altiro');
  assert.equal(new Cpu('experto', steady, 'ruby').next(view(ready)).type, 'layDown', 'Ruby no aguanta');
});

test('sólo le importa lo que junta el siguiente, y no se lo da', () => {
  const [five] = hand('5h'), history = [{ type: 'discard', player: -1, card: deck[50] }, { type: 'take', player: 1, card: five }];
  const v = view('5s Kd 2c 2h 9s 9d', { history });
  assert.ok(wanted(hand('5s')[0], v) > 0);
  assert.equal(wanted(hand('5s')[0], view('5s', { history: [history[0], { ...history[1], player: 2 }] })), 0, 'el que juega después no puede tomarla');
  // Un 5 suelto y un 4 suelto: sin saber nada bota el 5, que pesa más; si el siguiente junta cincos, no.
  const loose = '2c 2h 9s 9d 9c 5s 4h';
  const thrown = (h) => deck[new Cpu('experto', steady, 'vincent').next(view(loose, { history: h })).card].rank;
  assert.equal(thrown([history[0]]), 5);
  assert.equal(thrown(history), 4);
});

test('mide el peligro: sube cuando a alguien ya bajado le queda poco', () => {
  const seats = (...others) => hazard(view('5s', { players: [up, ...others] }));
  assert.ok(seats(down(1), up) > .3);
  assert.ok(seats(down(1), down(1)) > seats(down(1), up));
  assert.ok(seats(down(5), up) < .1);
  assert.ok(seats(up, up) < .05);
});

test('Experto cambia de plan: con el cierre encima suelta lo que pesa aunque rompa su juego', () => {
  const cards = 'Ks Kh Qs Qh 2c 3d 4h 6s 7c Ad 8s 5d 3s';
  const calm = new Cpu('experto', steady), tense = new Cpu('experto', steady);
  const needs = ['trio', 'trio', 'trio'];
  assert.notEqual(deck[calm.next(view(cards, { needs })).card].rank, 13);
  const play = tense.next(view(cards, { needs, players: [{ count: 13, down: false }, down(1), down(1)], melds: [meld('trio', '9s 9h 9c', 1)] }));
  assert.ok([1, 12, 13].includes(deck[play.card].rank), 'bota una carta pesada');
});

test('no le regala el cierre al siguiente', () => {
  const v = view('10s 9d', { needs: ['trio', 'trio'], down: true, canLayOff: false, melds: [meld('trio', '10h 10c 10d', 1)], players: [{ count: 2, down: true }, down(1), up] });
  assert.equal(deck[new Cpu('experto', steady).next(v).card].rank, 9);
});

test('encadena cartas en la mesa y usa el comodín de puente', () => {
  const table = view('5s', { needs: ['escala', 'escala'], melds: [meld('escala', '4h 5h 6h 7h', 1)] });
  assert.equal(bestLayOffs(hand('9h 8h Ks'), table).cards, 2);
  assert.equal(bestLayOffs(hand('9h * 2c'), table).cards, 2);
  // El 8 va en el trío o en la escala: en la escala además entra el 9.
  const both = { ...table, melds: [meld('trio', '8s 8c 8d', 1), meld('escala', '4h 5h 6h 7h', 2)] };
  assert.equal(bestLayOffs(hand('8h 9h'), both).cards, 2);
  assert.equal(bestLayOffs(hand('8h'), both).moves[0].meld, 1, 'si da lo mismo, no abre lugares nuevos');
});

test('trata igual a todos los asientos: no sabe cuál es la persona', () => {
  let checked = 0;
  const game = Game.create({ players: Array(3).fill({}), rounds: ['2t', '2e', '1t2e'], seed: 12 }), s = game.state;
  const cpus = [0, 1, 2].map(() => new Cpu('experto', steady, 'vincent'));
  while (s.phase !== 'gameEnd') {
    if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); continue; }
    const p = s.turn, v = game.view(p), turn = (i) => (i < 0 ? i : (i + 1) % 3);
    const moved = { ...v, me: turn(p), turn: turn(p), players: v.players.map((_, i) => v.players[(i + 2) % 3]), history: v.history.map((h) => (h.type === 'reshuffle' ? h : { ...h, player: turn(h.player) })) };
    const twin = Object.assign(new Cpu('experto', steady, 'vincent'), structuredClone({ blind: cpus[p].blind, memo: cpus[p].memo }));
    const move = cpus[p].next(v);
    assert.deepEqual(twin.next(moved), move);
    assert.ok(game.dispatch(p, move).ok);
    checked++;
  }
  assert.ok(checked > 100);
});

test('cada personaje tiene su estilo y ninguna mesa se queda pegada', () => {
  const like = (id) => PLAYS_LIKE[id] ?? id;
  for (const style of Object.keys(STYLES)) assert.equal(CHARACTERS.filter((c) => like(c.id) === style).length, 3, `tres personajes juegan como ${style}`);
  for (const c of CHARACTERS) assert.deepEqual(getStyle(c.id), getStyle(like(c.id)));
  for (const level of Object.keys(LEVELS))
    for (const id of Object.keys(STYLES)) {
      const { info } = playGame({ levels: Array(3).fill(level), styles: Array(3).fill(id), rounds: FULL_GAME, seed: 5,
        onStep: (g) => assert.ok(g.state.turnCount < 1500, `${id} ${level}: ronda eterna`) });
      assert.equal(info.turns.length, FULL_GAME.length);
    }
});

test('los niveles siguen ordenados', () => {
  const rounds = FULL_GAME.slice(0, 9), ids = Object.keys(LEVELS);
  for (let i = 1; i < ids.length; i++) {
    let edge = 0;
    const games = ids[i] === 'experto' ? 120 : 40; // los dos de arriba están más parejos: hace falta más muestra
    for (let g = 0; g < games; g++) {
      const t = playGame({ levels: [0, 1, 2, 3].map((p) => ids[(p + g) % 2 ? i : i - 1]), rounds, seed: 100 + (g >> 1) }).game.totals;
      edge += t.reduce((n, x, p) => n + ((p + g) % 2 ? x : -x), 0);
    }
    assert.ok(edge < 0, `${ids[i]} juega mejor que ${ids[i - 1]}`);
  }
});

test('en la escala sucia bota el joker que sobra y no devuelve la carta que tomó', () => {
  const needs = ['sucia'], [ace] = hand('Ad');
  const cpu = new Cpu('experto', steady, 'winston');
  assert.equal(cpu.next(view('9d * Qc Ks 3s 6c 10c 8s 5h 4c * Jd', { needs, phase: 'draw', discardTop: ace })).type, 'drawDiscard');
  assert.ok(deck[cpu.next(view('9d * Qc Ks 3s 6c 10c 8s 5h 4c * Jd Ad', { needs })).card].joker);
  assert.equal(new Cpu('experto', steady).next(view('9d Qc Ks 3s 6c 10c 8s 5h 4c * Jd', { needs, phase: 'draw', discardTop: jokers[3] })).type, 'drawStock', 'otro joker no le sirve');
});

test('Difícil y Experto no hacen tonterías a la vista', () => {
  const ids = Object.keys(STYLES);
  for (const level of ['dificil', 'experto']) for (let g = 0; g < 18; g++) {
    const n = 2 + (g % 3), rng = createRng(900 + g), game = Game.create({ players: Array(n).fill({}), rounds: FULL_GAME, seed: 900 + g }), s = game.state;
    const cpus = Array.from({ length: n }, (_, i) => new Cpu(level, rng, ids[(g + i) % 6]));
    while (s.phase !== 'gameEnd') {
      if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); continue; }
      assert.ok(s.turnCount < 1500, 'ronda eterna');
      const p = s.turn, v = game.view(p), a = cpus[p].next(v), fitsTable = (c) => bestLayOffs([c], v).cards > 0;
      if (a.type === 'drawStock' && v.canLayOff && v.discardTop) assert.ok(!fitsTable(v.discardTop), `${level}: deja en el pozo una carta que calza`);
      if (a.type === 'discard') {
        const card = v.hand.find((c) => c.id === a.card), next = v.players[(p + 1) % n];
        if (v.canLayOff) assert.ok(!v.hand.some(fitsTable), `${level}: olvida agregar una carta`);
        if (!v.down && solve(v.hand, v.needs, R).cost === 0) {
          assert.ok(!v.players.some((x) => x.down), `${level}: tiene todo, otro ya se bajó y sigue esperando`);
          assert.equal(solve(v.hand.filter((c) => c !== card), v.needs, R).cost, 0, `${level}: desarma su juego listo`);
        }
        if (v.down && next.down && next.count === 1 && !v.hand.every(fitsTable)) assert.ok(!fitsTable(card), `${level}: regala el cierre`);
      }
      assert.ok(game.dispatch(p, a).ok);
    }
  }
});

test('lee la mesa: sube lo que el siguiente recoge y baja lo que bota o deja pasar', () => {
  const [k1, k2, seven, nine] = hand('Ks Kh 7c 9d'), other = hand('2s')[0];
  const base = [{ type: 'discard', player: -1, card: other }];
  const chance = (history, card, needs = ['trio', 'trio', 'trio']) => {
    const v = view('Kd 7d 9s 4c 5h 6s 8c Jh Qc 2d 3c As', { needs, history });
    return chanceItHelps(card, v, unseen(v, Infinity).left, trail(v));
  };
  const king = hand('Kd')[0], sevenD = hand('7d')[0], nineS = hand('9s')[0], plain = chance(base, king);
  assert.ok(chance([...base, { type: 'take', player: 0, card: other }, { type: 'discard', player: 0, card: k1 }, { type: 'take', player: 1, card: k1 }, { type: 'discard', player: 1, card: other }], king) > plain + .05, 'recogió un rey');
  assert.ok(chance([...base, { type: 'discard', player: 1, card: seven }], sevenD) < chance(base, sevenD), 'botó un siete');
  assert.ok(chance([...base, { type: 'discard', player: 0, card: nine }, { type: 'discard', player: 1, card: other }], nineS) < chance(base, nineS), 'dejó pasar un nueve');
  // Cada nivel recuerda distinto, y nunca recibe la mano de nadie.
  assert.ok(LEVELS.dificil.recalls > 0 && LEVELS.experto.recalls > LEVELS.dificil.recalls && !LEVELS.normal.recalls && !LEVELS.facil.recalls);
  const long = Array.from({ length: 24 }, (_, i) => ({ type: 'discard', player: i % 3, card: deck[i] }));
  assert.equal(trail(view('Kd', { history: long }), 5).dropped.length, 5);
  assert.equal(trail(view('Kd', { history: long })).dropped.length, 8);
});
