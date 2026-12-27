// El servicio (server/) funcionando de verdad, y el juego (js/save/cloud.js) guardando en él desde varios equipos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createApp, MAX_BYTES, Stop } from '../server/app.js';
import { openDatabase } from '../server/database.js';
import { Limit } from '../server/limits.js';
import { about as aboutService, serviceFiles } from '../server/version.js';
import { progress as progressModule } from '../server/progress/index.js';
import { Owners } from '../server/progress/owners.js';
import { Progress } from '../server/progress/store.js';
import { Cloud } from '../js/save/cloud.js';
import { RELEASE } from '../js/app/release.js';
import { readCode, showCode } from '../js/save/save-code.js';
import { logGame, pending } from '../js/save/journal.js';
import { addPlay, addTime, readPlays } from '../js/rewards/plays.js';
import { PLAYS } from '../js/save/parts.js';
import { tryReplaced } from '../js/save/storage.js';

const NOW = JSON.parse(readFileSync('tests/avances/1.59.json', 'utf8')), ORIGIN = 'https://juego.cl', ROOM = '123456';
const ANA = 'AAAA1111', EVA = 'EEEE2222', LEO = '00001111';
const about = { name: 'Ana', avatar: 'risa', stars: 3, lines: ['Sin tour en curso'] }, box = (n) => ({ app: 'carioca', version: '1.60', data: { n } });
async function serve(t, { clock, code = ROOM } = {}) {
  const db = openDatabase(':memory:'), app = createApp({ db, code, origins: [ORIGIN], modules: [progressModule], clock });
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  t.after(() => { app.server.closeAllConnections(); app.server.close(); });
  const url = `http://localhost:${app.server.address().port}`;
  const call = async (method, path, { key, body, raw, from, headers = {} } = {}) => {
    const r = await fetch(url + path, { method, headers: { ...(key && { Authorization: `Bearer ${key}` }), ...(from && { 'X-Forwarded-For': `9.9.9.9, ${from}` }), ...headers }, body: raw ?? (body && JSON.stringify(body)) });
    const text = await r.text();
    return { status: r.status, headers: r.headers, ...(text && JSON.parse(text)) };
  };
  const put = (key, base, n, more) => call('PUT', '/v1/avance', { key, body: { base, box: box(n), about }, ...more });
  return { ...app, db, owners: new Owners(db, clock), progress: new Progress(db, clock), url, call, put };
}

test('cada avance se estrena con el código que inventó su equipo, y sólo se abre con él', async (t) => {
  const { db, call, put } = await serve(t);
  assert.equal((await call('GET', '/v1/avance', { key: ANA })).status, 401);
  assert.deepEqual([(await put(ANA, 0, 1)).rev, (await put(EVA, 0, 7)).rev], [1, 1]);
  assert.equal(JSON.stringify(db.prepare('SELECT * FROM owners').all()).includes(ANA), false);
  const got = await call('GET', '/v1/avance', { key: 'aaaa-1111' });
  assert.deepEqual([got.box, got.about.name], [box(1), 'Ana']);
  assert.equal((await call('GET', '/v1/avance?rev=1', { key: ANA })).box, undefined);
  for (const key of [undefined, 'corto', 'AAAA1112', ROOM]) assert.equal((await call('GET', '/v1/avance', { key })).status, 401);
  assert.equal((await put(LEO, 4, 1)).status, 401, 'un código que no existe sólo se estrena desde cero');
});

