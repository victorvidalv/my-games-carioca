import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Hall, LIMITS } from '../server/rooms/hall.js';
import { TIMES } from '../server/rooms/room.js';
import { cleanName, cleanSetup, distinct } from '../js/multi/protocol.js';
import { MODE, RIVALS } from '../js/multi/cast.js';
import { getCharacter } from '../js/app/characters.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { FakeClock } from './reloj-falso.js';

/** La sala sin red, con personas que sólo conocen los mensajes que les llegan. */
function table(seed = 1, saved = null) {
  const clock = new FakeClock(), inbox = {}, disk = { room: saved }, rng = createRng(seed);
  const store = { load: () => structuredClone(disk.room), save: (x) => { disk.room = JSON.parse(JSON.stringify(x)); } };
  const hall = new Hall({ clock, store, rng, send: (id, m) => (inbox[id] ??= []).push(JSON.parse(JSON.stringify(m))) });
  const last = (id, t) => inbox[id]?.findLast((m) => m.t === t);
  const person = (id, name, avatar = 'risa') => ({
    id, who: { name, avatar }, brain: new Cpu('normal', rng),
    get room() { return last(id, 'room')?.room; }, get play() { return last(id, 'play'); }, get s() { return this.play?.state; },
    get server() { return hall.of(id); },
    enter(fresh) { const r = hall.enter(id, this.who, fresh); r.room?.enter(id); return r.no ?? null; },
    /** Juega si le toca, sabiendo sólo lo que recibió. */
    turn() {
      const s = this.s, r = this.server;
      if (!r?.isHere(id) || !s) return false;
      if (s.phase === 'roundEnd') { if (!this.room.seats[0].ready) { r.nextRound(id); return true; } return false; }
      if (s.turn !== 0 || s.phase === 'gameEnd') return false;
      assert.equal(r.act(id, this.brain.next(Game.restore(structuredClone(s)).view(0))), null);
      return true;
    },
  });
  return { clock, hall, inbox, disk, person };
}
/** Deja pasar el tiempo hasta que la partida termine; cada persona juega apenas puede. */
function finish({ clock }, people, room, ms = 4 * 3600e3) {
  const end = clock.now() + ms;
  while (room.playing && clock.now() < end) if (!people.some((p) => p.turn())) clock.run(500);
  assert.equal(room.playing, false, 'la partida no terminó');
}

test('dos personas y una CPU juegan una partida completa, con cada puntaje', () => {
  for (const scoring of ['clasica', 'torneo']) {
    const t = table(3), ana = t.person('a', 'Ana', 'rubia'), leo = t.person('b', 'Leo', 'barba');
    assert.equal(ana.enter(), null);
    assert.equal(ana.server.start('a'), 'Falta que entre alguien más.');
    assert.equal(leo.enter(), null);
    assert.equal(ana.server.setup('b', { scoring }), 'Eso lo elige quien abrió la sala.');
    assert.equal(ana.server.setup('a', { scoring, level: 'dificil' }), null);
    assert.deepEqual(leo.room.setup, ana.room.setup);
    assert.equal(leo.room.setup.level, 'dificil');
    assert.equal(ana.server.start('b'), 'Empieza quien abrió la sala.');
    assert.equal(ana.server.start('a'), null);
    // Cada uno se ve primero, y ve a los demás con el nombre y el avatar que eligieron.
    assert.deepEqual(ana.s.players.slice(0, 2).map((p) => [p.name, p.character]), [['Ana', 'rubia'], ['Leo', 'barba']]);
    assert.deepEqual([leo.s.players[0], leo.s.players[2]].map((p) => p.name), ['Leo', 'Ana']);
    assert.ok(leo.s.players[1].cpu && leo.s.players[1].level === 'dificil');
    const room = ana.server;
    finish(t, [ana, leo], room);
    assert.equal(ana.s.scores.length, 8);
    assert.equal(ana.s.scoring, scoring);
    assert.equal(ana.s.scores[0][0], leo.s.scores[0][2]);
  }
});

test('tres personas juegan sin ninguna CPU, y una cuarta no cabe', () => {
  const t = table(5), who = ['a', 'b', 'c', 'd'].map((id) => t.person(id, id.toUpperCase()));
  for (const p of who.slice(0, 3)) assert.equal(p.enter(), null);
  assert.equal(who[3].enter(), 'La mesa ya está completa.');
  const room = who[0].server;
  assert.equal(room.start('a'), null);
  assert.ok(who[0].s.players.every((p) => !p.cpu));
  assert.equal(who[3].enter(), 'A, B y C están jugando. Podrás entrar cuando termine la partida.');
  finish(t, who, room);
});

