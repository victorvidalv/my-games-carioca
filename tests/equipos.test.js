// Jugar por equipos en el multijugador: cómo se sientan, cómo se cuenta, y que nada de eso toque las partidas de siempre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { TIMES } from '../server/rooms/room.js';
import { arranged } from '../js/pairs/arranged.js';
import { inTeams, lineUp, mateOf, mates, ruleOf, sidesOf } from '../js/pairs/teams.js';
import { cleanSetup } from '../js/modes/online/protocol.js';
import { MODE, RIVALS } from '../js/modes/online/cast.js';
import { Cpu } from '../js/ai/cpu.js';
import { getCharacter } from '../js/people/characters.js';
import { createRng } from '../js/engine/rng.js';
import { DEFAULT_RULES, GAME_ROUNDS } from '../js/engine/rules.js';
import { Game } from '../js/engine/game.js';
import { fits } from '../js/ai/layoff.js';
import { cups } from '../js/engine/scoring.js';
import { playWith, ready } from '../js/pairs/ai/index.js';
import { costOf, tally } from '../js/engine/cost.js';
import { finish, table } from './sala-sin-red.js';

const NEW = { can: ['teams'] }, NAMES = ['Ana', 'Leo', 'Eva'], TWO = { table: 4, teams: true };
/** Las personas sentadas y la mesa por equipos. mate: con quién juega Ana, como lo pide su juego. */
function seated(seed, n, setup = {}, saved = null) {
  const t = table(seed, saved), people = NAMES.slice(0, n).map((name, i) => t.person('abc'[i], name, NEW));
  for (const p of people) assert.equal(p.enter(), null);
  if (!saved) assert.equal(people[0].server.setup('a', { ...TWO, ...setup }), null);
  return { t, people, room: people[0].server };
}
const teamsOf = (room) => [[0, 2], [1, 3]].map((side) => side.map((i) => (room.s.players[i].cpu ? 'CPU' : room.s.players[i].name)).sort().join('+')).sort();

test('los turnos se intercalan siempre: quien abrió la sala y su compañero, frente a frente', () => {
  for (const people of [2, 3]) for (let host = 0; host < people; host++) for (const mate of [null, ...Array(people).keys()].filter((x) => x !== host)) {
    const line = lineUp(people, host, mate);
    assert.deepEqual([...line].sort(), [0, 1, 2, 3]);
    assert.equal(line[0], host);
    if (mate === null) assert.ok(line[2] >= people, 'una CPU'); else assert.equal(line[2], mate);
  }
  for (let i = 0; i < 4; i++) { assert.ok(mates(i, mateOf(i)) && mates(i, i)); assert.ok(!mates(i, (i + 1) % 4) && !mates(i, (i + 3) % 4), 'antes y después juega un rival'); }
  assert.ok(!mates(-1, 1) && !mates(undefined, 0) && !mates(null, 0));
});

test('los puntos de los dos se juntan: menos puntos en Clásico; en Copa, una por ronda ganada y una menos cada 100 entre los dos', () => {
  const scores = [[0, 40, 60, 30], [20, 0, 45, 50], [70, 15, 0, 90]], of = (scoring, upTo) => sidesOf({ scores, scoring }, upTo);
  assert.deepEqual(of('clasica'), [{ players: [0, 2], total: 195, cup: null, place: 1 }, { players: [1, 3], total: 225, cup: null, place: 2 }]);
  assert.deepEqual(of('torneo'), [{ players: [0, 2], total: 195, cup: 1, place: 1 }, { players: [1, 3], total: 225, cup: -1, place: 2 }]);
  assert.deepEqual(of('torneo', 2).map((x) => [x.players[0], x.total, x.cup]), [[1, 120, 0], [0, 125, 0]], 'con las mismas copas, menos puntos');
  const near = [[60, 0, 60, 0]];
  assert.deepEqual([cups(near, 4)[0] + cups(near, 4)[2], sidesOf({ scores: near, scoring: 'torneo' }).at(-1).cup], [0, -1], 'los puntos se juntan antes de contar los cientos');
  assert.deepEqual(sidesOf({ scores: [[0, 10, 20, 10]], scoring: 'clasica' }).map((x) => x.place), [1, 1], 'empate');
  assert.deepEqual(sidesOf({ scores: [[5, 10, 20, 15]], scoring: 'torneo' }).map((x) => x.cup), [0, 0], 'nadie cerró: nadie suma');
  assert.deepEqual(sidesOf({ scores: [], scoring: 'torneo' }).map((x) => [x.total, x.cup, x.place]), [[0, 0, 1], [0, 0, 1]]);
  for (const scoring of ['clasica', 'torneo']) assert.match(ruleOf({ scoring }), /equipo/);
});

