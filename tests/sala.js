// La sala completa, con navegadores de verdad jugando entre ellos y una red mala entre medio:  node tests/sala.js
//   PERSONAS=3 MESA=4 PUNTAJE=torneo DEMORA=300 CORTES=1 VUELTAS=1 node tests/sala.js
// EQUIPOS=1 o EQUIPOS=2, con MESA=4: dos contra dos, y quien abre la sala juega con esa persona; EQUIPOS=cpu: con una CPU.
// RONDAS: cuántas se juegan, para una partida corta. DEMORA: ms que tarda cada mensaje. CORTES=1: cada tanto a alguien se le corta, se le congela la red o se le recarga la app.
// AUSENCIA=1, con RONDAS=2: a alguien se le corta mirando el resumen de la primera ronda y vuelve cuando la partida ya terminó.
// Necesita Playwright (NODE_PATH=$(npm root -g)) y las dependencias del servidor (npm ci --prefix server). No es parte de `npm test`.
import { createRequire } from 'node:module';
import { createServer, connect } from 'node:net';
import { createServer as createHttp } from 'node:http';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, normalize } from 'node:path';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { openDatabase } from '../server/database.js';
import { progress } from '../server/progress/index.js';
import { openRooms } from '../server/rooms/index.js';
import { TIMES } from '../server/rooms/room.js';
import { Cpu } from '../js/ai/cpu.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';
import { placesOf, sidesOf } from '../js/pairs/teams.js';
import { Game } from '../js/engine/game.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const { PERSONAS = 2, MESA = 3, PUNTAJE = 'clasica', DEMORA = 0, CORTES = 0, SEGUNDOS = 170, RAPIDEZ = 12, RONDAS = 8, AUSENCIA = 0, EQUIPOS = '' } = process.env;
GAME_ROUNDS.splice(+RONDAS);
const CODE = '246810', WHO = [['Victoria', 'barba', { width: 1180, height: 820 }], ['Ana', 'rubia', { width: 820, height: 1180 }], ['Leo', 'jockey', { width: 390, height: 844 }]].slice(0, +PERSONAS);
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), listen = (s) => new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(s.address().port)));

// El juego y la sala, en este mismo proceso para poder mirar la partida entera.
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.wav': 'audio/wav', '.m4a': 'audio/mp4' };
const site = createHttp((req, res) => {
  const path = normalize(req.url.split('?')[0]).replace(/^\/$/, '/index.html');
  try { const body = readFileSync(`.${path}`); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'text/plain' }); res.end(body); } catch { res.writeHead(404); res.end(); }
});
const sitePort = await listen(site), dir = mkdtempSync(join(tmpdir(), 'sala-')), db = openDatabase(dir), { server: http, entry } = createApp({ db, code: CODE, modules: [progress], origins: [`http://localhost:${sitePort}`] });
const roomPort = await listen(http), quick = Object.fromEntries(Object.entries(TIMES).map(([k, ms]) => [k, Math.round(ms / (k === 'intro' || k === 'grace' ? 4 : k === 'idle' || k === 'lobby' || k === 'recess' ? 1 : +RAPIDEZ))]));
const { hall, close } = openRooms({ server: http, entry, dir, times: quick });

/** La red de una persona: demora lo que pasa, se corta (cut) o deja de pasar sin avisar (freeze). */
async function network() {
  const pairs = new Set(), net = { frozen: false, down: false, bad: 0 }; // bad: hasta cuándo es normal que vea algo atrasado
  const server = createServer((a) => {
    if (net.down) return a.destroy();
    const b = connect(roomPort, '127.0.0.1'), pair = [a, b];
    pairs.add(pair);
    for (const [x, y] of [[a, b], [b, a]]) {
      x.on('data', (d) => setTimeout(() => { if (!net.frozen) y.write(d); }, +DEMORA));
      x.on('error', () => {}); x.on('close', () => { if (!net.frozen) y.destroy(); pairs.delete(pair); });
    }
  });
  net.port = await listen(server);
  net.cut = (ms) => { net.down = true; net.bad = Date.now() + ms + 9000; for (const p of pairs) for (const x of p) x.destroy(); setTimeout(() => { net.down = false; }, ms); };
  net.freeze = (ms) => { net.frozen = true; net.bad = Date.now() + ms + 9000; setTimeout(() => { net.frozen = false; for (const p of pairs) for (const x of p) x.destroy(); }, ms); };
  net.close = () => server.close();
  return net;
}