test('en la mesa de cuatro las CPU llenan lo que falta: tres personas y una, o dos y dos', () => {
  for (const n of [3, 2]) for (const scoring of ['clasica', 'torneo']) {
    const t = table(20 + n), people = ['Ana', 'Leo', 'Eva'].slice(0, n).map((name) => t.person(name[0], name)), [ana] = people;
    for (const p of people) assert.equal(p.enter(), null);
    const room = ana.server;
    assert.equal(room.setup('L', { table: 4 }), 'Eso lo elige quien abrió la sala.');
    assert.equal(room.setup('A', { table: 4, scoring, level: 'experto', rival: 'howard', second: 'gloria' }), null);
    for (const p of people) assert.deepEqual(p.room.setup, { scoring, level: 'experto', table: 4, rival: 'howard', second: 'gloria' });
    if (n === 3) assert.equal(t.person('X', 'Otra').enter(), 'La mesa ya está completa.'); // el cuarto puesto es de la CPU
    assert.equal(room.start('A'), null);
    const real = room.s.players;
    assert.deepEqual(real.map((p) => p.name), [...people.map((p) => p.who.name), ...['howard', 'gloria'].slice(0, 4 - n).map((id) => getCharacter(id, MODE).name)]);
    assert.ok(real.slice(n).every((p) => p.cpu && p.level === 'experto'));
    // Cada persona se ve primero y a los demás en orden de turno.
    people.forEach((p, i) => { assert.deepEqual(p.s.players.map((x) => x.name), real.map((_, k) => real[(i + k) % 4].name)); });
    const last = { 1: people[1], 2: people[2] }, gone = last[n - 1];
    // A mitad de partida alguien se corta, juega el piloto y vuelve.
    for (let i = 0; i < 9000 && room.s.roundIndex < 3; i++) if (!people.some((p) => p.turn())) t.clock.run(500);
    room.away(gone.id);
    const { roundIndex } = room.s, rest = people.filter((p) => p !== gone);
    for (let i = 0; i < 9000 && room.s.roundIndex < roundIndex + 2; i++) if (!rest.some((p) => p.turn())) t.clock.run(500);
    assert.ok(ana.room.seats[n - 1].pilot, 'juega el piloto');
    assert.equal(gone.enter(), null);
    assert.equal(gone.s.players[0].name, gone.who.name);
    assert.ok(!ana.room.seats[n - 1].pilot);
    finish(t, people, room);
    people.forEach((p, i) => p.s.scores.forEach((row, k) => assert.deepEqual(row, ana.s.scores[k].map((_, j, all) => all[(i + j) % 4]))));
    assert.equal(ana.s.scores.length, 8);
    // Terminada, se puede cambiar de mesa para la revancha.
    people.forEach((p) => room.again(p.id));
    assert.equal(room.setup('A', { table: 3 }), null);
    assert.equal(room.start('A'), null);
    assert.equal(room.s.players.length, 3);
  }
});

test('las dos CPU son siempre distintas, y lo que venga mal queda como estaba', () => {
  const now = { scoring: 'torneo', level: 'facil', table: 4, rival: 'howard', second: 'gloria' }, set = (patch) => cleanSetup(now, patch, RIVALS);
  assert.deepEqual(set({ rival: 'gloria' }), { ...now, rival: 'gloria', second: 'howard' });
  assert.deepEqual(set({ second: 'howard' }), { ...now, rival: 'gloria', second: 'howard' });
  assert.deepEqual(set({ rival: 'trevor', second: 'trevor' }), { ...now, rival: 'trevor', second: 'howard' });
  for (const bad of [null, 7, 'x', { table: 5 }, { table: '4' }, { table: [4] }, { table: 2 }, { second: 'nadie' }, { second: ['howard'] }, { rival: {}, level: '__proto__', scoring: 'invertido' }]) assert.deepEqual(set(bad), now);
  for (let g = 0; g < 60; g++) { const t = table(g), a = t.person('a', 'Ana'); a.enter(); assert.notEqual(a.room.setup.rival, a.room.setup.second); assert.equal(a.room.setup.table, 3); }
});

