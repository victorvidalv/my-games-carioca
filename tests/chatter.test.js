import test from 'node:test';
import assert from 'node:assert/strict';
import { Chatter, CASES, OWN, MAX_LENGTH, cleanMemory } from '../js/app/chatter.js';
import { addGame, cleanHistory } from '../js/app/history.js';
import { CHARACTERS, getCharacter } from '../js/app/characters.js';
import { Game } from '../js/engine/game.js';
import { Cpu } from '../js/ai/cpu.js';
import { FULL_GAME, STAGES } from '../js/engine/rules.js';
import { duelWins } from '../js/engine/scoring.js';

test('frases cortas, sin duplicados dentro de un caso y con casos que existen', () => {
  for (const [id, c] of Object.entries(CASES)) {
    assert.equal(new Set(c.lines).size, c.lines.length, id);
    assert.ok(c.lines.some((t) => !/\{(tu|dos)\}/.test(t)), `${id} necesita frases sin nombre`);
    for (const t of c.lines) {
      assert.ok(t.length <= MAX_LENGTH, t);
      assert.ok(!t.includes('{pts}') || /Points$/.test(id), t);
      assert.ok(!t.includes('{dos}') || id === 'heardWin', t);
      assert.ok(!t.includes('{quien}') || id.startsWith('they') || id.startsWith('heard') || id === 'meTakeTheirs', `${id}: ${t}`);
    }
  }
  for (const c of CHARACTERS) for (const [id, lines] of Object.entries(OWN[c.id])) { assert.ok(CASES[id], id); for (const t of lines) assert.ok(t.length <= MAX_LENGTH, t); }

  // Las propias son de verdad propias: nadie más las dice, y sólo nombran a la persona.
  const all = [...Object.values(CASES).flatMap((c) => c.lines)], own = Object.values(OWN).flatMap((o) => Object.values(o).flat());
  assert.equal(new Set(own).size, own.length);
  assert.deepEqual(own.filter((t) => all.includes(t) || t.includes('{quien}')), []);
  for (const c of CHARACTERS) assert.ok(Object.keys(OWN[c.id]).length >= 6, c.id);
});

// Reloj: qué horas y días valen para cada caso, escrito aparte.
const hours = (from, to) => (s, x, e) => e.when.getHours() >= from && e.when.getHours() < to;
const day = (n) => (s, x, e) => e.when.getDay() === n && e.when.getHours() >= 6;
const CLOCK = { timeLate: hours(0, 6), timeMorning: hours(6, 12), timeAfternoon: hours(12, 20), timeNight: hours(20, 24), daySunday: day(0), dayMonday: day(1), dayTuesday: day(2), dayWednesday: day(3), dayThursday: day(4), dayFriday: day(5), daySaturday: day(6) };