test('sólo en la mesa de cuatro, y lo que venga mal queda como estaba', () => {
  const now = cleanSetup(null, {}, RIVALS), set = (patch, from = now) => cleanSetup(from, patch, RIVALS);
  assert.equal(now.teams, false);
  assert.ok(inTeams(set(TWO)) && !inTeams(set({ teams: true })) && !inTeams(set({ table: 4 })));
  assert.ok(inTeams(set({ table: 4 }, set({ table: 3 }, set(TWO)))), 'se recuerda al volver a la mesa de cuatro');
  for (const teams of ['true', 1, null, [], {}]) assert.equal(set({ teams }, set(TWO)).teams, true);
});

test('las tres formas de armar los equipos, con partidas completas y alguien que se corta a la mitad', () => {
  const cases = [[2, null, ['Ana+Leo', 'CPU+CPU']], [2, 'cpu', ['Ana+CPU', 'CPU+Leo']], [3, 1, ['Ana+Leo', 'CPU+Eva']], [3, 2, ['Ana+Eva', 'CPU+Leo']], [3, 'cpu', ['Ana+CPU', 'Eva+Leo']]];
  for (const [k, [n, mate, expected]] of cases.entries()) for (const scoring of ['clasica', 'torneo']) {
    const { t, people, room } = seated(100 + k, n, { scoring, ...(mate !== null && { mate }) }), seat = Object.fromEntries(people.map((p) => [p.id, p]));
    // Antes de empezar todos ven los mismos equipos, cada uno desde su lado.
    for (const p of people) {
      const { line, seats, setup } = p.room, who = (x) => (typeof x === 'number' ? seats[x].name : setup[x]);
      assert.equal(line[0], 0);
      assert.deepEqual(line.map(who).sort(), [...NAMES.slice(0, n), ...[setup.rival, setup.second].slice(0, 4 - n)].sort());
    }
    assert.equal(room.start('a'), null);
    assert.deepEqual(teamsOf(room).map((x) => x.split('+').sort().join('+')).sort(), expected.map((x) => x.split('+').sort().join('+')).sort());
    for (const p of people) {
      assert.equal(p.play.teams, true);
      assert.equal(p.room.line, undefined);
      assert.equal(p.s.players[0].name, p.who.name);
      p.room.seats.forEach((x, i) => { if (x) assert.equal(x.name, p.s.players[i].name, 'la sala y la mesa nombran igual cada puesto'); });
    }
    const gone = people.at(-1), rest = people.filter((p) => p !== gone);
    for (let i = 0; i < 9000 && room.s.roundIndex < 2; i++) if (!people.some((p) => p.turn())) t.clock.run(500);
    room.away(gone.id);
    t.clock.run(TIMES.grace + 1000);
    for (let i = 0; i < 9000 && room.s.roundIndex < 4; i++) if (!rest.some((p) => p.turn())) t.clock.run(500);
    const where = seat.a.s.players.findIndex((x) => x.name === gone.who.name);
    assert.ok(seat.a.room.seats[where].pilot, 'el piloto juega en el puesto de quien se cortó');
    // El servidor se reinicia y todos vuelven a su puesto y a su equipo.
    t.hall.flush();
    const again = table(200 + k, t.disk.room), back = people.map((p) => again.person(p.id, p.who.name, NEW));
    for (const p of back) assert.equal(p.enter(), null);
    const mine = back[0].server;
    assert.deepEqual(mine.s.players, room.s.players);
    back.forEach((p) => { assert.equal(p.s.players[0].name, p.who.name); assert.equal(p.play.teams, true); });
    finish(again, back, mine);
    const sides = back.map((p) => sidesOf(p.s)), total = (p, name) => sides[back.indexOf(p)].find((x) => x.players.some((i) => p.s.players[i].name === name)).total;
    for (const p of back) { assert.equal(p.s.scores.length, 8); assert.equal(p.play.teams, true); for (const name of NAMES.slice(0, n)) assert.equal(total(p, name), total(back[0], name), 'todos ven el mismo total de cada equipo'); }
    // Revancha, con los mismos equipos.
    back.forEach((p) => mine.again(p.id));
    assert.equal(mine.start('a'), null);
    assert.deepEqual(teamsOf(mine).sort(), teamsOf(room).sort());
  }
});