test('las salas que dejó guardadas la 1.63 siguen donde iban', () => {
  for (const [file, ids] of [['dos-y-cpu', 'ab'], ['tres', 'abc']]) {
    const saved = JSON.parse(readFileSync(new URL(`salas/1.63/${file}.json`, import.meta.url))), t = table(1, saved), people = [...ids].map((id) => t.person(id, saved.seats.find((x) => x.id === id).name));
    for (const p of people) assert.equal(p.enter(), null);
    const { server: room, s } = people[0];
    assert.deepEqual(room.data.setup, { ...saved.setup, table: 3, second: room.data.setup.second });
    assert.deepEqual([s.players.length, s.roundIndex, s.turnCount, s.scores], [3, saved.game.roundIndex, saved.game.turnCount, saved.game.scores], file);
    assert.deepEqual(s.hands[0], saved.game.hands[0]);
    finish(t, people, room);
    assert.equal(people[0].s.scores.length, 8);
  }
  const t = table(2, JSON.parse(readFileSync(new URL('salas/1.63/sin-empezar.json', import.meta.url)))), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  // Un equipo que sigue en la 1.63 sólo sabe de una CPU: elige la que quiera, y la otra se corre.
  const { second } = ana.room.setup;
  assert.equal(ana.server.setup('a', { rival: second }), null);
  assert.deepEqual([ana.room.setup.rival, ana.room.setup.second], [second, 'howard']);
  ana.server.setup('a', { table: 4 });
  assert.equal(ana.server.start('a'), null);
  assert.equal(ana.s.players.length, 4);
});

test('a nadie le llega en ningún mensaje una carta que no puede ver', () => {
  for (const size of [3, 4]) {
    const t = table(7), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
    ana.enter(); leo.enter();
    const room = ana.server;
    room.setup('a', { table: size });
    room.start('a');
    const check = () => {
      const s = room.s, over = !s || s.phase === 'roundEnd' || s.phase === 'gameEnd', m = t.inbox.b.at(-1);
      if (m?.t !== 'play' || over) return;
      const text = JSON.stringify(m), past = new Set(s.history.map((x) => x.card?.id));
      assert.ok(!text.includes('"rng"'));
      for (const c of [...s.stock, ...s.hands.filter((_, i) => i !== 1).flat()]) if (!past.has(c.id)) assert.ok(!text.includes(`{"id":${c.id},"rank"`), 'se filtró una carta');
    };
    for (let i = 0; i < 4000 && room.playing; i++) { if (![ana, leo].some((p) => p.turn())) t.clock.run(500); check(); }
  }
});

test('las jugadas de otro, fuera de turno o mal formadas no pasan y no botan el servidor', () => {
  const t = table(9), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  t.clock.run(60e3, () => room.s.turn < 2);
  const i = room.s.turn, id = 'ab'[i], other = 'ab'[1 - i], before = JSON.stringify(room.s);
  assert.equal(room.act(other, { type: 'drawStock' }), 'No es tu turno');
  assert.equal(room.act('nadie', { type: 'drawStock' }), 'La partida ya no está en curso.');
  for (const bad of [null, 5, 'x', {}, { type: 'nextRound' }, { type: '__proto__' }, { type: 'constructor' }, { type: 'layDown', groups: [1, 2] }, { type: 'layDown', groups: 'ab' }, { type: 'layDown', groups: [[{}]] }, { type: 'layOff', card: [], meld: {} }, { type: 'discard', card: '3' }]) assert.equal(room.act(id, bad), 'Esa jugada no se entiende.');
  assert.ok(room.act(id, { type: 'discard', card: room.s.hands[i][0].id }));
  assert.equal(JSON.stringify(room.s), before);
  assert.equal(room.act(id, { type: 'drawStock' }), null);
  assert.ok(room.act(id, { type: 'discard', card: room.s.hands[1 - i][0].id }), 'botar una carta ajena');
});

/** Deja la partida justo cuando le toca a esa persona. */
const untilTurn = (t, people, me) => { for (let i = 0; i < 2000 && !(me.s.turn === 0 && me.s.phase === 'draw'); i++) if (!people.filter((p) => p !== me).some((p) => p.turn())) t.clock.run(300); assert.equal(me.s.turn, 0); };