// Qué tiene que ser cierto en la mesa para cada caso, escrito aparte de la lógica que los elige.
const down = (s, i) => s.downTurn[i] !== null;
const lap = (s) => Math.floor(s.downTurn.find((t) => t !== null) / s.players.length) + 1; // en qué vuelta cayó la primera bajada
const TRUE = {
  startFirst: (s) => !s.scores.length && s.scoring !== 'eliminatoria', startDuel: (s) => !s.scores.length && s.scoring === 'eliminatoria', startNext: (s) => s.scores.length > 0, startLast: (s) => s.scores.length === s.rounds.length - 1,
  youWonRound: (s) => s.scores.at(-1)[0] === 0,
  youLead: (s, x, e, t) => t.every((v, i) => !i || v > t[0]), meLead: (s, x, e, t) => t.every((v, i) => i === x.seat || v > t[x.seat]), theyLead: (s, x, e, t) => t.every((v, i) => i === x.about || v > t[x.about]),
  youStreak: (s) => s.scores.slice(-2).length === 2 && s.scores.slice(-2).every((r) => r[0] === 0), youHardRound: (s) => s.scores.at(-1)[0] >= 50 && s.scores.at(-1)[0] === Math.max(...s.scores.at(-1)), meWonRound: (s, x) => s.scores.at(-1)[x.seat] === 0,
  ...CLOCK,
  think: (s, x) => s.turn === x.seat, meDraw: (s, x, e) => e.from === 'stock' && e.player === x.seat,
  meTake: (s, x, e) => e.from === 'discard' && e.player === x.seat, meTakeYours: (s, x, e) => e.from === 'discard' && e.player === x.seat && e.giver === 0,
  meTakeTheirs: (s, x, e) => e.from === 'discard' && e.player === x.seat && e.giver === x.about,
  meTakeJoker: (s, x, e) => e.card.joker && e.from === 'discard' && e.player === x.seat, youTakeJoker: (s, x, e) => e.card.joker && e.from === 'discard' && e.player === 0,
  youTake: (s, x, e) => e.from === 'discard' && e.player === 0, youTakeMine: (s, x, e) => e.from === 'discard' && e.player === 0 && e.giver === x.seat,
  youDropJoker: (s, x, e) => e.card.joker && e.player === 0 && s.discard.at(-1).joker,
  meDown: (s, x, e) => e.player === x.seat && down(s, x.seat), meDownFirst: (s, x) => s.players.every((_, i) => down(s, i) === (i === x.seat)), meDownLast: (s, x, e) => e.player === x.seat && s.players.every((_, i) => down(s, i)),
  youDown: (s, x, e) => e.player === 0 && down(s, 0), youDownFirst: (s) => s.players.every((_, i) => down(s, i) === (i === 0)),
  youDownFast: (s) => TRUE.youDownFirst(s) && lap(s) <= 2, youDownSlow: (s) => TRUE.youDownFirst(s) && lap(s) >= 7, meDownFast: (s, x) => TRUE.meDownFirst(s, x) && lap(s) <= 2, meDownSlow: (s, x) => TRUE.meDownFirst(s, x) && lap(s) >= 7,
  ...Object.fromEntries(FULL_GAME.slice(1, -1).map((id) => [`round${id}`, (s) => s.scores.length > 0 && s.rounds[s.roundIndex] === id])),
  theyDown: (s, x, e) => e.player === x.about && down(s, x.about),
  youLate: (s) => s.players.every((_, i) => down(s, i) === (i !== 0)),
  meAdd: (s, x, e) => e.player === x.seat, meAddYours: (s, x, e) => e.player === x.seat && e.owner === 0, youAdd: (s, x, e) => e.player === 0, youAddMine: (s, x, e) => e.player === 0 && e.owner === x.seat,
  meLow1: (s, x) => s.hands[x.seat].length === 1, meLow2: (s, x) => s.hands[x.seat].length === 2, youLow1: (s) => s.hands[0].length === 1, youLow2: (s) => s.hands[0].length === 2, theyLow: (s, x) => s.hands[x.about].length <= 2,
  reshuffle: (s, x, e) => e.reshuffled && s.reshuffles > 0, slow: () => true,
};

// Recuerdos: qué tiene que haber pasado en las últimas partidas (menos puntos es mejor). me = quien habla.
const others = (g) => g.rivals.map((r) => r.total), mine = (g, me) => g.rivals.find((r) => r.id === me)?.total;
const youWon = (g) => others(g).every((t) => g.you < t);
const heWon = (g, id) => g.rivals.every((r) => r.id === id || r.total > mine(g, id)) && g.you > mine(g, id);
const nameToId = (name) => CHARACTERS.find((c) => c.name === name)?.id;
const met = (past, me) => past.filter((g) => mine(g, me) !== undefined).at(-1);
const REMEMBERED = {
  pastBeatMe: (p, me) => youWon(met(p, me)), pastRevenge: (p, me) => youWon(met(p, me)),
  pastIWon: (p, me) => heWon(met(p, me), me), pastDefend: (p, me) => heWon(met(p, me), me),
  pastClose: (p, me) => { const g = p.at(-1), best = Math.min(...others(g)); return mine(g, me) !== undefined && others(g).length > 1 && others(g).filter((t) => t < g.you).length === 1 && g.you - best <= 40; },
  pastLow: (p, me) => mine(p.at(-1), me) !== undefined && others(p.at(-1)).length > 1 && others(p.at(-1)).every((t) => t < p.at(-1).you),
  pastStreak: (p) => p.length > 1 && p.slice(-2).every(youWon), pastDrought: (p) => p.length === 3 && p.every((g) => others(g).some((t) => t < g.you)),
  heardWin: (p, me, about) => mine(p.at(-1), me) === undefined && youWon(p.at(-1)) && mine(p.at(-1), nameToId(about)) !== undefined,
  pastPoints: (p, me, a, x) => mine(p.at(-1), me) !== undefined && x.pts === p.at(-1).you && x.pts > 1 && p.at(-1).rounds === 2, heardPoints: (p, me, a, x) => mine(p.at(-1), me) === undefined && x.pts === p.at(-1).you && x.pts > 1 && p.at(-1).rounds === 2,
  heardLoss: (p, me, about) => mine(p.at(-1), me) === undefined && heWon(p.at(-1), nameToId(about)),
};