test('a los demás se los ve con el código de sala, y sólo a quienes también lo mostraron', async (t) => {
  const { call, put } = await serve(t), enter = (key, code) => call('POST', '/v1/jugadores', { key, body: { code } }), names = (x) => x.players.map((p) => [p.name, p.me]);
  await put(ANA, 0, 1); await put(LEO, 0, 1);
  await call('PUT', '/v1/avance', { key: EVA, body: { base: 0, box: box(1), about: { ...about, name: ' Eva\n' } } });
  assert.equal((await call('GET', '/v1/jugadores', { key: ANA })).status, 403);
  assert.deepEqual([(await enter(ANA, '000000')).status, (await enter(ANA)).status, (await enter('ZZZZ9999', ROOM)).status], [403, 403, 401]);
  assert.deepEqual(names(await enter(ANA, ROOM)), [['Ana', true]]);
  assert.deepEqual(names(await enter(EVA, ROOM)), [['Ana', false], ['Eva', true]]);
  assert.deepEqual(names(await call('GET', '/v1/jugadores', { key: ANA })), [['Ana', true], ['Eva', false]]);
  assert.equal((await call('GET', '/v1/jugadores', { key: LEO })).status, 403);
  // Quien se pasó a otro código no sale dos veces, salvo que otro equipo siga con el de antes.
  await call('POST', '/v1/salir', { key: EVA });
  assert.deepEqual(names(await call('GET', '/v1/jugadores', { key: ANA })), [['Ana', true]]);
  await call('GET', '/v1/avance', { key: EVA });
  assert.equal((await call('GET', '/v1/jugadores', { key: ANA })).players.length, 2);
  const shut = await serve(t, { code: '' });
  await shut.put(ANA, 0, 1);
  assert.equal((await shut.call('POST', '/v1/jugadores', { key: ANA, body: { code: '' } })).status, 503);
});

test('el código de sala no se puede adivinar probando', async (t) => {
  let now = 1e12;
  const { entry } = await serve(t, { clock: () => now });
  assert.deepEqual(entry.open(ROOM, 'casa'), {});
  for (let i = 0; i < 20; i++) assert.equal(entry.open(String(i), 'bot').stop, 401);
  assert.deepEqual([entry.open('x', 'bot').stop, entry.open(ROOM, 'bot').stop, entry.open(ROOM, 'otra')], [429, 429, {}]);
  for (let i = 0; i < 100; i++) entry.open('x', `bot ${i}`); // uno por dirección
  assert.deepEqual([entry.open(ROOM, 'nueva').stop, entry.open(ROOM, 'casa')], [429, {}]);
  now += 61 * 60000;
  assert.deepEqual([entry.open(ROOM, 'nueva'), entry.open(ROOM, 'bot'), entry.open(undefined, 'casa').stop], [{}, {}, 401]);
});

test('cada módulo va aparte: el servicio anda con cualquiera o con ninguno', async (t) => {
  for (const modules of [[], [({ entry }) => ({ 'POST /v1/otro': async ({ key, from, body }) => { const { stop } = entry.open(key, from); if (stop) throw new Stop(stop); return [201, await body()]; } })]]) {
    const { server } = createApp({ db: openDatabase(':memory:'), code: ROOM, origins: [], modules });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    t.after(() => { server.closeAllConnections(); server.close(); });
    const ask = (method, path, key) => fetch(`http://localhost:${server.address().port}${path}`, { method, headers: { Authorization: `Bearer ${key}` }, ...(method === 'POST' && { body: '{}' }) }).then((r) => r.status);
    assert.deepEqual([await ask('GET', '/salud'), await ask('GET', '/v1/avance', ANA), await ask('POST', '/v1/otro', ROOM), await ask('POST', '/v1/otro', 'x')], [200, 404, ...(modules.length ? [201, 401] : [404, 404])]);
  }
});

test('el servicio dice qué versión corre, y su huella cambia sólo si cambia algo que usa', async (t) => {
  const { server } = createApp({ db: openDatabase(':memory:'), code: ROOM, origins: [], modules: [], about: aboutService() });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  t.after(() => { server.closeAllConnections(); server.close(); });
  assert.deepEqual(await fetch(`http://localhost:${server.address().port}/salud`).then((r) => r.json()), { ok: true, version: RELEASE, huella: aboutService().huella });
  const used = serviceFiles(), copy = mkdtempSync(join(tmpdir(), 'servicio-'));
  t.after(() => rmSync(copy, { recursive: true }));
  for (const f of ['server/index.js', 'server/rooms/room.js', 'server/package-lock.json', 'js/engine/game.js', 'js/ai/cpu.js']) assert.ok(used.includes(f), f);
  assert.deepEqual(used.filter((f) => f.includes('/ui/') || f === 'js/app/release.js' || f.includes('node_modules')), []);
  for (const f of [...used, 'js/ui/menu.js']) { mkdirSync(dirname(join(copy, f)), { recursive: true }); cpSync(f, join(copy, f)); }
  const print = () => aboutService(copy).huella, first = print();
  assert.equal(first, aboutService().huella);
  appendFileSync(join(copy, 'js/ui/menu.js'), '// otra cosa');
  assert.equal(print(), first);
  appendFileSync(join(copy, 'js/engine/rules.js'), '// otra cosa');
  assert.notEqual(print(), first);
});