test('si alguien bloquea el iPad, a los 20 segundos juega el piloto, y al volver sigue la persona', () => {
  const t = table(11), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  untilTurn(t, [ana, leo], leo);
  const turn = room.s.turnCount;
  room.away('b');
  assert.equal(ana.room.seats.find((x) => x?.name === 'Leo').here, false); // los demás lo saben al tiro
  t.clock.run(TIMES.grace - 1000);
  assert.equal(room.s.turnCount, turn);
  assert.equal(room.s.phase, 'draw');
  t.clock.run(12000);
  assert.ok(room.s.turnCount > turn, 'jugó el piloto');
  assert.equal(ana.room.seats.find((x) => x?.name === 'Leo').pilot, true);
  assert.equal(ana.s.players.find((p) => p.name === 'Leo').cpu, false); // sigue siendo su puesto
  room.here('b');
  assert.equal(ana.room.seats.find((x) => x?.name === 'Leo').pilot, false);
  assert.equal(leo.play.seq, room.seq);
  untilTurn(t, [ana, leo], leo);
  t.clock.run(TIMES.grace + 20000);
  assert.equal(leo.s.turn, 0, 'con la persona presente, el piloto no se mete');
  finish(t, [ana, leo], room);
});

test('si vuelve a mitad del turno que llevaba el piloto, sigue desde ahí', () => {
  const t = table(13), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  untilTurn(t, [ana, leo], leo);
  room.away('b');
  t.clock.run(60000, () => room.s.phase === 'play');
  assert.equal(room.s.turn, 1);
  room.enter('b');
  t.clock.run(30000);
  assert.equal(room.s.turn, 1);
  assert.equal(leo.s.phase, 'play');
  assert.equal(room.act('b', { type: 'discard', card: leo.s.hands[0][0].id }), null);
});

test('un iPad olvidado sobre la mesa no detiene a los demás', () => {
  const t = table(17), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  untilTurn(t, [ana, leo], leo);
  const turn = room.s.turnCount;
  t.clock.run(TIMES.idle - 1000);
  assert.equal(room.s.turnCount, turn);
  t.clock.run(15000);
  assert.ok(room.s.turnCount > turn);
  finish(t, [ana], room); // Leo no toca nada más: el piloto sigue por él sin esperar cada vez
  assert.ok(t.clock.now() < 1_000_000 + 3 * 3600e3);
});

test('sin nadie mirando la partida espera, y sigue cuando alguien vuelve', () => {
  const t = table(19), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  t.clock.run(15000);
  room.away('a'); room.away('b');
  const before = JSON.stringify(room.s);
  t.clock.run(2 * 24 * 3600e3);
  assert.equal(JSON.stringify(room.s), before);
  assert.equal(t.hall.of('a'), room);
  ana.server.enter('a');
  finish(t, [ana], room);
});

test('al reiniciar el servidor la partida sigue donde iba, y no se le quita el turno a quien está volviendo', () => {
  const t = table(23), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  ana.server.start('a');
  untilTurn(t, [ana, leo], leo);
  t.hall.close();
  const t2 = table(24, t.disk.room), room = t2.hall.of('b');
  assert.deepEqual(room.s, ana.server.s);
  const ana2 = t2.person('a', 'Ana'), leo2 = t2.person('b', 'Leo'), turn = room.s.turnCount;
  room.enter('a');
  t2.clock.run(10000);
  assert.equal(room.s.turnCount, turn);
  room.enter('b');
  finish(t2, [ana2, leo2], room);
});

test('una sala ilegible se descarta y se puede abrir otra', () => {
  const error = console.error; console.error = () => {};
  for (const bad of [{ host: 'a' }, 5, 'x', { seats: [], game: { version: 99 } }]) assert.equal(table(2, bad).person('a', 'Ana').enter(), null);
  console.error = error;
});

test('entre rondas se espera a todos, pero no para siempre', () => {
  const t = table(29), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  for (let i = 0; i < 9000 && room.s.phase !== 'roundEnd'; i++) if (![ana, leo].some((p) => p.s.phase !== 'roundEnd' && p.turn())) t.clock.run(300);
  assert.equal(room.s.phase, 'roundEnd');
  room.nextRound('a');
  t.clock.run(20000);
  assert.equal(room.s.phase, 'roundEnd');
  assert.equal(leo.room.seats.find((x) => x?.name === 'Ana').ready, true);
  t.clock.run(TIMES.next);
  assert.equal(room.s.roundIndex, 1);
});

