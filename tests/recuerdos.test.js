// Lo que los rivales saben de antes: partidas pasadas, la hora y el día. Y cómo cambia la conversación cuando se juega de a dos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, mixed } from './partida.js';
import { CLOCK } from './reloj.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { addGame, cleanHistory } from '../js/save/history.js';
import { CHARACTERS, getCharacter } from '../js/people/characters.js';
import { createRng } from '../js/engine/rng.js';
import { Game } from '../js/engine/game.js';

// Menos puntos es mejor. me = quien habla.
const others = (g) => g.rivals.map((r) => r.total), mine = (g, me) => g.rivals.find((r) => r.id === me)?.total;
const youWon = (g) => others(g).every((t) => g.you < t);
const heWon = (g, id) => g.rivals.every((r) => r.id === id || r.total > mine(g, id)) && g.you > mine(g, id);
const nameToId = (name) => CHARACTERS.find((c) => c.name === name)?.id;
const met = (past, me) => past.filter((g) => mine(g, me) !== undefined).at(-1);
const mentioned = (x) => CHARACTERS.filter((c) => new RegExp(`(?<!\\p{L})${c.name}(?!\\p{L})`, 'u').test(x.text)).map((c) => c.id);
const points = (p, x) => p.at(-1).you > 1 && p.at(-1).rounds === 2 && (!/\d/.test(x.text) || x.text.includes(p.at(-1).you));
const PAST = {
  pastBeatMe: (p, me) => youWon(met(p, me)), pastRevenge: (p, me) => youWon(met(p, me)),
  pastIWon: (p, me) => heWon(met(p, me), me), pastDefend: (p, me) => heWon(met(p, me), me),
  pastClose: (p, me) => { const g = p.at(-1), best = Math.min(...others(g)); return mine(g, me) !== undefined && others(g).length > 1 && others(g).filter((t) => t < g.you).length === 1 && g.you - best <= 40; },
  pastLow: (p, me) => mine(p.at(-1), me) !== undefined && others(p.at(-1)).length > 1 && others(p.at(-1)).every((t) => t < p.at(-1).you),
  pastStreak: (p) => p.length > 1 && p.slice(-2).every(youWon), pastDrought: (p) => p.length === 3 && p.every((g) => others(g).some((t) => t < g.you)),
  heardWin: (p, me, x) => mine(p.at(-1), me) === undefined && youWon(p.at(-1)) && mentioned(x).every((id) => mine(p.at(-1), id) > p.at(-1).you),
  heardLoss: (p, me, x) => mine(p.at(-1), me) === undefined && !youWon(p.at(-1)) && mentioned(x).every((id) => heWon(p.at(-1), id)),
  pastPoints: (p, me, x) => mine(p.at(-1), me) !== undefined && points(p, x), heardPoints: (p, me, x) => mine(p.at(-1), me) === undefined && points(p, x),
};
/** Lo que alguien diría al empezar esa ronda. */
const greet = (s, options, event = {}) => { const d = new Dialogue(options); d.on({ type: 'deal' }, s, 0); d.on({ type: 'start', ...event }, s, 1000); return d.director.waiting[0]; };
const table = (cast, more = {}) => { const n = cast.length + 1, scoring = more.scoring ?? 'clasica'; return { players: [{ name: 'Ana' }, ...cast.map((id) => ({ name: getCharacter(id, scoring).name, character: id }))], scoring, rounds: ['2t', '3t'], roundIndex: 0, scores: [], downTurn: Array(n).fill(null), hands: Array(n).fill([]), rules: {}, history: [], ...more }; };