test('nadie pisa lo que no ha visto', async (t) => {
  const { call, put } = await serve(t);
  await put(ANA, 0, 1);
  const late = await put(ANA, 0, 2);
  assert.deepEqual([late.status, late.rev, late.box], [409, 1, box(1)]);
  assert.deepEqual([(await put(ANA, 1, 3)).rev, (await call('GET', '/v1/avance', { key: ANA })).box], [2, box(3)]);
  for (const [key, base] of [[ANA, 2], [EVA, 0]]) assert.deepEqual((await Promise.all([put(key, base, 4), put(key, base, 5)])).map((x) => x.status).sort(), [200, 409]);
});

test('límites: tamaño, forma, origen, códigos al azar, pedidos y avances nuevos', async (t) => {
  let now = 1e12;
  const { call, put, owners } = await serve(t, { clock: () => now }), send = (body) => call('PUT', '/v1/avance', { key: ANA, body });
  assert.equal((await call('PUT', '/v1/avance', { key: ANA, raw: 'x'.repeat(MAX_BYTES + 1) }).catch(() => ({ status: 413 }))).status, 413);
  for (const body of [{}, { base: -1, box: box(1), about }, { base: 0, box: [], about }, { base: 0, box: box(1) }, { base: 0, box: box(1), about: { ...about, lines: ['x'.repeat(81)] } }, { base: 0, box: box(1), about: { ...about, stars: '9' } }]) assert.equal((await send(body)).status, 400);
  for (const raw of ['{', 'null', '[]']) assert.equal((await call('PUT', '/v1/avance', { key: ANA, raw })).status, 400);
  assert.equal(owners.all().length, 0, 'lo que no sirve no estrena nada');
  assert.deepEqual([(await call('GET', '/otra')).status, (await call('POST', '/v1/avance', { key: ANA })).status, (await call('GET', '/__proto__')).status], [404, 404, 404]);
  await put(ANA, 0, 1);
  assert.equal((await call('GET', '/v1/avance', { key: ANA, headers: { Origin: 'https://otra.cl' } })).status, 403);
  const pre = await call('OPTIONS', '/v1/avance', { headers: { Origin: ORIGIN } });
  assert.deepEqual([pre.status, pre.headers.get('access-control-allow-origin'), pre.headers.get('access-control-allow-methods')], [204, ORIGIN, 'GET, PUT, POST']);
  for (let i = 0; i < 25; i++) await call('GET', '/v1/avance', { key: EVA });
  assert.equal((await call('GET', '/v1/avance', { key: EVA })).status, 429);
  assert.equal((await call('GET', '/v1/avance', { key: ANA })).status, 200, 'a quien tiene código no lo frena');
  for (let i = 0; i < 60; i++) await call('GET', '/v1/avance', { key: ANA });
  assert.equal((await call('GET', '/v1/avance', { key: ANA })).status, 429);
  now += 61000;
  assert.equal((await call('GET', '/v1/avance', { key: ANA })).status, 200);
  const born = (n, from) => put(`BBBB${String(n).padStart(4, '0')}`, 0, 1, { from }).then((x) => x.status);
  assert.deepEqual(await Promise.all(Array.from({ length: 9 }, (_, i) => born(i, 'bot'))).then((x) => x.sort()), [...Array(8).fill(200), 429]);
  for (let i = 0; i < 40; i++) await born(100 + i, `d${i}`);
  assert.equal(await born(999, 'otra'), 429, 'ni entre muchas direcciones');
  assert.equal((await call('GET', '/salud')).ok, true);
});

test('un límite se vacía con el tiempo', () => {
  let now = 0;
  const limit = new Limit(2, 100, () => now);
  assert.deepEqual([limit.full('a'), limit.take('a'), limit.take('a'), limit.full('a'), limit.take('a'), limit.take('b')], [false, true, true, true, false, true]);
  now = 100;
  assert.deepEqual([limit.full('a'), limit.take('a')], [false, true]);
});