test('los recuerdos nunca inventan: calzan con las partidas guardadas', () => {
  let k = 77; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647), int = (n) => Math.floor(rng() * n);
  const pickRivals = () => CHARACTERS.map((c) => [rng(), c]).sort((a, b) => a[0] - b[0]).slice(0, 1 + int(3)).map((x) => x[1]);
  const seen = {};
  for (let i = 0; i < 12000; i++) {
    let past = [];
    for (let g = int(6); g > 0; g--) { const r = pickRivals(); past = addGame(past, { rounds: Array(2 + int(2)), players: [{}, ...r.map((c) => ({ character: c.id }))] }, [0, ...r].map((_, player) => ({ player, total: 60 + int(9) * 20, cup: null }))); }
    assert.ok(past.length <= 3);
    const now = pickRivals(), last = i % 3 === 0, n = now.length + 1;
    const s = { players: [{ name: 'Ana' }, ...now.map((c) => ({ name: c.name, character: c.id }))], rounds: ['2t', '3t'], roundIndex: last ? 1 : 0, scores: last ? [Array(n).fill(9)] : [], downTurn: Array(n).fill(null), hands: Array(n).fill([]), rules: {} };
    const when = new Date(2026, int(12), 1 + int(28), int(24), int(60));
    const x = new Chatter({ rng, past, today: () => when }).react(s, { type: 'start' });
    if (!x) continue;
    seen[x.id] = (seen[x.id] ?? 0) + 1;
    assert.ok(!/[{}]|undefined|null/.test(x.text), x.text);
    assert.ok(x.text.length <= 42, x.text);
    if (x.dos) assert.ok(x.dos.split(' y ').every((n) => mine(past.at(-1), nameToId(n)) > past.at(-1).you), x.text);
    if (CLOCK[x.id]) { assert.ok(CLOCK[x.id](s, x, { when }), `"${x.text}" a las ${when}`); continue; }
    if (!REMEMBERED[x.id]) continue;
    assert.ok(past.length, 'sin partidas previas no hay recuerdos');
    assert.equal(last, x.id === 'pastRevenge' || x.id === 'pastDefend');
    assert.ok(REMEMBERED[x.id](past, now[x.seat - 1].id, x.about, x), `"${x.text}" (${x.id}) con ${JSON.stringify(past)}`);
    assert.notEqual(x.about, now[x.seat - 1].name, 'no habla de sí mismo en tercera persona');
  }
  assert.deepEqual(Object.keys(REMEMBERED).filter((id) => !(seen[id] > 20)), [], 'todos los recuerdos llegan a salir');
  assert.deepEqual(Object.keys(CLOCK).filter((id) => !(seen[id] > 20)), [], 'todas las horas y los días llegan a salir');
});

test('la hora y los puntos pasados se comentan a lo más una vez por partida', () => {
  let k = 31, clock = 0, talks = 0; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  const past = [{ you: 90, rounds: 10, rivals: [{ id: 'ruby', total: 120 }] }];
  for (let g = 0; g < 400; g++) {
    const chat = new Chatter({ rng, past, now: () => (clock += 60000), today: () => new Date(2026, 5, 7, 21) }), count = { clock: 0, points: 0 };
    const s = { players: [{ name: 'Ana' }, { name: 'Ruby', character: 'ruby' }], rounds: Array(10).fill('2t'), scores: [], downTurn: [null, null], hands: [[], []], rules: {} };
    for (s.roundIndex = 0; s.roundIndex < 10; s.roundIndex++) {
      chat.newRound();
      const x = chat.react(s, { type: 'start' });
      if (CLOCK[x?.id]) count.clock++;
      if (/Points/.test(x?.id)) count.points++;
      s.scores.push([20, 30]);
    }
    assert.ok(count.clock <= 1 && count.points <= 1);
    talks += count.clock;
  }
  assert.ok(talks > 60 && talks < 240, `la hora aparece de vez en cuando: ${talks} de 400 partidas`);
});