test('con quién juega cada uno lo elige quien abrió la sala; si esa persona se va, se arma de nuevo', () => {
  const { t, people: [ana, leo, eva], room } = seated(7, 3), mate = (p) => { const x = p.room.line[2]; return typeof x === 'number' ? p.room.seats[x].name : x; };
  assert.equal(mate(ana), 'Leo', 'sin elegir, la primera persona que entró');
  assert.equal(mate(eva), 'rival');
  assert.equal(room.setup('b', { mate: 1 }), 'Eso lo elige quien abrió la sala.');
  room.setup('a', { mate: ana.room.seats.findIndex((x) => x.name === 'Eva') });
  assert.deepEqual([mate(ana), mate(eva), mate(leo)], ['Eva', 'Ana', 'rival']);
  for (const bad of ['a', 'Eva', -1.5, null, {}, NaN]) { room.setup('a', { mate: bad }); assert.equal(mate(ana), 'Eva'); }
  for (const odd of [0, 3, -9, 1e9]) { room.setup('a', { mate: odd }); assert.ok(['Leo', 'Eva'].includes(mate(ana)), String(odd)); }
  room.setup('a', { mate: 2 });
  t.hall.leave('c');
  assert.equal(mate(ana), 'Leo');
  assert.deepEqual(ana.room.line, [0, 'rival', 1, 'second']);
  t.hall.leave('b');
  assert.deepEqual(ana.room.line, [0, 'rival', null, 'second'], 'falta alguien: ese puesto lo espera');
  // Se va quien abrió: sigue Leo, que elige de nuevo.
  leo.enter(); eva.enter(); room.setup('a', { mate: 'cpu' });
  t.hall.leave('a');
  assert.ok(leo.room.host);
  assert.equal(mate(leo), 'Eva');
  assert.equal(room.start('b'), null);
});

test('quien tiene un juego anterior a la 1.65 juega como siempre, y no empieza una partida que no sabría mostrar', () => {
  const t = table(8), ana = t.person('a', 'Ana', NEW), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.setup('a', { table: 4 });
  assert.equal(room.start('a'), null, 'cada uno por su lado, sin problema');
  assert.equal(leo.play.teams, false);
  finish(t, [ana, leo], room); room.again('a'); room.again('b');
  room.setup('a', TWO);
  assert.equal(room.start('a'), 'Para jugar por equipos, Leo tiene que cerrar el juego y abrirlo de nuevo.');
  const same = t.person('b', 'Leo', NEW); // lo actualizó
  same.enter();
  assert.equal(room.start('a'), null);
  finish(t, [ana, same], room); room.again('a'); room.again('b');
  // Si queda a cargo alguien que no podría cambiarlo, se vuelve a lo de siempre.
  leo.enter();
  t.hall.leave('a');
  assert.equal(leo.room.setup.teams, false);
});