/** Qué jugador de la partida es esa persona, o -1. */
const playerOf = (name) => hall.room?.playerOf(hall.room.data.seats.find((x) => x.name === name)?.id) ?? -1;
const browser = await chromium.launch(), people = [];
for (const [name, avatar, viewport] of WHO) {
  const net = await network(), context = await browser.newContext({ viewport, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => { if (m.type() === 'error' && !/WebSocket|ERR_/.test(m.text())) errors.push(m.text()); });
  const brain = new Cpu('normal');
  await context.exposeFunction('advice', () => { // qué botaría una CPU en su lugar
    const { room } = hall, seat = playerOf(name), s = room?.s;
    if (!s || s.turn !== seat || s.phase !== 'play') return null;
    const action = brain.next(room.game.view(seat));
    return action.type === 'discard' ? action.card : null;
  });
  await context.route('**/js/app/server.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `export const SERVER = 'http://localhost:${net.port}';` }));
  await page.addInitScript(([n, a]) => {
    window.wire = []; // lo último que pasó con la conexión, por si algo falla
    const note = (x) => { wire.push(`${Math.round(performance.now())} ${x}`); if (wire.length > 25) wire.shift(); };
    window.WebSocket = class extends WebSocket {
      constructor(...x) { super(...x); note('abre'); for (const t of ['open', 'close']) this.addEventListener(t, () => note(t)); this.addEventListener('message', ({ data }) => { const m = JSON.parse(data); note(`< ${m.t} ${m.why ?? ''} ${m.events ? `${m.seq} ${m.events.map((e) => e.type)} ${m.state.phase}` : ''}`); }); }
      send(x) { note(`> ${JSON.parse(x).t}`); super.send(x); }
    };
    const later = window.setTimeout; // las esperas de la mesa, cuatro veces más cortas; los plazos de la conexión, iguales
    window.setTimeout = (fn, ms, ...rest) => later(fn, ms < 4500 ? ms / 4 : ms, ...rest);
    if (!localStorage.getItem('carioca.ajustes')) localStorage.setItem('carioca.ajustes', JSON.stringify({ name: n, avatar: a, paused: true }));
  }, [name, avatar]);
  people.push({ name, page, net, errors, context });
}
const go = async ({ page }) => {
  await page.goto(`http://localhost:${sitePort}/`);
  await page.waitForSelector('.menu');
  await wait(200);
  for (let i = 0; i < 8 && await page.locator('dialog[open]').count(); i++) { await page.locator('dialog[open] .btn').last().click(); await wait(150); } // los premios que esperaban
  await page.click('.scoring label:last-child');
  await page.waitForFunction(() => document.querySelector('.join p'));
  if (await page.locator('.digits .dot').count()) return page.click('.go:not([hidden]) .btn.solid');
  for (const n of CODE) await page.click(`.pad button:text-is("${n}")`);
};
for (const p of people) { await go(p); await p.page.waitForSelector('.menu.room'); }
const [host] = people;
if (PUNTAJE !== 'clasica') await host.page.click('.opts .tallies button:nth-child(2)');
if (+MESA === 4) await host.page.click(`.room-size label:nth-child(${EQUIPOS ? 3 : 2})`);
if (EQUIPOS) await host.page.click(`.room-mate label${EQUIPOS === 'cpu' ? ':last-child' : `:nth-child(${EQUIPOS})`}`);
await host.page.waitForFunction((n) => document.querySelectorAll('div.chair:not(.free) .role').length >= n && !document.querySelector('.go .solid').disabled, people.length);
await host.page.click('.go .solid');

const play = async (p) => { const r = await p.page.evaluate(async (s) => { const { run } = await import('/tests/robot-sala.js'); return run(s); }, +SEGUNDOS).catch((e) => ({ cut: e.message.split('\n')[0] })); return r; };
const logs = new Map(), start = (p) => logs.set(p.name, play(p));
for (const p of people) { await p.page.waitForSelector('.table'); start(p); }

if (!EQUIPOS) assert.deepEqual(hall.room.s.players.map((x) => x.cpu), Array.from({ length: +MESA }, (_, i) => i >= people.length)); // las CPU llenan lo que falta
else { const mate = hall.room.s.players[(playerOf(host.name) + 2) % 4]; assert.equal(EQUIPOS === 'cpu' ? mate.cpu : mate.name, EQUIPOS === 'cpu' || people[+EQUIPOS].name); }
const done = () => !hall.room?.playing; // la mesa queda libre al terminar
let over = false, checks = 0, chaos = 0;
/** Cada tanto, con la mesa quieta, lo que ve cada uno tiene que ser lo que hay en el servidor. */
const compare = async () => {
  for (const p of people) {
    const seq = hall.room?.seq, seat = playerOf(p.name), s = hall.room?.s;
    if (!s || seat < 0 || !['draw', 'play'].includes(s.phase)) continue;
    const n = s.players.length, rest = Array.from({ length: n - 1 }, (_, k) => (seat + k + 1) % n);
    const real = { hand: s.hands[seat].map((c) => c.id).sort((a, b) => a - b), counts: rest.map((k) => s.hands[k].length), laid: s.melds.flatMap((m) => m.cards).length, names: rest.map((k) => s.players[k].name) };
    const still = () => Date.now() > p.net.bad && hall.room?.seq === seq && hall.room.isHere(hall.room.personAt(seat)?.id);
    let same = false, view = null;
    for (const end = Date.now() + 5000 + DEMORA * 3; !same && still() && Date.now() < end;) { // lo que falte por mostrar toma un momento
      await wait(150);
      view = await p.page.evaluate(async () => (document.querySelector('.round-sign, dialog[open]') || !document.querySelector('.table') ? null : (await import('/tests/robot-sala.js')).seen())).catch(() => null);
      if (view) { delete view.stock; same = JSON.stringify(view) === JSON.stringify(real); }
    }
    if (!same) { if (view && still()) assert.deepEqual(view, real, `${p.name} no ve lo que hay`); continue; }
    checks++;
  }
};
const trouble = async () => {
  while (!over && +CORTES) {
    await wait(4000 + Math.random() * 5000);
    if (over) return;
    const p = people[Math.floor(Math.random() * people.length)], what = Math.floor(Math.random() * 4);
    chaos++;
    if (what === 0) p.net.cut(300);
    else if (what === 1) p.net.cut(7000);
    else if (what === 2) p.net.freeze(6000);
    else {
      await go(p).catch(() => {});
      // Si justo no había señal, el inicio lo dice, y la persona insiste.
      for (let i = 0; i < 40 && !over && !(await p.page.locator('.table, .menu.room').count()); i++) { await p.page.click('.go:not([hidden]) .btn.solid', { timeout: 300 }).catch(() => {}); await wait(700); }
      start(p);
    }
  }
};
/** Bloquea el equipo entre dos rondas y lo abre al final: lo que hay que mostrar no es la ronda siguiente, es cómo terminó todo. */
const absence = async () => {
  if (!+AUSENCIA) return;
  const p = people.at(-1);
  await p.page.evaluate(() => { window.linger = true; });
  while (hall.room.s?.phase !== 'roundEnd') await wait(20);
  await p.page.waitForSelector('dialog.round-end');
  p.net.cut(0); p.net.down = true; p.net.bad = Infinity;
  while (!over) { p.net.down = true; await wait(20); }
  p.net.down = false;
};
const problems = Promise.all([trouble(), absence()]), t0 = Date.now();
while (Date.now() - t0 < +SEGUNDOS * 1000 && !done()) { await compare(); await wait(200); }
over = true;
await problems;
for (const p of people) if (!(await p.page.locator('.table').count())) await go(p).catch(() => {}); // quien quedó afuera por la señal, entra
const ended = done(), finals = await Promise.all(people.map((p) => p.page.waitForSelector('dialog.finale', { timeout: ended ? 25000 : 1 }).then(() => 1, () => 0))); // a quien se le cortó justo al final lo ve al volver
if (ended && finals[0]) { await go(host); finals[0] = await host.page.waitForSelector('dialog.finale', { timeout: 25000 }).then(() => 1, () => 0); }
if (ended && EQUIPOS) for (const [i, p] of people.entries()) if (finals[i]) { // cada uno ve su equipo y el puntaje de los dos sumado
  const { data } = hall.room, s = data.finals[data.seats.find((x) => x.name === p.name).id], sides = sidesOf(s), mine = sides.find((x) => x.players.includes(0));
  const real = [mine, ...sides.filter((x) => x !== mine)].map((x) => `${x.place}º ${x.players.map((k) => (k === 0 ? 'Tú' : s.players[k].name)).sort().join(' y ')} ${x.total} pts`);
  const view = await p.page.evaluate(() => [...document.querySelectorAll('dialog.finale .podium .plinth')].map((x) => `${x.querySelector('b').textContent} ${x.querySelector('strong').textContent.split(' y ').sort().join(' y ')} ${x.querySelector('span:last-child').textContent}`));
  assert.deepEqual(view, real, `el final de ${p.name}`);
}
const plays = await Promise.all(people.map((p) => p.page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('carioca.jugadas') ?? '{}').by ?? {}).reduce((sum, x) => sum + x.n, 0)))); // la partida cuenta una vez, aunque se recargue mirando el final
// Y en el diario queda una sola fila, con el final, aunque se corte o se recargue en medio. Puede que ya se haya enviado.
const kept = await Promise.all(people.map((p) => p.page.evaluate(() => [localStorage.getItem('carioca.equipo'), localStorage.getItem('carioca.diario')].map((x) => JSON.parse(x)))));
const diary = kept.map(([device, x]) => { const sent = db.prepare('SELECT * FROM games WHERE device = ?').all(device).map((g) => ({ ...g, end: g.result, more: JSON.parse(g.more) })); return [...sent.filter((g) => !x?.games.some((y) => y.n === g.n)), ...x?.games ?? []]; });
if (ended) for (const [i, p] of people.entries()) if (finals[i]) {
  const { data } = hall.room, state = data.finals[data.seats.find((x) => x.name === p.name).id], places = EQUIPOS ? placesOf(state) : Game.restore(structuredClone(state)).places, [{ mode, more, round, place, end }] = diary[i];
  assert.deepEqual([diary[i].length, mode, more, round, place, ['won', 'lost', 'left'].includes(end)], [1, 'calle', { people: people.length, teams: !!EQUIPOS }, +RONDAS, places[0], true], `el diario de ${p.name}`);
}
for (const [i, p] of people.entries()) if (ended && !finals[i]) console.log(p.name, 'no vio el final', await p.page.evaluate(() => [Math.round(performance.now()), ...window.wire]), await p.page.evaluate(() => document.querySelector('.prompt, .join p')?.textContent));
// Las estrellas de cada uno: una por CPU que dejó atrás, si terminó la partida en persona; ni más, aunque se recargue, ni menos.
const stars = await Promise.all(people.map((p) => p.page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('carioca.estrellas.calle') ?? '{}')).flatMap(([id, levels]) => levels.map((level) => `${id} ${level}`)))));
if (ended) for (const [i, p] of people.entries()) if (finals[i]) {
  const { data } = hall.room, seat = data.seats.find((x) => x.name === p.name), s = data.finals[seat.id], places = EQUIPOS ? placesOf(s) : Game.restore(structuredClone(s)).places;
  const due = seat.auto || places.some((x) => x < places[0]) ? [] : s.players.flatMap((x, k) => (x.cpu && places[k] > places[0] ? [`${x.character} ${x.level}`] : []));
  assert.deepEqual(stars[i].sort(), due.sort(), `las estrellas de ${p.name}`);
}
for (const p of people) await p.page.evaluate(() => { window.robotStop = true; }).catch(() => {});
for (const p of people) console.log(p.name, JSON.stringify(await logs.get(p.name)), p.errors.length ? p.errors.slice(0, 3) : 'sin errores');
console.log({ personas: people.length, mesa: +MESA, equipos: EQUIPOS || 'no', puntaje: PUNTAJE, demora: +DEMORA, terminó: ended, veElFinal: finals, cuenta: plays, estrellas: stars, comparaciones: checks, problemas: chaos, segundos: Math.round((Date.now() - t0) / 1000), rondas: ended ? 'todas' : hall.room.s.scores.length });
if (process.env.FOTOS) for (const p of people) await p.page.screenshot({ path: `${process.env.FOTOS}/${p.name}.png` });
await browser.close(); close(); http.close(); site.close(); for (const p of people) p.net.close();
process.exit(ended && finals.every(Boolean) && plays.every((n) => n === 1) && people.every((p) => !p.errors.length) ? 0 : 1);