test('un historial dañado se ignora', () => {
  for (const bad of [null, 4, 'x', {}, [null], [{ you: 3 }], [{ you: 3, rivals: [] }], [{ you: 'a', rivals: [{ id: 'ruby', total: 2 }] }], [{ you: 1, rivals: [{ id: 'nadie', total: 2 }] }]]) assert.deepEqual(cleanHistory(bad), []);
});

test('toda frase calza con lo que de verdad pasó, sin repetirse ni atropellarse', () => {
  assert.deepEqual(Object.keys({ ...TRUE, ...REMEMBERED }).sort(), Object.keys(CASES).sort());
  const seen = {}, everything = new Set(), spoke = new Set(), named = new Set();
  let clock = 0, moves = 0, spoken = 0;
  for (let g = 0; g < 240; g++) {
    const n = 2 + (g % 3), name = g % 2 ? 'Tú' : 'Ana';
    const players = [{ name }, ...Array.from({ length: n - 1 }, (_, i) => CHARACTERS[(g * 5 + i * 7) % CHARACTERS.length]).map((c) => ({ name: c.name, character: c.id, cpu: true }))];
    const duel = g % 6 === 0; // un duelo del torneo, siempre de a dos
    const game = Game.create({ players, ...(duel ? { rounds: [...STAGES[g / 6 % 4].rounds], scoring: 'eliminatoria' } : { rounds: g % 3 === 1 ? ['4t', '3e', '1t2e', 'sucia', '2t1e'] : ['2t', '1t1e', '2e', '3t', '2t1e', '4t', 'real'] }), seed: 70 + g });
    let k = 9 + g; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
    const cpus = players.map(() => new Cpu('normal', rng)), when = new Date(2026, 0, 1 + g, (g * 5) % 24, 30), chat = new Chatter({ rng, now: () => clock, today: () => when });
    const said = [];
    const check = (e) => {
      const s = game.state;
      if (s.phase === 'roundEnd' || s.phase === 'gameEnd') return;
      const x = chat.react(s, e);
      if (!x) return;
      spoken++;
      assert.ok(TRUE[x.id](s, x, { ...e, when }, duel ? duelWins(s.scores).map((w) => -w) : game.totals), `"${x.text}" (${x.id}) no calza`);
      assert.ok(x.seat > 0 && x.seat < n && x.seat !== x.about, 'habla un rival, y no de sí mismo');
      assert.ok(!/[{}]|undefined/.test(x.text), x.text);
      if (name === 'Tú') assert.ok(!x.line.includes('{tu}'));
      assert.ok(!said.slice(0, 5).includes(x.line), `se repite: ${x.line}`);
      spoke.add(players[x.seat].name); if (x.about > 0) { named.add(players[x.about].name); assert.ok(x.text.includes(players[x.about].name) || !x.line.includes('{quien}'), x.text); }
      said.unshift(x.line); seen[x.id] = (seen[x.id] ?? 0) + 1; everything.add(x.line);
    };
    check({ type: 'start' });
    let turn = null;
    while (game.state.phase !== 'gameEnd') {
      const s = game.state, p = s.turn;
      if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); chat.newRound(); clock += 9000; check({ type: 'start' }); turn = null; continue; }
      if (turn !== p) { turn = p; clock += 2000; check({ type: 'turn', player: p }); }
      const giver = s.history.findLast((h) => h.type !== 'reshuffle').player;
      const res = game.dispatch(p, cpus[p].next(game.view(p))), e = res.events[0];
      clock += 1500; moves++;
      check({ ...e, player: p, giver, owner: s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: res.events.some((x) => x.type === 'reshuffled') });
    }
  }
  const missing = Object.keys(CASES).filter((id) => !seen[id] && id !== 'slow' && !/Joker/.test(id) && !REMEMBERED[id] && !CLOCK[id]);
  assert.deepEqual(missing, [], 'todos los casos ocurren en partidas reales');
  const all = CHARACTERS.map((c) => c.name);
  assert.deepEqual(all.filter((name) => !spoke.has(name)), [], 'todos los personajes hablan');
  assert.deepEqual(all.filter((name) => !named.has(name)), [], 'a todos los nombran los demás');
  if (process.env.VER) console.log({ moves, spoken, distintas: everything.size, seen });
});