test('las salas que dejó guardadas la 1.64 siguen donde iban, cada uno por su lado', () => {
  const load = (file) => JSON.parse(readFileSync(new URL(`salas/1.64/${file}.json`, import.meta.url)));
  for (const [file, n] of [['dos-y-dos', 2], ['tres-y-una', 3]]) {
    const saved = load(file), { t, people, room } = seated(3, n, {}, structuredClone(saved));
    people.forEach((p, i) => { assert.deepEqual(p.s.hands[0], saved.game.hands[i]); assert.equal(p.play.teams, false); assert.equal(p.room.seats[0].name, p.who.name); });
    assert.deepEqual([room.s.scores, room.s.turnCount], [saved.game.scores, saved.game.turnCount]);
    finish(t, people, room);
    // Y la revancha ya puede ser por equipos.
    people.forEach((p) => room.again(p.id));
    room.setup('a', TWO);
    assert.equal(room.start('a'), null);
    assert.equal(people[0].play.teams, true);
  }
  const end = seated(4, 2, {}, load('mirando-el-final'));
  for (const p of end.people) { assert.equal(p.s.phase, 'gameEnd'); assert.equal(p.play.teams, false); }
  const open = seated(5, 2, {}, load('sin-empezar'));
  assert.equal(open.people[0].room.line, undefined);
  open.room.setup('a', { teams: true });
  assert.equal(open.room.start('a'), null);
  assert.deepEqual(teamsOf(open.room).sort(), ['Ana+Leo', 'CPU+CPU']);
});

test('las cartas del compañero llegan sólo en el turno propio, y las de los rivales nunca', () => {
  const { t, people, room } = seated(6, 2);
  room.start('a');
  const byId = (cards) => cards.toSorted((a, b) => a.id - b.id), same = (a, b) => assert.deepEqual(byId(a), byId(b));
  const check = () => { for (const p of people) { // lo último que recibió cada persona, contra lo que hay en el servidor
    const { mate, state } = p.play, me = room.playerOf(p.id), mine = room.s.turn === me && ['draw', 'play'].includes(room.s.phase);
    assert.equal('mate' in p.play, mine);
    if (mine) same(mate.hand, room.s.hands[mateOf(me)]);
    assert.equal(state.players[2].name, room.s.players[mateOf(me)].name);
  } };
  for (let i = 0; i < 4000 && room.s.roundIndex < 2; i++) { check(); if (!people.some((p) => p.turn())) t.clock.run(500); }
  let seen = 0, shown = 0;
  for (const p of people) for (const m of t.inbox[p.id]) if (m.t === 'play' && !['roundEnd', 'gameEnd'].includes(m.state.phase)) {
    seen++;
    assert.ok(m.state.hands.slice(1).flat().every((c) => c.hidden));
    assert.equal('mate' in m, m.state.turn === 0);
    if (m.mate) { shown++; assert.equal(m.mate.hand.length, m.state.hands[2].length); }
  }
  assert.ok(seen > 100 && shown > 20);
  // Quien vuelve de un corte en su turno también las tiene.
  while (people.every((p) => room.s.turn !== room.playerOf(p.id))) t.clock.run(500);
  const back = people.find((p) => room.s.turn === room.playerOf(p.id));
  room.away(back.id); back.enter();
  same(back.play.mate.hand, room.s.hands[mateOf(room.playerOf(back.id))]);
  // Cada uno por su lado no hay nada que mirar.
  const solo = seated(6, 2, { teams: false });
  solo.room.start('a');
  for (let i = 0; i < 200; i++) if (!solo.people.some((p) => p.turn())) solo.t.clock.run(500);
  assert.ok(solo.people.every((p) => solo.t.inbox[p.id].every((m) => !('mate' in m))));
});

