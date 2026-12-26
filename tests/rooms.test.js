import test from 'node:test';
import assert from 'node:assert/strict';
import { Rooms, LIMITS } from '../server/rooms/rooms.js';
import { TIMES } from '../server/rooms/room.js';
import { cleanName, distinct } from '../js/multi/protocol.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { FakeClock } from './reloj-falso.js';

/** Un servidor de salas sin red, con personas que sólo conocen los mensajes que les llegan. */
function table(seed = 1, saved = []) {
  const clock = new FakeClock(), inbox = {}, disk = { rooms: saved }, rng = createRng(seed);
  const store = { load: () => structuredClone(disk.rooms), save: (x) => { disk.rooms = JSON.parse(JSON.stringify(x)); } };
  const rooms = new Rooms({ clock, store, rng, send: (id, m) => (inbox[id] ??= []).push(JSON.parse(JSON.stringify(m))) });
  const last = (id, t) => inbox[id]?.findLast((m) => m.t === t);
  const person = (id, name, avatar = 'risa') => ({
    id, who: { name, avatar }, brain: new Cpu('normal', rng),
    get room() { return last(id, 'room')?.room; }, get play() { return last(id, 'play'); }, get s() { return this.play?.state; },
    get server() { return rooms.of(id); },
    create() { const r = rooms.create(id, this.who); r.room.enter(id); return r.room.data.number; },
    join(number) { const r = rooms.join(id, number, this.who); r.room?.enter(id); return r.no ?? null; },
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
  return { clock, rooms, inbox, disk, person };
}
/** Deja pasar el tiempo hasta que la partida termine; cada persona juega apenas puede. */
function finish({ clock }, people, room, ms = 4 * 3600e3) {
  const end = clock.now() + ms;
  while (room.playing && clock.now() < end) if (!people.some((p) => p.turn())) clock.run(500);
  assert.equal(room.playing, false, 'la partida no terminó');
}

test('dos personas y una CPU juegan una partida completa, con cada puntaje', () => {
  for (const scoring of ['clasica', 'torneo']) {
    const t = table(3), ana = t.person('a', 'Ana', 'rubia'), leo = t.person('b', 'Leo', 'barba'), number = ana.create();
    assert.match(number, /^[1-9]\d{3}$/);
    assert.equal(ana.server.start('a'), 'Falta que entre alguien más.');
    assert.equal(leo.join(number), null);
    assert.equal(ana.server.setup('b', { scoring }), 'Eso lo elige quien creó la sala.');
    assert.equal(ana.server.setup('a', { scoring, level: 'dificil' }), null);
    assert.deepEqual(leo.room.setup, ana.room.setup);
    assert.equal(leo.room.setup.level, 'dificil');
    assert.equal(ana.server.start('b'), 'Empieza quien creó la sala.');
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
  const t = table(5), who = ['a', 'b', 'c', 'd'].map((id) => t.person(id, id.toUpperCase())), number = who[0].create();
  assert.equal(who[1].join(number), null);
  assert.equal(who[2].join(number), null);
  assert.equal(who[3].join(number), 'Esa sala ya está completa.');
  const room = who[0].server;
  assert.equal(room.start('a'), null);
  assert.ok(who[0].s.players.every((p) => !p.cpu));
  assert.equal(who[3].join(number), 'Esa sala ya está jugando.');
  finish(t, who, room);
});

test('a nadie le llega en ningún mensaje una carta que no puede ver', () => {
  const t = table(7), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  leo.join(ana.create());
  const room = ana.server;
  room.start('a');
  const check = () => {
    const s = room.s, over = s.phase === 'roundEnd' || s.phase === 'gameEnd', m = t.inbox.b.at(-1);
    if (m?.t !== 'play' || over) return;
    const text = JSON.stringify(m), past = new Set(s.history.map((x) => x.card?.id));
    assert.ok(!text.includes('"rng"'));
    for (const c of [...s.stock, ...s.hands[0], ...s.hands[2]]) if (!past.has(c.id)) assert.ok(!text.includes(`{"id":${c.id},"rank"`), 'se filtró una carta');
  };
  for (let i = 0; i < 4000 && room.playing; i++) { if (![ana, leo].some((p) => p.turn())) t.clock.run(500); check(); }
});

test('las jugadas de otro, fuera de turno o mal formadas no pasan y no botan el servidor', () => {
  const t = table(9), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  leo.join(ana.create());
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
  leo.join(ana.create());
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
  leo.join(ana.create());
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
  leo.join(ana.create());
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
  leo.join(ana.create());
  const room = ana.server;
  room.start('a');
  t.clock.run(15000);
  room.away('a'); room.away('b');
  const before = JSON.stringify(room.s);
  t.clock.run(2 * 24 * 3600e3);
  assert.equal(JSON.stringify(room.s), before);
  assert.equal(t.rooms.of('a'), room);
  ana.server.enter('a');
  finish(t, [ana], room);
});

test('al reiniciar el servidor la partida sigue donde iba, y no se le quita el turno a quien está volviendo', () => {
  const t = table(23), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo'), number = ana.create();
  leo.join(number);
  ana.server.start('a');
  untilTurn(t, [ana, leo], leo);
  t.rooms.close();
  const t2 = table(24, t.disk.rooms), room = t2.rooms.of('b');
  assert.equal(room.data.number, number);
  assert.deepEqual(room.s, ana.server.s);
  const ana2 = t2.person('a', 'Ana'), leo2 = t2.person('b', 'Leo'), turn = room.s.turnCount;
  room.enter('a');
  t2.clock.run(10000);
  assert.equal(room.s.turnCount, turn);
  room.enter('b');
  finish(t2, [ana2, leo2], room);
});

test('una sala ilegible no impide abrir las demás', () => {
  const t = table(2), ana = t.person('a', 'Ana');
  const number = ana.create();
  t.rooms.close();
  const error = console.error; console.error = () => {};
  const t2 = table(2, [{ number: '1111' }, null, { number: '2222', seats: [], game: { version: 99 } }, ...t.disk.rooms]);
  console.error = error;
  assert.equal(t2.rooms.of('a').data.number, number);
  assert.equal(t2.rooms.rooms.size, 1);
});

test('entre rondas se espera a todos, pero no para siempre', () => {
  const t = table(29), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  leo.join(ana.create());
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

test('quien se va deja al piloto en su puesto y puede volver con el número; si se van todos, la sala se cierra', () => {
  const t = table(31), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo'), number = ana.create();
  leo.join(number);
  const room = ana.server;
  room.start('a');
  t.rooms.leave('a');
  assert.equal(t.rooms.of('a'), null);
  assert.equal(room.data.host, 'b');
  const turn = room.s.turnCount;
  for (let i = 0; i < 300 && room.s.turnCount < turn + 6; i++) if (!leo.turn()) t.clock.run(500);
  assert.ok(room.s.turnCount >= turn + 6);
  assert.equal(ana.join(number), null);
  assert.equal(ana.s.players[0].name, 'Ana');
  t.rooms.leave('a'); t.rooms.leave('b');
  assert.equal(t.rooms.rooms.size, 0);
});

test('terminada la partida se vuelve a la sala, y hay revancha', () => {
  const t = table(37), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo');
  leo.join(ana.create());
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

test('una persona está en una sola sala, y adivinar números tiene límite', () => {
  const t = table(41), ana = t.person('a', 'Ana'), leo = t.person('b', 'Leo'), first = ana.create(), second = leo.create();
  assert.equal(ana.join(second), null);
  assert.equal(ana.server, leo.server);
  assert.equal(t.rooms.rooms.has(first), false);
  const eva = t.person('c', 'Eva');
  for (const x of ['', null, '12', 'abcd', '0123', {}]) assert.equal(eva.join(x), 'No hay una sala con ese número.');
  for (let i = 0; i < LIMITS.tries - 6; i++) eva.join(second === '9999' ? '9998' : '9999');
  assert.equal(eva.join(second), 'Muchos números equivocados. Espera unos minutos.');
  t.clock.run(LIMITS.window + 1000);
  assert.equal(eva.join(second), null);
});

test('las salas olvidadas se botan', () => {
  const t = table(43), ana = t.person('a', 'Ana');
  ana.create();
  ana.server.away('a');
  t.clock.run(LIMITS.lobby + LIMITS.sweep + 1000);
  assert.equal(t.rooms.rooms.size, 0);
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
  const n = a.create(); b.join(n); c.join(n);
  assert.deepEqual(c.room.seats.map((x) => x.name), ['<img src=x>', 'Ana', 'ana 2']);
  assert.equal(c.room.seats[0].avatar, 'risa');
});
