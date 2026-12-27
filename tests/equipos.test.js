// Jugar por equipos en el multijugador: cómo se sientan, cómo se cuenta, y que nada de eso toque las partidas de siempre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { TIMES } from '../server/rooms/room.js';
import { inTeams, lineUp, mateOf, mates, ruleOf, sidesOf } from '../js/multi/teams.js';
import { cleanSetup } from '../js/multi/protocol.js';
import { RIVALS } from '../js/multi/cast.js';
import { cups } from '../js/engine/scoring.js';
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

test('por equipos tampoco se le muestran a nadie las cartas de su compañero', () => {
  const { t, people, room } = seated(6, 2);
  room.start('a');
  for (let i = 0; i < 4000 && room.s.roundIndex < 2; i++) if (!people.some((p) => p.turn())) t.clock.run(500);
  let seen = 0;
  for (const p of people) for (const m of t.inbox[p.id]) if (m.t === 'play' && !['roundEnd', 'gameEnd'].includes(m.state.phase)) { seen++; assert.ok(m.state.hands.slice(1).flat().every((c) => c.hidden)); }
  assert.ok(seen > 100);
});

test('los equipos son asunto del multijugador: ni el motor, ni las CPU, ni las pantallas de siempre saben de ellos', () => {
  const files = ['engine', 'ai', 'talk', 'app', 'ui'].flatMap((dir) => readdirSync(`js/${dir}`, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${dir}/${f}`));
  assert.ok(files.length > 80);
  assert.deepEqual(files.filter((f) => /\bteams?\b/i.test(readFileSync(f, 'utf8'))), []);
});