test('la mano del compañero se ve en el orden en que la tiene, aunque la mueva mientras tanto', () => {
  const { t, people: [ana, leo], room } = seated(9, 2);
  room.start('a');
  while (room.s.turn !== room.playerOf('a')) if (!leo.turn()) t.clock.run(500);
  const hand = room.s.hands[room.playerOf('b')].map((c) => c.id), sent = (id) => t.inbox[id].filter((m) => m.t === 'mate'), last = () => sent('a').at(-1).mate;
  assert.equal(ana.play.mate.slots, null, 'todavía no se sabe');
  const rack = hand.slice(3).reverse(), slots = [hand.slice(0, 3), []], stranger = room.s.hands[(room.playerOf('a') + 1) % 4][0].id;
  room.sort('b', { order: rack, slots });
  assert.deepEqual([last().hand.slice(0, rack.length).map((c) => c.id), last().slots], [rack, slots]);
  // Lo que diga de cartas que no tiene no llega a nadie.
  room.sort('b', { order: [stranger, ...rack], slots: [[stranger, hand[0]], []] });
  assert.deepEqual(last().slots, [[hand[0]], []]);
  assert.ok(!last().hand.some((c) => c.id === stranger) && last().hand.length === hand.length);
  // Ni algo que no es un orden, ni lo de quien no está jugando, ni fuera del turno.
  const n = sent('a').length;
  for (const bad of [{}, { order: 'x', slots: [] }, { order: [1.5], slots: [] }, { order: [], slots: [1] }, { order: Array(99).fill(1), slots: [] }, { order: [], slots: Array(9).fill([]) }]) room.sort('b', bad);
  room.sort('nadie', { order: [], slots: [] });
  room.sort('a', { order: [], slots: [[], []] });
  assert.equal(sent('a').length, n);
  assert.equal(sent('b').length, 0, 'no es el turno de Leo');
  // Al repartir de nuevo se parte de cero.
  while (room.s.roundIndex < 1) if (![ana, leo].some((p) => p.turn())) t.clock.run(500);
  while (room.s.turn !== room.playerOf('a') || !['draw', 'play'].includes(room.s.phase)) if (!leo.turn()) t.clock.run(500);
  assert.equal(ana.play.mate.slots, null);
});

test('de una CPU se ve lo que está más cerca de juntar; de una persona, sólo lo que ella armó', () => {
  const C = (rank, suit, id) => ({ id, rank, suit, joker: false }), hand = [C(9, 0, 1), C(4, 1, 2), C(9, 2, 3), C(12, 3, 4), C(9, 3, 5), C(4, 0, 6)], how = { needs: ['trio', 'trio'], rules: DEFAULT_RULES, down: false };
  const ids = ({ slots, rack }) => [slots.map((x) => x.map((c) => c.id).sort()), rack.map((c) => c.id)];
  const cpu = ids(arranged({ hand }, how));
  assert.deepEqual([cpu[0].toSorted((a, b) => b.length - a.length), cpu[1]], [[[1, 3, 5], [2, 6]], [4]]);
  assert.deepEqual(ids(arranged({ hand, slots: [[], [6, 2]] }, how)), [[[], [2, 6]], [1, 3, 4, 5]]);
  for (const slots of [null, [], [[1]]]) assert.deepEqual(ids(arranged({ hand, slots }, how)).map((x) => x.flat().length), [0, 6]);
  assert.deepEqual(ids(arranged({ hand }, { ...how, down: true }))[0], [[], []], 'ya se bajó');
});

/** Ana juega con una CPU y Leo con la otra, hasta que la de Ana pregunte. can: lo que sabe hacer el juego de Ana. */
function asked(seed, can = ['teams', 'ask']) {
  const t = table(seed), ana = t.person('a', 'Ana', { can }), leo = t.person('b', 'Leo', NEW), people = [ana, leo], asks = () => t.inbox.a.filter((m) => m.t === 'ask');
  for (const p of people) p.enter();
  const room = ana.server;
  room.setup('a', { ...TWO, mate: 'cpu' });
  room.start('a');
  const until = (ok) => { for (let i = 0; room.playing && !ok() && i < 20000; i++) if (!people.some((p) => p.turn())) t.clock.run(200); return ok(); };
  return { t, ana, leo, people, room, asks, until, mate: () => mateOf(room.playerOf('a')) };
}