test('los recuerdos nunca inventan: calzan con las partidas guardadas', () => {
  const rng = createRng(77), int = (n) => Math.floor(rng() * n), seen = {};
  const cast = () => CHARACTERS.slice(0, rng() < .5 ? 5 : 18).map((c) => [rng(), c.id]).sort((a, b) => a[0] - b[0]).slice(0, 1 + int(3)).map((x) => x[1]);
  for (let i = 0; i < 9000; i++) {
    let past = [];
    for (let g = int(6); g > 0; g--) { const r = cast(); past = addGame(past, { rounds: Array(2 + int(2)), players: [{}, ...r.map((character) => ({ character }))] }, [0, ...r].map((_, player) => ({ player, total: 60 + int(9) * 20, cup: null }))); }
    assert.ok(past.length <= 3);
    const now = cast(), end = i % 3 === 0, when = new Date(2026, int(12), 1 + int(28), int(24), int(60));
    const s = table(now, end ? { roundIndex: 1, scores: [Array(now.length + 1).fill(9)] } : {}), x = greet(s, { rng, past, today: () => when });
    if (!x) continue;
    seen[x.scene] = (seen[x.scene] ?? 0) + 1;
    assert.ok(!/[{}]|undefined|null/.test(x.text) && x.text.length <= 42, x.text);
    if (CLOCK[x.scene]) { assert.ok(!end && CLOCK[x.scene](s, x, null, { when }), `«${x.text}» a las ${when}`); continue; }
    if (!PAST[x.scene]) continue;
    assert.ok(past.length, 'sin partidas previas no hay recuerdos');
    assert.equal(end, x.scene === 'pastRevenge' || x.scene === 'pastDefend');
    assert.ok(PAST[x.scene](past, now[x.seat - 1], x), `«${x.text}» (${x.scene}) con ${JSON.stringify(past)}`);
    assert.ok(!mentioned(x).includes(now[x.seat - 1]), 'no habla de sí mismo en tercera persona');
  }
  assert.deepEqual(Object.keys(PAST).filter((id) => !(seen[id] > 20)), [], 'todos los recuerdos llegan a salir');
  assert.deepEqual(Object.keys(CLOCK).filter((id) => !(seen[id] > 20)), [], 'todas las horas y los días llegan a salir');
  assert.ok(seen.hello > 500, 'y también se saluda, sin más');
  if (process.env.VER) console.log(seen);
});

test('la hora y el día se comentan a lo más una vez por partida', () => {
  let talks = 0;
  for (let g = 0; g < 160; g++) {
    const d = new Dialogue({ rng: createRng(g), today: () => new Date(2026, 5, 7, 21) });
    follow(d, mixed(g));
    const n = d.said.filter((x) => CLOCK[x.scene]).length;
    assert.ok(n <= 1); talks += n;
  }
  assert.ok(talks > 8 && talks < 80, `de vez en cuando: ${talks} de 160 partidas`);
});

test('un historial dañado se ignora', () => {
  for (const bad of [null, 4, 'x', {}, [null], [{ you: 3 }], [{ you: 3, rivals: [] }], [{ you: 'a', rivals: [{ id: 'ruby', total: 2 }] }], [{ you: 1, rivals: [{ id: 'nadie', total: 2 }] }]]) {
    assert.deepEqual(cleanHistory(bad), []);
    assert.ok(!PAST[greet(table(['ruby']), { rng: createRng(1), past: bad })?.scene]);
  }
});

test('en la Copa los recuerdos y los comentarios siguen a quien ganó por copas, no a quien sumó menos cartas', () => {
  const [a, b] = CHARACTERS, players = [{ name: 'Ana' }, { name: a.name, character: a.id }, { name: b.name, character: b.id }], rng = createRng(5);
  // Ana gana con más puntos de cartas que los demás.
  const past = addGame([], { rounds: Array(8), scoring: 'torneo', players }, [{ player: 0, total: 180, cup: 3 }, { player: 1, total: 90, cup: 1 }, { player: 2, total: 150, cup: 0 }]);
  assert.deepEqual(past[0].cups, [3, 1, 0]);
  assert.deepEqual(cleanHistory(JSON.parse(JSON.stringify(past))), past);
  assert.equal(cleanHistory([{ ...past[0], cups: [1] }])[0].cups, undefined);
  const seen = new Set(), leads = new Set(), rounds = Array(8).fill('2t');
  for (let i = 0; i < 2000; i++) {
    seen.add(greet(table([a.id, b.id], { scoring: 'torneo', rounds }), { rng, past })?.scene);
    // Va ganando Ana: 2 copas menos 1; en cartas va mejor el tercero.
    leads.add(greet(table([a.id, b.id], { scoring: 'torneo', rounds, roundIndex: 3, scores: [[0, 40, 20], [0, 110, 30], [110, 0, 25]] }), { rng })?.scene);
  }
  assert.ok(seen.has('pastBeatMe'));
  for (const id of ['pastIWon', 'pastLow', 'pastPoints', 'heardPoints', 'pastDrought']) assert.ok(!seen.has(id), id);
  assert.ok(leads.has('youLead') && !leads.has('iLead') && !leads.has('heLeads'));
});

