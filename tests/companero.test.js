// La inteligencia de a dos (js/pairs/ai): que cada CPU juegue para su pareja, que no haga tonterías a la vista y que no quede nada pegado en la CPU de siempre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { Cpu } from '../js/ai/cpu.js';
import { fits } from '../js/ai/layoff.js';
import { LEVELS } from '../js/ai/levels.js';
import { STYLES } from '../js/ai/styles.js';
import { costOf, tally } from '../js/engine/cost.js';
import { Game } from '../js/engine/game.js';
import { createRng } from '../js/engine/rng.js';
import { DEFAULT_RULES, GAME_ROUNDS } from '../js/engine/rules.js';
import { playWith, ready } from '../js/pairs/ai/index.js';
import { TEAMWORK, levelOf } from '../js/pairs/ai/levels.js';
import { mateOf } from '../js/pairs/teams.js';

const IDS = Object.keys(LEVELS), STYLE_IDS = Object.keys(STYLES);
const C = (rank, suit, id) => ({ id, rank, suit, joker: false }), J = (id) => ({ id, rank: 0, suit: -1, joker: true });
const trio = (id, rank) => ({ id, type: 'trio', owner: 1, rank, cards: [0, 1, 2].map((s) => C(rank, s, 900 + rank * 4 + s)) });
/** Lo que ve quien juega, en el puesto 0. mate y next: cuántas cartas tienen su pareja y el rival que sigue, y si se bajaron. */
const table = ({ hand, needs = ['trio', 'trio'], melds = [], down = false, mate = {}, next = {} }) => ({
  me: 0, hand, players: [{ count: hand.length, down }, { count: 12, down: false, ...next }, { count: 12, down: false, ...mate }, { count: 12, down: false }], turn: 0, phase: 'play', duel: false,
  needs, rules: DEFAULT_RULES, melds, discardTop: null, stockCount: 50, history: [{ type: 'discard', player: -1, card: C(13, 3, 800) }], down, canLayOff: down,
});

/** Partidas completas de cuatro CPU; la del puesto 2 juega como si su pareja fuera una persona. watch(jugador, vista, mano de su pareja, acción). */
function games(level, n, watch) {
  for (let seed = 1; seed <= n; seed++) {
    const rng = createRng(seed), styles = [0, 1, 2, 3].map((i) => STYLE_IDS[(seed * 3 + i) % STYLE_IDS.length]), g = Game.create({ players: styles.map((name) => ({ name, cpu: true, level })), rounds: [...GAME_ROUNDS], scoring: 'torneo', starter: seed % 4, seed }), cpus = styles.map((s) => new Cpu(level, rng, s));
    while (g.state.phase !== 'gameEnd') {
      const { phase, turn, hands } = g.state;
      if (phase === 'roundEnd') { g.dispatch(0, { type: 'nextRound' }); continue; }
      const cpu = cpus[turn], view = g.view(turn), mate = hands[mateOf(turn)], hooks = [cpu.regret, cpu.favor], action = playWith(cpu, view, mate, { person: turn === 2 });
      assert.deepEqual([cpu.regret, cpu.favor], hooks);
      assert.ok(!('known' in view), 'la vista de la mesa no se toca');
      watch(turn, view, mate, action);
      const res = g.dispatch(turn, action);
      assert.ok(res.ok, res.error);
    }
  }
}

test('todos los niveles están, y quien juega con una persona se descuida menos que quien juega con otra CPU', () => {
  assert.deepEqual(Object.keys(TEAMWORK), IDS);
  for (const id of IDS) {
    const beside = { careful: 0, ...LEVELS[id], ...levelOf(id, true).skill }, pair = { careful: 0, ...LEVELS[id], ...levelOf(id, false).skill };
    assert.ok(beside.missTake <= pair.missTake && beside.mistake <= pair.mistake && beside.careful >= pair.careful, id);
    assert.ok(pair.missTake <= LEVELS[id].missTake && pair.mistake <= LEVELS[id].mistake, `${id}: en pareja nunca juega peor`);
  }
});

test('la pareja de una persona no rompe lo que ya tiene junto: ella le está viendo las cartas', () => {
  for (const level of ['facil', 'normal']) {
    const broke = [0, 0], turns = [0, 0];
    games(level, 25, (p, view, mate, a) => {
      if (a.type !== 'discard' || view.down) return;
      const lacks = (cards) => costOf(tally(cards), view.needs, view.rules), side = p === 2 ? 0 : 1;
      turns[side]++;
      if (lacks(view.hand.filter((c) => c.id !== a.card)) > lacks(view.hand)) broke[side]++;
    });
    assert.ok(broke[0] / turns[0] < .02, `${level}: rompió ${broke[0]} de ${turns[0]}`);
    assert.ok(broke[1] / turns[1] > broke[0] / turns[0], `${level}: los rivales sí se equivocan a veces`);
  }
});