test('una CPU que se puede bajar le pregunta a su compañero, y a nadie más; con un sí, se baja', () => {
  const { t, room, asks, until, mate } = asked(3);
  assert.ok(until(() => asks().length));
  const q = asks()[0], me = mate(), hand = room.s.hands[me];
  assert.deepEqual([room.s.turn, room.s.phase, room.s.downTurn[me], q.ms], [me, 'play', null, TIMES.ask]);
  assert.equal(q.groups.flat().length + q.left + 1, hand.length);
  for (const c of q.groups.flat()) assert.ok(hand.some((x) => x.id === c.id));
  assert.equal(t.inbox.b.filter((m) => m.t === 'ask').length, 0);
  // Mientras espera no juega, y sólo vale lo que contesta él a esa pregunta.
  const { seq } = room;
  t.clock.run(TIMES.ask - 1000);
  room.answer('b', q.n, true); room.answer('a', q.n - 1, true); room.answer('a', q.n, 'sí');
  assert.equal(room.seq, seq);
  room.here('a'); // tocar la pantalla no alarga la espera ni la corta
  assert.equal(room.seq, seq);
  room.answer('a', q.n, true);
  assert.notEqual(room.s.downTurn[me], null);
  assert.deepEqual(room.s.melds.filter((m) => m.owner === me).flatMap((m) => m.cards.map((c) => c.id)).sort(), q.groups.flat().map((c) => c.id).sort());
  const after = room.seq;
  room.answer('a', q.n, false); // la misma, de nuevo
  assert.equal(room.seq, after);
});

test('con un no, guarda lo que tiene listo, bota otra y vuelve a preguntar en su turno siguiente', () => {
  let again = 0;
  for (let seed = 1; seed < 9; seed++) {
    const { room, asks, until, mate } = asked(seed);
    assert.ok(until(() => asks().length));
    const me = mate(), round = room.s.roundIndex;
    room.answer('a', asks()[0].n, false);
    assert.equal(room.s.downTurn[me], null);
    assert.equal(costOf(tally(room.s.hands[me]), ...Object.values((({ needs, rules }) => ({ needs, rules }))(room.game.view(me)))), 0, 'sigue lista');
    if (until(() => asks().length > 1 || room.s.roundIndex !== round || room.s.phase === 'roundEnd') && asks().length > 1 && room.s.roundIndex === round) again++;
  }
  assert.ok(again >= 5, String(again));
});

test('si no contesta a tiempo, se va o su juego es anterior, la CPU decide sola y la mesa sigue', () => {
  const slow = asked(3);
  assert.ok(slow.until(() => slow.asks().length));
  const { seq } = slow.room;
  slow.t.clock.run(TIMES.ask + 100);
  assert.ok(slow.room.seq > seq);
  finish(slow.t, slow.people, slow.room); // y así toda la partida, sin contestar nunca

  const gone = asked(3);
  gone.until(() => gone.asks().length);
  const before = gone.room.seq;
  gone.room.away('a');
  gone.t.clock.run(TIMES.think * 2);
  assert.ok(gone.room.seq > before, 'no espera a quien no está');

  const back = asked(3);
  back.until(() => back.asks().length);
  back.t.clock.run(5000);
  back.room.enter('a'); // se le recargó el juego antes de que el servidor notara el corte
  assert.deepEqual([back.asks().length, back.asks()[1].n === back.asks()[0].n, back.asks()[1].ms <= TIMES.ask - 5000], [2, true, true]);

  const old = asked(3, ['teams']);
  finish(old.t, old.people, old.room);
  assert.equal(old.asks().length, 0);
});

test('entre dos personas nadie pregunta, y la sala en espera sobrevive a un reinicio', () => {
  const t = table(5), can = { can: ['teams', 'ask'] }, people = [t.person('a', 'Ana', can), t.person('b', 'Leo', can)];
  for (const p of people) p.enter();
  people[0].server.setup('a', { ...TWO, mate: 1 });
  people[0].server.start('a');
  finish(t, people, people[0].server);
  assert.ok(![...t.inbox.a, ...t.inbox.b].some((m) => m.t === 'ask'));

  const { t: one, until, asks } = asked(3);
  until(() => asks().length);
  one.clock.run(600);
  const two = table(3, one.disk.room), ana = two.person('a', 'Ana', can);
  assert.equal(ana.enter(), null);
  two.clock.run(TIMES.think * 3);
  assert.ok(two.inbox.a.some((m) => m.t === 'ask'), 'lo pregunta de nuevo');
});