test('quedan las últimas copias y una por día, y se puede volver a una', async (t) => {
  let now = Date.UTC(2027, 0, 1);
  const { owners, progress } = await serve(t, { clock: () => now }), { id } = owners.add(ANA);
  for (let day = 0; day < 60; day++) for (let i = 0; i < 5; i++) { now += 3600000 * (i ? 1 : 20); progress.write(id, day * 5 + i, box(day * 5 + i + 1), about); }
  const copies = progress.copies(id);
  assert.deepEqual(copies.slice(0, 12).map((x) => x.rev), Array.from({ length: 12 }, (_, i) => 300 - i));
  assert.ok(copies.length > 45 && copies.length < 62, String(copies.length));
  assert.ok(now - copies.at(-1).at < 47 * 86400000);
  assert.deepEqual(progress.copy(id, copies.at(-1).rev).box, box(copies.at(-1).rev));
  assert.equal(progress.copy(id, 1), null);
  const fresh = owners.renew(id);
  assert.deepEqual([owners.find(ANA), owners.find(fresh).id], [null, id]);
  progress.forget(id); owners.remove(id);
  assert.deepEqual([owners.all(), progress.copies(id)], [[], []]);
});

// ── El juego en dos equipos ─────────────────────────────────────────────
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
class Device {
  constructor(server, all = {}) { this.data = new Map(Object.entries(all).map(([k, v]) => [k, JSON.stringify(v)])); this.reloads = 0; this.playing = false; this.cloud = new Cloud({ server, canChange: () => !this.playing, onChange: () => { this.reloads++; this.changed = true; } }); }
  async use(fn) {
    globalThis.localStorage = { getItem: (k) => this.data.get(k) ?? null, setItem: (k, v) => this.data.set(k, String(v)), removeItem: (k) => this.data.delete(k) };
    const out = await fn(this.cloud);
    if (this.changed) { this.changed = false; tryReplaced(() => {}); await this.cloud.sync(); } // volvió a cargar
    return out;
  }
  sync() { return this.use((c) => c.sync()); }
  get all() { return Object.fromEntries([...this.data].map(([k, v]) => [k, JSON.parse(v)])); }
  set(key, value) { this.data.set(key, JSON.stringify(value)); }
  get code() { return showCode(this.all['carioca.enlace'].key); }
  follow(text) { return this.use(async (c) => { const found = await c.check(text); assert.equal(found.error, undefined); await c.use(found.key); return found; }); }
}

test('el avance se guarda solo, y con su código dos equipos quedan iguales sin que ninguno pierda', async (t) => {
  const { owners, url, server, call } = await serve(t), last = () => call('GET', '/v1/avance', { key: ipad.code });
  const ipad = new Device(url, { 'carioca.ajustes': { name: 'Tú' } }), phone = new Device(url, { 'carioca.ajustes': { name: 'Tú', volume: .3 }, 'carioca.estrellas': { ruby: ['normal'] } });
  await ipad.sync();
  assert.deepEqual([await ipad.use((c) => c.status()), owners.all().length], [null, 0], 'sin nada jugado no se crea nada');
  for (const [k, v] of Object.entries(NOW)) ipad.set(k, v);
  await ipad.sync();
  assert.deepEqual([ipad.reloads, (await last()).rev, (await last()).about.name], [0, 1, NOW['carioca.ajustes'].name]);
  assert.match(ipad.code, /^\w{4}-\w{4}$/);
  assert.match((await ipad.use((c) => c.check(ipad.code))).error, /de este equipo/);

  // El teléfono ya tenía lo suyo en línea, y sigue con el código del iPad.
  await phone.sync();
  const old = phone.code;
  assert.ok((await phone.follow(ipad.code.toLowerCase())).stars > 0);
  assert.deepEqual([phone.reloads, phone.code, readCode(old) === readCode(ipad.code)], [1, ipad.code, false]);
  assert.deepEqual([phone.all['carioca.ajustes'].name, phone.all['carioca.ajustes'].volume], [NOW['carioca.ajustes'].name, .3]);
  assert.deepEqual(phone.all['carioca.partida.torneo'], NOW['carioca.partida.torneo']);
  assert.deepEqual([owners.all().map((x) => x.moved), phone.all['carioca.enlace'].left], [[0, 1], undefined]);
  await ipad.sync();
  assert.deepEqual(ipad.all['carioca.estrellas'].ruby, ['normal']);
  const { rev } = await last();
  for (let i = 0; i < 3; i++) { await ipad.sync(); await phone.sync(); }
  assert.equal((await last()).rev, rev, 'sin cambios no se sube nada');

  // Juegan los dos sin conexión, y después se encuentran.
  ipad.set('carioca.estrellas', { ...ipad.all['carioca.estrellas'], grace: ['facil'] });
  ipad.data.delete('carioca.partida');
  phone.set('carioca.estrellas', { ...phone.all['carioca.estrellas'], arthur: ['experto'] });
  await phone.sync();
  ipad.playing = true;
  const reloads = ipad.reloads;
  await ipad.sync();
  assert.equal(ipad.reloads, reloads, 'a media partida no se cambia nada');
  ipad.playing = false;
  await ipad.sync(); await phone.sync(); await ipad.sync();
  for (const d of [ipad, phone]) assert.deepEqual([d.all['carioca.estrellas'].grace, d.all['carioca.estrellas'].arthur, d.all['carioca.partida']], [['facil'], ['experto'], undefined]);

  // Una versión más nueva en el otro equipo: éste espera, sin tocar nada.
  const now = await last();
  await call('PUT', '/v1/avance', { key: ipad.code, body: { base: now.rev, box: { ...now.box, version: `${RELEASE.split('.')[0]}.9999` }, about } });
  ipad.set('carioca.voz', { a: 'b' });
  const kept = ipad.all;
  await ipad.sync();
  assert.match(await ipad.use((c) => c.status().trouble), /Actualiza/);
  assert.deepEqual([ipad.all, (await last()).rev], [kept, now.rev + 1]);

  // Sin servicio se sigue jugando.
  server.closeAllConnections(); await new Promise((ok) => server.close(ok));
  await phone.sync();
  assert.match(await phone.use((c) => c.status().trouble), /al volver la conexión/);
  assert.match((await phone.use((c) => c.check(old))).error, /No se pudo llegar/);
  assert.match((await phone.use((c) => c.players())).error, /no hay conexión/);
});