// ── De a dos ──

const PLURAL = /(?<!\p{L})(todos|todas|ustedes|nosotros|alguien|que nadie|nos (?:ganaste|cuentas)|miren|adivinen|dejen|hagan|botan|vieron|cambien|despierten|hablen|cuenten|revisen|recuerdan|respiren|tienen dónde|guarden|apaguen|empujen|avisen)(?!\p{L})/iu;
test('de a dos nadie le habla a una mesa llena ni contesta otro, y siempre queda qué decir', () => {
  const heard = new Set();
  for (let g = 0; g < 160; g++) {
    const id = CHARACTERS[g % 18].id, scoring = ['clasica', 'torneo', 'invertido', 'eliminatoria'][g % 4], d = new Dialogue({ rng: createRng(g) });
    follow(d, { cast: [id], scoring, stage: g % 3, seed: 3000 + g, slow: true });
    for (const x of d.said) { heard.add(x.line); assert.ok(x.re === null && !x.line.includes('{otro}'), x.text); }
  }
  assert.deepEqual([...heard].filter((t) => PLURAL.test(t)), []);
  assert.ok(heard.size > 500, `${heard.size} frases distintas`);
  // Lo que se le diría a la mesa entera existe, y con más gente sale.
  const said = (cast) => new Set(Array.from({ length: 900 }, (_, i) => greet(table(cast), { rng: createRng(i) })?.line));
  assert.ok(said(['ruby', 'grace']).has('Suerte a todos') && !said(['ruby']).has('Suerte a todos'));
});

test('en la final del Torneo no se promete pasar de ronda, y antes no se habla de llevárselo todo', () => {
  const say = (final) => new Set(Array.from({ length: 1500 }, (_, i) => greet(table([CHARACTERS[i % 18].id], { scoring: 'eliminatoria', rounds: ['2t', '3e', '3t'] }), { rng: createRng(i) }, { final })?.line));
  const last = say(true), before = say(false);
  assert.ok(before.has('Vengo a pasar de ronda') && last.has('La final, {tu}. Nada menos') && last.size > 8);
  for (const t of last) assert.ok(!/pasar de ronda|y sigo|sigue en el torneo|temprano|presto el paso/.test(t), t);
  for (const t of before) assert.ok(!/final/.test(t), t);
});

test('un duelo que se decide por puntos no se comenta como si alguien hubiera cerrado', () => {
  const players = [{ name: 'Ana' }, { name: 'Bonnie', character: 'ruby' }], game = Game.create({ players, scoring: 'eliminatoria', rounds: ['2t', '3e', '3t'], seed: 5 });
  const s = { ...game.state, phase: 'roundEnd', scores: [[20, 45]], result: { winner: 0, points: [20, 45], closed: false } };
  const out = new Set();
  for (let i = 0; i < 200; i++) { const d = new Dialogue({ rng: createRng(i) }); d.on({ type: 'deal' }, s, 0); d.on({ type: 'roundEnd' }, s, 1000); out.add(d.director.waiting[0]?.scene); }
  assert.deepEqual([...out], ['nobody']);
});