test('esperar nunca rompe la jugada ni regala un cierre que se podía evitar, en ningún nivel', () => {
  let holds = 0;
  for (const level of ['facil', 'normal', 'dificil', 'experto']) for (let seed = 1; seed <= 4; seed++) {
    const rng = createRng(seed), g = Game.create({ players: [0, 1, 2, 3].map((i) => ({ name: `${i}`, character: RIVALS[i], cpu: true, level })), rounds: [...GAME_ROUNDS], scoring: 'clasica', starter: 0, seed }), cpus = [0, 1, 2, 3].map((i) => new Cpu(level, rng, getCharacter(RIVALS[i], MODE).plays));
    for (let k = 0; g.state.phase !== 'gameEnd'; k++) {
      const { turn, phase, hands } = g.state;
      if (phase === 'roundEnd') { g.dispatch(0, { type: 'nextRound' }); continue; }
      const view = g.view(turn), mate = hands[mateOf(turn)], can = ready(cpus[turn], view, mate), wait = !!can && k % 4 > 0, action = playWith(cpus[turn], view, mate, { told: can ? !wait : null, person: true });
      if (wait) {
        holds++;
        const lacks = (c) => costOf(tally(view.hand.filter((x) => x.id !== c)), view.needs, view.rules), next = view.players[(turn + 1) % 4], gives = (c) => next.down && next.count <= 2 && fits(c, view);
        assert.equal(action.type, 'discard');
        assert.equal(lacks(action.card), 0);
        const card = view.hand.find((c) => c.id === action.card);
        if (gives(card) || card.joker) assert.ok(!view.hand.some((c) => lacks(c.id) === 0 && !gives(c) && !c.joker));
      }
      assert.ok(g.dispatch(turn, action).ok);
    }
  }
  assert.ok(holds > 100, String(holds));
});

test('una CPU cubre a su compañero: si está por cerrar suelta lo que pesa, y nunca le regala el cierre al rival', () => {
  const C = (rank, suit, id) => ({ id, rank, suit, joker: false }), joker = { id: 12, rank: 0, suit: -1, joker: true };
  const meld = { id: 1, type: 'trio', owner: 2, rank: 7, cards: [C(7, 0, 90), C(7, 1, 91), C(7, 2, 92)] };
  const hand = [C(3, 0, 1), C(3, 1, 2), C(5, 2, 3), C(6, 2, 4), C(9, 3, 5), C(13, 0, 6), C(12, 1, 7), C(1, 3, 8), C(2, 2, 9), C(4, 3, 10), C(7, 3, 11), joker];
  const view = (cards, rival) => ({ me: 0, hand: cards, players: [{ count: 12, down: false }, rival, { count: 1, down: true }, { count: 12, down: false }], turn: 0, phase: 'play', needs: ['trio', 'trio'], rules: DEFAULT_RULES, melds: [meld], discardTop: null, stockCount: 50, history: [{ type: 'discard', player: -1, card: C(10, 0, 80) }], down: false, canLayOff: false });
  const calm = view(hand, { count: 12, down: false }), light = { 5: C(6, 3, 5), 6: C(4, 0, 6), 7: C(5, 1, 7), 8: C(2, 3, 8) }, tight = view(hand.map((c) => light[c.id] ?? c), { count: 1, down: true });
  for (const id of RIVALS) for (const level of ['facil', 'normal', 'dificil', 'experto']) {
    const cpu = new Cpu(level, createRng(5), getCharacter(id, MODE).plays);
    cpu.round(calm);
    const { block, style } = cpu;
    assert.deepEqual(playWith(cpu, calm, [C(7, 0, 50)]), { type: 'discard', card: 8 }, 'el as es lo que más pesa');
    assert.ok(cpu.block === block && cpu.style === style, 'el gusto cambia sólo por ese turno');
    assert.notEqual(playWith(cpu, tight, [C(7, 0, 50)]).card, 11, 'el siete es lo que más pesa, pero con él cierra el rival');
  }
});

test('jugar de a dos es asunto de js/pairs: ni el motor, ni las CPU, ni las pantallas de siempre saben de ellos', () => {
  const files = ['engine', 'ai', 'people', 'rewards', 'save', 'table', 'talk', 'app', 'ui'].flatMap((dir) => readdirSync(`js/${dir}`, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${dir}/${f}`));
  assert.ok(files.length > 80);
  assert.deepEqual(files.filter((f) => /\bteams?\b/i.test(readFileSync(f, 'utf8'))), []);
});