test('quien se va deja al piloto en su puesto y puede volver; si no queda nadie, la partida se termina', () => {
  const t = table(31), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  t.hall.leave('a');
  assert.equal(t.hall.of('a'), null);
  assert.equal(room.data.host, 'b');
  const turn = room.s.turnCount;
  for (let i = 0; i < 300 && room.s.turnCount < turn + 6; i++) if (!leo.turn()) t.clock.run(500);
  assert.ok(room.s.turnCount >= turn + 6);
  assert.equal(ana.enter(), null);
  assert.equal(ana.s.players[0].name, 'Ana');
  room.away('b');
  t.hall.leave('a'); // Leo recién se ausentó: puede ser un corte, así que se le espera
  assert.equal(t.hall.of('b'), room);
  assert.equal(ana.enter(), null);
  t.clock.run(TIMES.grace);
  t.hall.leave('a');
  assert.equal(t.hall.room, null);
});

test('una partida en pausa no le cierra la sala a otra persona', () => {
  const t = table(53), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo'), eva = t.person('c', 'Eva');
  ana.enter(); leo.enter();
  ana.server.start('a');
  assert.equal(eva.enter(true), 'Ana y Leo están jugando. Podrás entrar cuando termine la partida.'); // con alguien adentro no se borra
  ana.server.away('a'); leo.server.away('b');
  assert.equal(eva.enter(), 'Hay una partida en pausa de Ana y Leo.');
  assert.equal(ana.server.playing, true);
  assert.equal(eva.enter(true), null);
  assert.equal(eva.room.host, true);
  assert.equal(ana.enter(), null); // vuelve, y entra a la mesa nueva
  assert.deepEqual([ana.room.playing, ana.room.seats.map((x) => x.name)], [false, ['Ana', 'Eva']]);
});

test('antes de empezar, quien se ausenta sin salir pierde el puesto, y abre la sala quien sigue', () => {
  const t = table(59), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  ana.server.away('a');
  t.clock.run(TIMES.lobby - 1000);
  assert.equal(leo.room.seats.length, 2);
  t.clock.run(2000);
  assert.deepEqual([leo.room.seats.map((x) => x.name), leo.room.host], [['Leo'], true]);
  leo.server.away('b');
  t.clock.run(TIMES.lobby + 1000);
  assert.equal(t.hall.room, null);
  t.clock.run(1000);
  assert.equal(t.disk.room, null);
});

test('quien estaba ausente cuando terminó ve el final al volver', () => {
  const t = table(61), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  room.away('b');
  finish(t, [ana], room);
  room.again('a');
  assert.notEqual(leo.s.phase, 'gameEnd');
  assert.equal(leo.enter(), null);
  assert.deepEqual([leo.room.seats[0].looking, leo.s.phase], [true, 'gameEnd']);
  room.again('b');
  assert.equal(room.lacking, null);
});

test('terminada la partida se vuelve a la sala, y hay revancha', () => {
  const t = table(37), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  const room = ana.server;
  room.start('a');
  finish(t, [ana, leo], room);
  assert.equal(ana.s.phase, 'gameEnd');
  room.again('a');
  assert.equal(room.start('a'), 'Alguien todavía mira el final de la partida.');
  room.again('b');
  assert.equal(room.start('a'), null);
  assert.equal(leo.play.game, 2);
  assert.equal(leo.s.scores.length, 0);
  assert.equal(leo.s.phase, 'draw');
});

test('una partida olvidada una semana se bota', () => {
  const t = table(43), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  ana.enter(); leo.enter();
  ana.server.start('a');
  ana.server.away('a'); leo.server.away('b');
  t.clock.run(LIMITS.game - LIMITS.sweep);
  assert.ok(t.hall.room);
  t.clock.run(2 * LIMITS.sweep);
  assert.equal(t.hall.room, null);
});

test('los nombres llegan cortos, en una línea y sin confundirse', () => {
  assert.equal(cleanName('  Ana \n María  '), 'Ana María');
  assert.equal(cleanName('Tú'), '');
  assert.equal(cleanName('\u202Eanimal\u200B'), 'animal');
  assert.equal(cleanName('👩‍👩‍👧'.repeat(9)).length > 0, true);
  assert.ok([...cleanName('x'.repeat(500))].length <= 14);
  for (const x of [null, 5, {}, [], '   ']) assert.equal(cleanName(x), '');
  assert.deepEqual(distinct(['Ana', 'ana', '', 'Ana']), ['Ana', 'ana 2', 'Jugador 3', 'Ana 3']);
  const t = table(47), a = t.person('a', 'Ana'), b = t.person('b', 'ana'), c = t.person('c', '<img src=x>', 'nadie');
  a.enter(); b.enter(); c.enter();
  assert.deepEqual(c.room.seats.map((x) => x.name), ['<img src=x>', 'Ana', 'ana 2']);
  assert.equal(c.room.seats[0].avatar, 'risa');
});
