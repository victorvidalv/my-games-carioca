// La sala por la red de verdad: el servicio andando y conexiones que se portan bien, mal y muy mal.
// Necesita lo que usa el servidor:  npm ci --prefix server
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/database.js';
import { VERSION, newId } from '../js/modes/online/protocol.js';

const installed = existsSync('server/node_modules/ws'), options = installed ? {} : { skip: 'falta: npm ci --prefix server' };
const { WebSocket } = installed ? await import('../server/node_modules/ws/wrapper.mjs') : {}, { openRooms } = installed ? await import('../server/rooms/index.js') : {};
const { MAX_WAITING } = installed ? await import('../server/rooms/socket.js') : {};
const CODE = '246810', ORIGIN = 'https://juego.cl', pause = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function serve(t, { code = CODE, dir = mkdtempSync(join(tmpdir(), 'sala-')) } = {}) {
  const { server, entry } = createApp({ db: openDatabase(':memory:'), code, origins: [ORIGIN], modules: [] }), rooms = openRooms({ server, entry, dir });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  let open = true;
  const stop = () => { if (!open) return; open = false; rooms.close(); server.closeAllConnections(); server.close(); };
  t.after(() => { stop(); rmSync(dir, { recursive: true, force: true }); });
  /** Una conexión: guarda lo que llega y deja esperarlo. */
  const connect = ({ origin = ORIGIN, from = '1.1.1.1', path = '/rooms' } = {}) => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}${path}`, { origin, headers: { 'X-Forwarded-For': from } }), got = [], c = { ws, got, closed: false, status: 101 };
    ws.on('message', (raw) => got.push(JSON.parse(raw)));
    ws.on('close', () => { c.closed = true; });
    ws.on('unexpected-response', (_, res) => { c.status = res.statusCode; c.closed = true; });
    ws.on('error', () => { c.closed = true; });
    c.send = (m) => ws.send(typeof m === 'string' ? m : JSON.stringify(m));
    c.until = async (fn) => { for (let i = 0; i < 300; i++) { const x = fn(c); if (x) return x; await pause(10); } throw new Error(`no llegó: ${fn}`); };
    c.wait = (kind) => c.until(() => got.findLast((m) => m.t === kind));
    c.ready = new Promise((ok) => { ws.on('open', ok); ws.on('close', ok); ws.on('error', ok); });
    return c;
  };
  const enter = async (more = {}, where) => { const c = connect(where); await c.ready; c.id = more.id ?? newId(); c.send({ t: 'hello', v: VERSION, id: c.id, code: CODE, who: { name: 'Ana', avatar: 'risa' }, ...more }); return c; };
  return { connect, enter, rooms, dir, stop };
}

test('con el código se entra, y dos personas empiezan una partida', options, async (t) => {
  const { enter } = await serve(t), ana = await enter();
  await ana.wait('room'); // abre la sala quien llega primero
  const leo = await enter({ who: { name: 'Leo', avatar: 'barba' } });
  await ana.until((c) => c.got.findLast((m) => m.t === 'room')?.room.seats.length === 2);
  assert.deepEqual((await leo.wait('room')).room.seats.map((x) => x.name), ['Leo', 'Ana']);
  leo.send({ t: 'start' });
  assert.equal((await leo.wait('no')).text, 'Empieza quien abrió la sala.');
  ana.send({ t: 'start' });
  const mine = await ana.wait('play'), his = await leo.wait('play');
  assert.equal(mine.state.players.length, 3);
  // Nada de lo que viaja trae cartas ajenas, ni el secreto de la otra persona.
  assert.ok(mine.state.hands[1].every((c) => c.hidden) && mine.state.stock.every((c) => c.hidden));
  assert.ok(!JSON.stringify(leo.got).includes(ana.id) && !JSON.stringify(ana.got).includes(leo.id));
  assert.ok(his.state.hands[0].every((c) => !c.hidden));
});

test('sin código válido no se ve nada, y probar muchos no deja afuera a quien ya juega', options, async (t) => {
  const { enter } = await serve(t), ana = await enter({}, { from: 'casa' });
  await ana.wait('welcome');
  for (const code of ['111111', 246810, null, '', { length: 6 }, `${CODE} `]) {
    const bad = await enter({ code }, { from: 'otro' });
    await bad.until((c) => c.closed);
    assert.deepEqual(bad.got, [{ t: 'bye', why: 'code' }]);
  }
  // Desde muchas direcciones, hasta agotar los intentos de todas.
  await Promise.all(Array.from({ length: 110 }, async (_, i) => { const c = await enter({ code: String(100000 + i) }, { from: `bot${i % 11}` }); await c.until((x) => x.closed); }));
  const late = await enter({}, { from: 'nueva' });
  await late.until((c) => c.closed);
  assert.deepEqual(late.got, [{ t: 'bye', why: 'tries' }]);
  // Ana cambia de red en medio del ataque: vuelve a su puesto con su secreto.
  ana.ws.terminate();
  const back = await enter({ id: ana.id }, { from: 'celular' });
  assert.equal((await back.wait('room')).room.seats[0].name, 'Ana');
});

test('sin ROOM_CODE la sala está cerrada para todos', options, async (t) => {
  const { enter } = await serve(t, { code: '' });
  for (const code of [CODE, '', undefined]) { const c = await enter({ code }); await c.until((x) => x.closed); assert.deepEqual(c.got, [{ t: 'bye', why: 'closed' }]); }
});

test('lo que no es del juego se corta, sin botar el servicio', options, async (t) => {
  const { connect, enter } = await serve(t);
  for (const [where, status] of [[{ origin: 'https://otra.cl' }, 403], [{ origin: undefined }, 101], [{ path: '/otra' }, 404]]) {
    if (where.origin === undefined && !where.path) continue;
    const c = connect(where); await c.until((x) => x.closed); assert.equal(c.status, status);
  }
  for (const junk of ['hola', '{', 'null', '[]', '{"t":5}', '{"t":"start"}', JSON.stringify({ t: 'hello', x: 'x'.repeat(5000) })]) {
    const c = connect(); await c.ready; c.send(junk);
    if (junk !== 'null' && junk !== '[]' && junk !== '{"t":5}') await c.until((x) => x.closed);
    c.ws.terminate();
  }
  const old = await enter({ v: 0 }), stale = await enter({ v: VERSION + 1 }), odd = await enter({ id: 'yo' });
  for (const [c, why] of [[old, 'old'], [stale, 'stale'], [odd, 'code']]) { await c.until((x) => x.closed); assert.equal(c.got[0].why, why); }
  const flood = await enter(); await flood.wait('welcome');
  for (let i = 0; i < 60; i++) flood.send({ t: 'ping' });
  await flood.until((x) => x.closed);
  const fine = await enter(); await fine.wait('welcome');
  for (const m of [{ t: 'act' }, { t: 'act', action: { type: '__proto__' } }, { t: 'setup', rival: ['a'], level: {} }, { t: 'nada' }, { t: 'ready' }]) fine.send(m);
  fine.send({ t: 'ping' });
  await fine.wait('pong');
  assert.equal(fine.closed, false);
});

test('muchas conexiones que no saludan no tapan la entrada', options, async (t) => {
  const { connect, enter } = await serve(t), idle = Array.from({ length: MAX_WAITING + 15 }, () => connect());
  await Promise.all(idle.map((c) => c.ready));
  const ana = await enter();
  await ana.wait('welcome');
  assert.ok(idle.filter((c) => c.closed).length >= 15);
});

test('el mismo equipo en dos partes: queda la última. Y un reinicio no corta la partida', options, async (t) => {
  const one = await serve(t), ana = await one.enter(), leo = await one.enter({ who: { name: 'Leo', avatar: 'barba' } });
  await ana.until((c) => c.got.findLast((m) => m.t === 'room')?.room.seats.length === 2);
  const again = await one.enter({ id: leo.id, who: { name: 'Leo', avatar: 'barba' } });
  await leo.until((c) => c.closed);
  assert.equal(leo.got.at(-1).why, 'moved');
  await again.wait('room');
  ana.send({ t: 'start' });
  const before = await again.wait('play');
  one.stop();
  assert.ok(!readFileSync(join(one.dir, 'sala.json'), 'utf8').includes(CODE), 'el código no se escribe en ninguna parte');
  const two = await serve(t, { dir: one.dir }), back = await two.enter({ id: leo.id });
  const after = await back.wait('play');
  assert.deepEqual(after.state.hands[0], before.state.hands[0]);
});