test('si la primera respuesta se pierde, o el servicio pierde lo guardado, se arregla solo y con el mismo código', async (t) => {
  const { owners, progress, url } = await serve(t), ipad = new Device(url, NOW), ask = globalThis.fetch;
  globalThis.fetch = async (...x) => { await ask(...x); throw new TypeError('se cortó'); };
  await ipad.sync().finally(() => { globalThis.fetch = ask; });
  const { code } = ipad;
  assert.equal(owners.all().length, 1);
  await ipad.sync();
  assert.deepEqual([ipad.code, owners.all().length, await ipad.use((c) => c.status().trouble)], [code, 1, null]);
  const { id } = owners.find(code);
  progress.forget(id); owners.remove(id);
  await ipad.sync();
  assert.deepEqual([ipad.code, progress.about(owners.find(code).id).stars > 0], [code, true]);
});

test('se puede dejar de guardar en línea y volver, y el código de sala se escribe una vez', async (t) => {
  const { owners, url } = await serve(t), ipad = new Device(url, NOW), other = new Device(url), players = (d, code) => d.use((c) => c.players(code));
  await other.use((c) => c.turn(false));
  other.set('carioca.estrellas', { ruby: ['facil'] });
  await other.sync();
  assert.deepEqual([owners.all().length, await other.use((c) => c.status())], [0, { off: true }]);
  await other.use((c) => c.turn(true));
  await ipad.sync();
  const { code } = ipad;
  await ipad.use((c) => c.turn(false)); await ipad.use((c) => c.turn(true));
  assert.deepEqual([owners.all().length, ipad.code], [2, code]);
  assert.deepEqual(await players(ipad), { closed: true });
  assert.match((await players(ipad, '000000')).error, /no es el código de sala/);
  assert.equal((await players(ipad, ROOM)).players.length, 1);
  await players(other, ROOM);
  assert.equal((await players(ipad)).players.length, 2);
  await other.follow(code); // con otro código, el de sala no se vuelve a pedir
  assert.equal((await players(other)).players.length, 1);
  const wiped = new Device(url); // se borró el juego
  await wiped.follow(code);
  await ipad.sync();
  assert.deepEqual(wiped.all['carioca.estrellas'], ipad.all['carioca.estrellas']);
});