test('nadie le regala el cierre al rival que sigue, si tiene otra que botar', () => {
  for (const level of IDS) games(level, level === 'facil' || level === 'normal' ? 12 : 4, (p, view, mate, a) => {
    const next = view.players[(p + 1) % 4];
    if (a.type !== 'discard' || !next.down || next.count > 2 || !fits(view.hand.find((c) => c.id === a.card), view)) return;
    assert.ok(!view.hand.some((c) => !c.joker && !fits(c, view)), `${level}: botó una que calza y tenía otra`);
  });
});

test('ya bajada, se guarda la carta que podrá agregar a lo que su pareja está por bajar', () => {
  // A la pareja le falta una para dos tríos: de reyes y de cuatros. El rey suelto pesa más, pero ahí va a calzar.
  const mate = [C(13, 0, 1), C(13, 1, 2), C(13, 2, 3), C(4, 0, 4), C(4, 1, 5), C(9, 2, 6), C(7, 3, 7)], hand = [C(13, 3, 20), C(8, 2, 21)], view = table({ hand, down: true, melds: [trio(1, 2)] });
  for (const level of ['normal', 'dificil', 'experto']) assert.equal(playWith(new Cpu(level, () => .99), view, mate).card, 21, level);
  assert.equal(playWith(new Cpu('facil', () => .99), view, mate).card, 20, 'Fácil no mira tan lejos');
  assert.equal(new Cpu('normal', () => .99).next(view).card, 20, 'por su cuenta soltaría el rey');
  // Si a la pareja le falta mucho, no vale la pena.
  const far = [C(1, 0, 1), C(3, 1, 2), C(5, 2, 3), C(7, 3, 4), C(9, 0, 5), C(11, 1, 6), C(13, 2, 7)];
  assert.equal(playWith(new Cpu('normal', () => .99), view, far).card, 20);
});

test('se baja con lo que le sirve a su pareja, y es lo mismo que le pregunta', () => {
  // Puede bajarse con dos de estos tres tríos. A su pareja, ya bajada, le queda un seis.
  const hand = [...[0, 1, 2].map((s) => C(10, s, s + 1)), ...[0, 1, 2].map((s) => C(6, s, s + 11)), ...[0, 1, 2].map((s) => C(7, s, s + 21)), C(2, 3, 30)], mate = [C(6, 3, 50), C(12, 3, 51)];
  const view = table({ hand, melds: [trio(1, 3)], mate: { count: 2, down: true } });
  for (const level of ['normal', 'dificil', 'experto']) {
    const cpu = new Cpu(level, () => .99), asked = ready(cpu, view, mate).groups.map((g) => g.map((c) => c.id)), { type, groups } = playWith(cpu, view, mate, { told: true, person: true });
    assert.equal(type, 'layDown');
    assert.deepEqual(groups, asked);
    assert.ok(groups.flat().includes(11), `${level}: baja los seises`);
  }
});

test('el comodín va en la punta que no le tapa el lugar a su pareja', () => {
  const run = { id: 1, type: 'escala', owner: 1, suit: 0, start: 4, cards: [4, 5, 6, 7].map((r) => C(r, 0, 60 + r)) }, view = table({ hand: [J(40), C(12, 2, 41), C(1, 3, 42)], needs: ['trio', 'escala'], down: true, melds: [run], mate: { count: 2, down: true } });
  const side = (mate) => { const a = playWith(new Cpu('experto', () => .99), view, mate); assert.equal(a.type, 'layOff'); return a.side ?? 'end'; };
  assert.equal(side([C(8, 0, 50), C(10, 1, 51)]), 'start', 'su pareja tiene el ocho');
  assert.equal(side([C(3, 0, 50), C(10, 1, 51)]), 'end', 'su pareja tiene el tres');
});

test('se entiende por partes, sin pantalla ni red, y la CPU de siempre no la conoce', () => {
  const read = (dir) => readdirSync(dir).map((f) => [f, readFileSync(`${dir}/${f}`, 'utf8')]);
  for (const [f, text] of read('js/pairs/ai')) assert.deepEqual([...text.matchAll(/from '([^']+)'/g)].map((m) => m[1]).filter((x) => !/^(\.\/|\.\.\/teams\.js|\.\.\/\.\.\/(ai|engine)\/)/.test(x)), [], f);
  for (const [f, text] of read('js/ai')) assert.ok(!/pairs|pareja|compañer/i.test(text), f);
});
