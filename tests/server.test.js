// El servicio (server/) funcionando de verdad, y el juego (js/app/cloud.js) guardando en él desde dos equipos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createApp, MAX_BYTES } from '../server/app.js';
import { openDatabase } from '../server/players.js';
import { progress as progressModule } from '../server/progress/index.js';
import { Progress } from '../server/progress/store.js';
import { Cloud } from '../js/app/cloud.js';
import { RELEASE } from '../js/app/release.js';
import { readAll, tryReplaced } from '../js/app/storage.js';

const NOW = JSON.parse(readFileSync('tests/avances/1.59.json', 'utf8')), ORIGIN = 'https://juego.cl';
const about = { avatar: 'risa', stars: 3, lines: ['Sin tour en curso'] }, box = (n) => ({ app: 'carioca', version: '1.60', data: { n } });
async function serve(t, clock) {
  const db = openDatabase(':memory:'), app = createApp({ db, origins: [ORIGIN], modules: [progressModule], clock });
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  t.after(() => { app.server.closeAllConnections(); app.server.close(); });
  const host = `localhost:${app.server.address().port}`;
  const call = async (method, path, { code, body, raw, headers = {} } = {}) => {
    const r = await fetch(`http://${host}${path}`, { method, headers: { ...(code && { Authorization: `Bearer ${code}` }), ...headers }, body: raw ?? (body && JSON.stringify(body)) });
    const text = await r.text();
    return { status: r.status, headers: r.headers, ...(text && JSON.parse(text)) };
  };
  return { ...app, progress: new Progress(db, clock), host, call };
}