test('no repite una frase hasta agotar las del momento, ni al empezar otra partida, y si no han descansado se calla', () => {
  let clock = 0, saved = [], k = 5;
  const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  const state = { players: [{ name: 'Ana' }, { name: 'Ruby', character: 'ruby' }, { name: 'Grace', character: 'grace' }], rounds: ['2t', '3t'], roundIndex: 0, scores: [], downTurn: [null, null, null], hands: [[], [], []], rules: {} };
  // Cada vuelta es una partida nueva que sólo conoce lo guardado.
  const greet = (n) => Array.from({ length: n }, () => new Chatter({ rng, now: () => (clock += 60000), today: () => null, used: JSON.parse(JSON.stringify(saved)), onUse: (u) => { saved = u; } }).react(state, { type: 'start' })?.line).filter(Boolean);
  const mine = [...OWN.ruby.startFirst, ...OWN.grace.startFirst], total = CASES.startFirst.lines.length + mine.length, heard = greet(400);
  assert.equal(new Set(heard).size, total, 'salen todas');
  assert.equal(heard.length, total, 'ninguna vuelve mientras no se oigan muchas otras');
  assert.ok(mine.some((t) => heard.slice(0, total / 2).includes(t)), 'las propias no quedan para el final');
  // Después de oír muchas otras vuelven, y empiezan por las que llevan más tiempo calladas.
  saved = [...heard, ...Object.values(CASES).flatMap((c) => c.lines).filter((t) => !heard.includes(t)).slice(0, 200)];
  const [again] = greet(5);
  assert.ok(heard.indexOf(again) >= 0 && heard.indexOf(again) < total / 2, `vuelve una antigua: ${again}`);
});

test('quien juega seguido oye frases nuevas: nada se repite antes de unas cuatro partidas', () => {
  // Doce partidas con los mismos rivales, el caso más difícil: la memoria pasa de una a otra.
  let clock = 0, used = [], past = [], k = 21; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647), heard = [];
  for (let g = 0; g < 12; g++) {
    const players = [{ name: 'Ana' }, ...['scarlett', 'charlie'].map((character) => ({ name: getCharacter(character, 'torneo').name, character, cpu: true }))];
    const game = Game.create({ players, rounds: ['2t', '1t1e', '2e', '3t', '4t'], scoring: 'torneo', seed: 300 + g }), cpus = players.map(() => new Cpu('normal', rng));
    const chat = new Chatter({ rng, past, now: () => clock, today: () => new Date(2026, 3, 1 + g, 17), used, onUse: (u) => { used = JSON.parse(JSON.stringify(u)); } });
    const talk = (e) => { const x = /End$/.test(game.state.phase) ? null : chat.react(game.state, e); if (x) heard.push(x.line); };
    talk({ type: 'start' });
    while (game.state.phase !== 'gameEnd') {
      const s = game.state, p = s.turn;
      if (s.phase === 'roundEnd') { game.dispatch(0, { type: 'nextRound' }); chat.newRound(); clock += 9000; talk({ type: 'start' }); continue; }
      const giver = s.history.findLast((h) => h.type !== 'reshuffle').player, res = game.dispatch(p, cpus[p].next(game.view(p))), e = res.events[0];
      clock += 2500; talk({ ...e, player: p, giver, owner: s.melds.find((m) => m.id === e.meld)?.owner, reshuffled: res.events.some((x) => x.type === 'reshuffled') });
    }
    past = addGame(past, game.state, game.ranking);
  }
  assert.ok(heard.length > 150, `${heard.length} frases`);
  heard.forEach((t, i) => assert.ok(!heard.slice(Math.max(0, i - 120), i).includes(t), `"${t}" se oyó hace poco`));
  assert.ok(new Set(heard).size / heard.length > .9, `${new Set(heard).size} distintas de ${heard.length}`);
});