test('las partidas jugadas y la fecha de la última llegan a los demás, también lo jugado sin conexión', async (t) => {
  const T = Date.parse('2026-12-26T18:00:00Z'), { url, call, put } = await serve(t, { clock: () => T });
  const ipad = new Device(url, { ...NOW, [PLAYS]: addPlay({ since: T - 9e6, by: {} }, 'IPAD', T - 8e6) }), mine = async () => (await ipad.use((c) => c.players(ROOM))).players.find((p) => p.me);
  const only = ({ games, since, played, at }) => ({ games, since, played, at });
  await ipad.sync();
  assert.deepEqual(only(await mine()), { games: 1, since: T - 9e6, played: T - 8e6, at: T }); // la fecha es la de la partida, no la de cuando se guardó
  const phone = new Device(url);
  await phone.follow(ipad.code);
  navigator.onLine = false;
  for (const [d, id, at] of [[ipad, 'IPAD', 5e6], [phone, 'FONO', 4e6], [phone, 'FONO', 3e6]]) { d.set(PLAYS, addPlay(d.all[PLAYS], id, T - at)); await d.sync(); }
  assert.equal((await ipad.use((c) => c.status())).plays.games, 2);
  navigator.onLine = true;
  for (let i = 0; i < 2; i++) { await phone.sync(); await ipad.sync(); }
  for (const d of [ipad, phone]) { const { games, since, played } = readPlays(d.all[PLAYS]); assert.deepEqual({ games, since, played }, { games: 4, since: T - 9e6, played: T - 3e6 }); }
  assert.deepEqual(only(await mine()), { games: 4, since: T - 9e6, played: T - 3e6, at: T });
  // El tiempo, igual: cada equipo suma el suyo sin conexión, y al volver queda la suma, una sola vez.
  navigator.onLine = false;
  ipad.set(PLAYS, addTime({ ...ipad.all[PLAYS], timed: T - 2e6 }, 'IPAD', 3600000, T)); await ipad.sync();
  phone.set(PLAYS, addTime(phone.all[PLAYS], 'FONO', 1800000, T)); await phone.sync();
  navigator.onLine = true;
  for (let i = 0; i < 2; i++) { await phone.sync(); await ipad.sync(); }
  const { time, timed, played } = await mine();
  assert.deepEqual({ time, timed, played }, { time: 5400000, timed: T - 2e6, played: T - 3e6 });
  // Un equipo en una versión anterior no las manda: se dice que no se sabe. Y una fecha adelantada queda en la de ahora.
  await put(ANA, 0, 1);
  assert.deepEqual(only((await call('GET', '/v1/avance', { key: ANA })).about), { games: null, since: null, played: null, at: T });
  assert.equal((await call('GET', '/v1/avance', { key: ANA })).about.time, null);
  await call('PUT', '/v1/avance', { key: ANA, body: { base: 1, box: box(2), about: { ...about, games: 3, since: -4, played: T + 9e9 } } });
  assert.deepEqual(only((await call('GET', '/v1/avance', { key: ANA })).about), { games: 3, since: null, played: T, at: T });
});

test('la lista dice de quién es cada código: sirve para recuperarlo, y sólo la ve la familia', async (t) => {
  const { db, owners, url, call, put } = await serve(t), ipad = new Device(url, NOW), other = new Device(url, { 'carioca.estrellas': { ruby: ['facil'] } }), wiped = new Device(url);
  await put(LEO, 0, 1); // alguien de afuera: de su código queda sólo la huella
  await ipad.sync(); await other.sync();
  assert.deepEqual(owners.all().map((x) => x.shown), [null, null, null]);
  await ipad.use((c) => c.players(ROOM));
  other.set('carioca.sala', ROOM); // lo puso en el multijugador, sin abrir la lista
  await other.sync();
  const { players } = await ipad.use((c) => c.players());
  assert.deepEqual(players.map((p) => [showCode(p.code), p.name, p.avatar, p.me]), [[ipad.code, 'Ana', 'lentes', true], [other.code, '', 'risa', false]]);
  assert.ok(!JSON.stringify(db.prepare('SELECT * FROM owners').all()).includes(LEO));
  assert.equal((await call('GET', '/v1/jugadores', { key: LEO })).status, 403);
  // Se borró el juego: con el código de la lista vuelve todo, y antes se dice de quién es.
  const found = await wiped.follow(showCode(players[0].code));
  assert.deepEqual([found.name, wiped.all['carioca.partida.torneo']], ['Ana', NOW['carioca.partida.torneo']]);
  // Un código nuevo reemplaza al de la lista.
  const { id } = owners.find(ipad.code), fresh = owners.renew(id);
  assert.deepEqual([owners.get(id).shown, owners.find(ipad.code)], [fresh, null]);
});