test('cada quien entra con su código y ve sólo su avance; de los demás, cómo van', async (t) => {
  const { players, call } = await serve(t), ana = players.add('Ana'), eva = players.add('Eva');
  assert.match(ana, /^([0-9A-HJKMNP-TV-Z]{4}-){4}[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.equal(JSON.stringify(players.db.prepare('SELECT * FROM players').all()).includes(ana), false);
  assert.deepEqual([(await call('GET', '/v1/avance', { code: ana })).rev, (await call('GET', '/v1/jugadores', { code: ana })).players], [0, []]);
  const saved = await call('PUT', '/v1/avance', { code: ana, body: { base: 0, box: box(1), about } });
  assert.deepEqual([saved.status, saved.rev, saved.name], [200, 1, 'Ana']);
  assert.deepEqual((await call('GET', '/v1/avance', { code: ana.toLowerCase().replaceAll('-', '_') })).box, box(1));
  assert.equal((await call('GET', '/v1/avance?rev=1', { code: ana })).box, undefined);
  assert.equal((await call('GET', '/v1/avance', { code: eva })).box, undefined);
  const list = (await call('GET', '/v1/jugadores', { code: eva })).players;
  assert.deepEqual(list.map(({ at, ...x }) => x), [{ name: 'Ana', me: false, ...about }]);
  for (const code of [undefined, 'corto', 'ABCD-EFGH-JKMN-PQRS-TVWX']) for (const path of ['/v1/avance', '/v1/jugadores']) assert.equal((await call('GET', path, { code })).status, 401);
  const fresh = players.renew(players.find(ana).id);
  assert.deepEqual([(await call('GET', '/v1/avance', { code: ana })).status, (await call('GET', '/v1/avance', { code: fresh })).rev], [401, 1]);
});

test('cada módulo va aparte: el servicio anda con cualquiera o con ninguno', async (t) => {
  for (const modules of [[], [() => ({ 'GET /v1/otro': ({ player }) => ({ hola: player.name }) })]]) {
    const { server, players } = createApp({ db: openDatabase(':memory:'), origins: [], modules });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    t.after(() => { server.closeAllConnections(); server.close(); });
    const get = (path, code) => fetch(`http://localhost:${server.address().port}${path}`, { headers: { Authorization: `Bearer ${code}` } }).then((r) => r.status), code = players.add('Ana');
    assert.deepEqual([await get('/salud'), await get('/v1/avance', code), await get('/v1/otro', code), await get('/v1/otro', 'x')], [200, 404, modules.length ? 200 : 404, modules.length ? 401 : 404]);
  }
});

test('nadie pisa lo que no ha visto', async (t) => {
  const { players, call } = await serve(t), code = players.add('Ana'), put = (base, n) => call('PUT', '/v1/avance', { code, body: { base, box: box(n), about } });
  await put(0, 1);
  const late = await put(0, 2);
  assert.deepEqual([late.status, late.rev, late.box], [409, 1, box(1)]);
  assert.deepEqual([(await put(1, 3)).rev, (await call('GET', '/v1/avance', { code })).box], [2, box(3)]);
  const both = await Promise.all([put(2, 4), put(2, 5)]);
  assert.deepEqual(both.map((x) => x.status).sort(), [200, 409]);
});

test('límites: tamaño, forma, origen, códigos al azar y pedidos', async (t) => {
  let now = 1e12;
  const { players, call } = await serve(t, () => now), code = players.add('Ana'), put = (body) => call('PUT', '/v1/avance', { code, body });
  assert.equal((await call('PUT', '/v1/avance', { code, raw: 'x'.repeat(MAX_BYTES + 1) }).catch(() => ({ status: 413 }))).status, 413);
  for (const body of [{}, { base: -1, box: box(1), about }, { base: 0, box: [], about }, { base: 0, box: box(1) }, { base: 0, box: box(1), about: { ...about, lines: ['x'.repeat(81)] } }, { base: 0, box: box(1), about: { ...about, stars: '9' } }]) assert.equal((await put(body)).status, 400);
  assert.equal((await call('PUT', '/v1/avance', { code, raw: '{' })).status, 400);
  assert.deepEqual([(await call('GET', '/otra')).status, (await call('POST', '/v1/avance', { code })).status, (await call('GET', '/__proto__')).status], [404, 404, 404]);
  assert.equal((await call('GET', '/v1/avance', { code, headers: { Origin: 'https://otra.cl' } })).status, 403);
  const pre = await call('OPTIONS', '/v1/avance', { headers: { Origin: ORIGIN } });
  assert.deepEqual([pre.status, pre.headers.get('access-control-allow-origin')], [204, ORIGIN]);
  for (let i = 0; i < 25; i++) await call('GET', '/v1/avance', { code: 'ABCD-EFGH-JKMN-PQRS-0000' });
  assert.equal((await call('GET', '/v1/avance', { code: 'ABCD-EFGH-JKMN-PQRS-0000' })).status, 429);
  assert.equal((await call('GET', '/v1/avance', { code })).status, 200, 'a quien tiene código no lo frena');
  for (let i = 0; i < 60; i++) await call('GET', '/v1/avance', { code });
  assert.equal((await call('GET', '/v1/avance', { code })).status, 429);
  now += 61000;
  assert.equal((await call('GET', '/v1/avance', { code })).status, 200);
  assert.equal((await call('GET', '/salud')).ok, true);
});

test('quedan las últimas copias y una por día, y se puede volver a una', async (t) => {
  let now = Date.UTC(2027, 0, 1);
  const { players, progress } = await serve(t, () => now), { id } = players.find(players.add('Ana'));
  for (let day = 0; day < 60; day++) for (let i = 0; i < 5; i++) { now += 3600000 * (i ? 1 : 20); progress.write(id, day * 5 + i, box(day * 5 + i + 1), about); }
  const copies = progress.copies(id);
  assert.deepEqual(copies.slice(0, 12).map((x) => x.rev), Array.from({ length: 12 }, (_, i) => 300 - i));
  assert.ok(copies.length > 45 && copies.length < 62, String(copies.length));
  assert.ok(now - copies.at(-1).at < 47 * 86400000);
  assert.deepEqual(progress.copy(id, copies.at(-1).rev).box, box(copies.at(-1).rev));
  assert.equal(progress.copy(id, 1), null);
});

// ── El juego en dos equipos ─────────────────────────────────────────────
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
class Device {
  constructor(all = {}) { this.data = new Map(Object.entries(all).map(([k, v]) => [k, JSON.stringify(v)])); this.reloads = 0; this.playing = false; this.cloud = new Cloud({ canChange: () => !this.playing, onChange: () => { this.reloads++; this.changed = true; } }); }
  async use(fn) {
    globalThis.localStorage = { getItem: (k) => this.data.get(k) ?? null, setItem: (k, v) => this.data.set(k, String(v)), removeItem: (k) => this.data.delete(k) };
    const out = await fn(this.cloud);
    if (this.changed) { this.changed = false; tryReplaced(() => {}); await this.cloud.sync(); } // volvió a cargar
    return out;
  }
  sync() { return this.use((c) => c.sync()); }
  get all() { return Object.fromEntries([...this.data].map(([k, v]) => [k, JSON.parse(v)])); }
  set(key, value) { this.data.set(key, JSON.stringify(value)); }
  join(text) { return this.use(async (c) => { const found = await c.check(text); assert.equal(found.error, undefined); await c.connect(found); return found; }); }
}

test('dos equipos de la misma persona quedan iguales, sin que ninguno pierda', async (t) => {
  const { players, call, host, server } = await serve(t), code = players.add('Ana'), text = `http://${host}/${code}`;
  const ipad = new Device(NOW), phone = new Device({ 'carioca.ajustes': { name: 'Tú', volume: .3 }, 'carioca.estrellas': { ruby: ['normal'] } });
  assert.equal((await ipad.join(text)).stars, null);
  assert.deepEqual([ipad.reloads, (await call('GET', '/v1/avance', { code })).rev], [0, 1]);
  assert.ok((await phone.join(text)).stars > 0);
  assert.equal(phone.reloads, 1);
  assert.deepEqual([phone.all['carioca.ajustes'].name, phone.all['carioca.ajustes'].volume], ['Ana', .3]);
  assert.deepEqual(phone.all['carioca.partida.torneo'], NOW['carioca.partida.torneo']);
  await ipad.sync();
  assert.deepEqual(ipad.all['carioca.estrellas'].ruby, ['normal']);
  const { rev } = await call('GET', '/v1/avance', { code });
  for (let i = 0; i < 3; i++) { await ipad.sync(); await phone.sync(); }
  assert.equal((await call('GET', '/v1/avance', { code })).rev, rev, 'sin cambios no se sube nada');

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
  const last = await call('GET', '/v1/avance', { code });
  await call('PUT', '/v1/avance', { code, body: { base: last.rev, box: { ...last.box, version: `${RELEASE.split('.')[0]}.9999` }, about } });
  ipad.set('carioca.voz', { a: 'b' });
  const kept = ipad.all;
  await ipad.sync();
  assert.match(await ipad.use((c) => c.status().trouble), /Actualiza/);
  assert.deepEqual([ipad.all, (await call('GET', '/v1/avance', { code })).rev], [kept, last.rev + 1]);

  // Sin servidor se sigue jugando.
  server.closeAllConnections(); await new Promise((ok) => server.close(ok));
  await phone.sync();
  assert.match(await phone.use((c) => c.status().trouble), /al volver la conexión/);
  assert.match((await phone.use((c) => c.check(text))).error, /No se pudo llegar/);
});