test('de a dos no se le habla a una mesa llena, y siempre queda qué decir', () => {
  const state = { players: [{ name: 'Tú' }, { name: 'Ruby', character: 'ruby' }], rounds: ['2t', '3t'], roundIndex: 0, scores: [], downTurn: [null, null], hands: [[], []], rules: {} };
  let clock = 0, k = 9; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647), said = (s, e) => new Set(Array.from({ length: 900 }, () => new Chatter({ rng, now: () => (clock += 60000), today: () => null }).react(s, e)?.line).filter(Boolean));
  const two = said(state, { type: 'start' }), three = said({ ...state, players: [...state.players, { name: 'Grace', character: 'grace' }], downTurn: [null, null, null], hands: [[], [], []] }, { type: 'start' });
  assert.ok(!two.has('Suerte a todos') && three.has('Suerte a todos') && two.size > 8);
  const late = said({ ...state, downTurn: [null, 4], turnCount: 5 }, { type: 'turn', player: 0 });
  assert.ok(late.size > 5 && ![...late].some((t) => /todos|Nosotros/.test(t)), [...late].join(' · '));
});

test('de a dos nadie habla en plural ni le avisa a un tercero, y en la final no se promete pasar de ronda', () => {
  let clock = 0, k = 9; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  const said = (s, e) => new Set(Array.from({ length: 500 }, () => new Chatter({ rng, now: () => (clock += 60000), today: () => null }).react(s, e)?.line).filter(Boolean));
  for (const id of ['vincent', 'charlie', 'naomi']) {
    const state = { players: [{ name: 'Ana' }, { name: 'Alguien', character: id }], scoring: 'eliminatoria', rounds: ['2t', '3e', '3t'], roundIndex: 0, scores: [], downTurn: [null, null], hands: [[1], [1]], rules: {}, turnCount: 0 };
    const start = said(state, { type: 'start' }), last = said(state, { type: 'start', final: true });
    assert.ok(start.has('Vengo a pasar de ronda') && last.size > 8, id);
    for (const t of last) assert.ok(!/pasar de ronda|y sigo|sigue en el torneo|temprano|presto el paso/.test(t), t);
    const low = said(state, { type: 'discarded', player: 0, card: {} }), mine = said(state, { type: 'discarded', player: 1, card: {} });
    for (const t of [...low, ...mine, ...said({ ...state, downTurn: [null, 0] }, { type: 'laidDown', player: 1 })]) assert.ok(!/(miren|adivinen|dejen|hagan|botan|vieron|tienen dónde)(?!\p{L})/iu.test(t), t);
  }
});

test('una memoria dañada o vieja no rompe nada', () => {
  for (const bad of [null, 5, 'x', {}, ['no existe', 3, null]]) assert.deepEqual(cleanMemory(bad), []);
  assert.deepEqual(cleanMemory(['Mmm…', 'Mmm…', 'vieja', 'Veamos…']), ['Mmm…', 'Veamos…']);
});

test('en torneo los recuerdos y los comentarios siguen a quien ganó el torneo, no a quien sumó menos cartas', () => {
  const [a, b] = CHARACTERS, players = [{ name: 'Ana' }, { name: a.name, character: a.id }, { name: b.name, character: b.id }];
  // Ana gana el torneo con más puntos de cartas que los demás.
  const past = addGame([], { rounds: Array(8), scoring: 'torneo', players }, [{ player: 0, total: 180, cup: 3 }, { player: 1, total: 90, cup: 1 }, { player: 2, total: 150, cup: 0 }]);
  assert.deepEqual(past[0].cups, [3, 1, 0]);
  assert.deepEqual(cleanHistory(JSON.parse(JSON.stringify(past))), past);
  assert.equal(cleanHistory([{ ...past[0], cups: [1] }])[0].cups, undefined);
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647), seen = new Set(), leads = new Set();
  const base = { players, rounds: Array(8).fill('2t'), scoring: 'torneo', downTurn: [null, null, null], hands: [[], [], []], rules: {} };
  for (let i = 0; i < 3000; i++) {
    seen.add(new Chatter({ rng, past }).react({ ...base, roundIndex: 0, scores: [] }, { type: 'start' })?.id);
    // Va ganando Ana: 2 copas menos 1; en cartas va mejor el tercero.
    leads.add(new Chatter({ rng }).react({ ...base, roundIndex: 3, scores: [[0, 40, 20], [0, 110, 30], [110, 0, 25]] }, { type: 'start' })?.id);
  }
  assert.ok(seen.has('pastBeatMe'));
  for (const id of ['pastIWon', 'pastLow', 'pastPoints', 'heardPoints', 'pastDrought']) assert.ok(!seen.has(id), id);
  assert.ok(leads.has('youLead') && !leads.has('meLead') && !leads.has('theyLead'));
});