test('una base de la 1.63 se abre igual: nada se pierde, y el código aparece cuando su equipo vuelve', () => {
  const db = openDatabase(':memory:'), hash = (x) => createHash('sha256').update(x).digest('hex');
  db.exec('CREATE TABLE owners (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, since INTEGER NOT NULL, family INTEGER NOT NULL DEFAULT 0, moved INTEGER NOT NULL DEFAULT 0) STRICT');
  for (const [code, family] of [[ANA, 1], [EVA, 0]]) db.prepare('INSERT INTO owners (code, since, family) VALUES (?, 5, ?)').run(hash(code), family);
  new Owners(db);
  const owners = new Owners(db); // y otra vez, al reiniciar
  assert.deepEqual(owners.all().map((x) => ({ ...x })), [{ id: 1, family: 1, moved: 0, shown: null }, { id: 2, family: 0, moved: 0, shown: null }]);
  assert.deepEqual([owners.find(ANA).id, owners.find(EVA).id], [1, 2]);
  assert.deepEqual(owners.all().map((x) => x.shown), [ANA, null]);
});

test('el diario de lo jugado se envía al igualar, sólo de la familia, y sin conexión espera', async (t) => {
  const { db, url } = await serve(t), ipad = new Device(url, NOW), rows = () => db.prepare('SELECT device, id, result FROM games ORDER BY n').all().map((x) => [x.id, x.result]), left = () => pending(ipad.all['carioca.diario']);
  const play = (id, end) => ipad.set('carioca.diario', logGame(ipad.all['carioca.diario'], { id, mode: 'clasica', v: '1.91', kit: 'iPad', tz: -180 }, { level: 'normal', tally: 'copa', round: 2, rounds: 8, ...(end && { end }) }, Date.now(), 60000));
  play('A', 'won');
  await ipad.sync();
  assert.deepEqual([rows(), left().games.length, await ipad.use((c) => c.status().trouble)], [[], 1, null], 'de quien no mostró el código de sala no se recibe');
  await ipad.use((c) => c.players(ROOM));
  play('B');
  await ipad.sync();
  assert.deepEqual([rows(), left(), ipad.all['carioca.diario'].games.map((x) => x.id)], [[['A', 'won'], ['B', null]], null, ['B']]);
  const { onLine } = navigator;
  navigator.onLine = false; play('B', 'lost'); play('C');
  await ipad.sync();
  assert.equal(left().games.length, 2);
  navigator.onLine = onLine;
  // La respuesta se pierde: se envía de nuevo, y no queda dos veces.
  const ask = globalThis.fetch;
  globalThis.fetch = async (...x) => { const r = await ask(...x); if (x[0].endsWith('/diario')) throw new TypeError('se cortó'); return r; };
  await ipad.sync().finally(() => { globalThis.fetch = ask; });
  assert.deepEqual([rows().length, left().games.length, await ipad.use((c) => c.status().trouble)], [3, 2, null]);
  await ipad.sync();
  assert.deepEqual([rows(), left()], [[['A', 'won'], ['B', 'lost'], ['C', null]], null]);
});

test('con un servicio de antes, que no recibe el diario, el avance se guarda igual', async (t) => {
  const { url } = await serve(t), ipad = new Device(url, { ...NOW, 'carioca.diario': logGame(null, { id: 'A', mode: 'clasica' }, { end: 'won' }, Date.now(), 1000) }), ask = globalThis.fetch;
  let tries = 0;
  globalThis.fetch = (...x) => (x[0].endsWith('/diario') ? (tries++, Promise.resolve(new Response('{"error":404}', { status: 404 }))) : ask(...x));
  try { await ipad.sync(); await ipad.sync(); } finally { globalThis.fetch = ask; }
  assert.deepEqual([tries, await ipad.use((c) => c.status().trouble), ipad.all['carioca.diario'].games.length], [1, null, 1], 'no se insiste cada dos minutos');
});
