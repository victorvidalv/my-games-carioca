// Lo que se conversa en Parejas: la pareja acompaña, los rivales se apoyan entre ellos, y cada respuesta viene del lado de la mesa que corresponde. Y que todo sea cierto y no canse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, pairs } from './partida.js';
import { measure } from '../tools/dialogos.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { MAX_LENGTH, allPhrases } from '../js/talk/phrases.js';
import { SCENES } from '../js/talk/scenes.js';
import { VOICES } from '../js/people/voices/index.js';
import { PAIR_SCENES, pairTalk, scenes } from '../js/modes/parejas/talk/index.js';
import { MOODS, REPLIED } from '../js/modes/parejas/talk/replies.js';
import { MATES } from '../js/pairs/talk.js';
import { mateOf, mates, sidesOf } from '../js/pairs/teams.js';
import { rosterOf } from '../js/people/characters.js';
import { addGame } from '../js/save/history.js';
import { createRng } from '../js/engine/rng.js';

const MODE = 'torneo', MATE = mateOf(0), { common, cast } = VOICES.parejas, ROSTER = rosterOf(MODE).filter((id) => id !== 'tessa');
const BOTH = [...MATES, ...PAIR_SCENES], scene = Object.fromEntries(scenes.map((x) => [x.id, x]));
const NOON = () => new Date(2026, 0, 6, 15);
const talk = (g, more = {}) => new Dialogue({ rng: createRng(g), today: NOON, ...pairTalk(), ...more });

// ── Las frases ──

const own = (id) => [common, ...Object.values(cast).map((v) => v.lines)].flatMap((l) => l[id] ?? []);
test('cada personaje tiene qué decirle a su pareja y con qué ánimo contestar, y sus frases caben, no se repiten y se pueden decir', () => {
  const ids = new Set([...BOTH.map((x) => x.id), ...MOODS]), all = [];
  assert.deepEqual(Object.keys(cast.tessa.lines).filter((id) => !scene[id] && !MOODS.includes(id)), [], 'Tessa también habla en las de siempre');
  for (const l of [common, ...ROSTER.map((id) => cast[id].lines)]) for (const [id, list] of Object.entries(l)) { assert.ok(ids.has(id), id); all.push(...list); }
  assert.deepEqual(all.filter((t, i) => all.indexOf(t) !== i || t.length > MAX_LENGTH), []);
  for (const id of ROSTER) for (const x of ['helloMate', 'mateDown', 'mateWon', 'iWonMate', 'waited', ...MOODS]) assert.ok(cast[id].lines[x]?.length, `${id}: ${x}`);
  for (const { id, when, lines = [] } of BOTH) {
    // Quien no ha puesto su nombre no oye las que lo llevan.
    assert.ok([...own(id), ...lines].some((t) => !t.includes('{tu}')), `${id} necesita una frase sin el nombre de la persona`);
    for (const t of own(id)) for (const [, key] of t.matchAll(/\{(\w+)\}/g)) assert.ok(key === 'tu' || (key === 'otro' && Object.values(when).includes('other')), t);
  }
  for (const id of MOODS) for (const t of own(id)) for (const [, key] of t.matchAll(/\{(\w+)\}/g)) assert.equal(key, 'otro', t);
  // Lo que diría cualquiera, escrito junto a sus escenas: tampoco se confunde con lo de otras.
  const written = [...new Set(scenes.flatMap((x) => [...(x.lines ?? []), ...(x.answers ?? []).flatMap((a) => a.lines)]))], others = new Set(allPhrases({ scenes: [] }));
  assert.deepEqual(written.filter((t) => t.length > MAX_LENGTH || others.has(t)), []);
  const where = PAIR_SCENES.flatMap((x) => x.lines ?? []);
  assert.deepEqual(where.filter((t, i) => where.indexOf(t) !== i), []);
});

test('las escenas de siempre siguen estando, menos las que de a dos no serían ciertas', () => {
  const ids = scenes.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(SCENES.map((x) => x.id).filter((id) => !ids.includes(id)).sort(), ['heFedYou', 'heLeads', 'iLead', 'youLead']);
  assert.deepEqual(REPLIED.filter((id) => !scene[id]), [], 'se contesta a algo que existe');
});

// ── Lo que se dice es cierto ──

// Qué tiene que haber pasado, escrito aparte del motor: s, la mesa · x, lo dicho · e, la jugada · c, las jugadas de esta ronda.
const mine = (x) => x.seat === MATE, foe = (x) => x.seat !== MATE, pal = (x) => x.about === mateOf(x.seat);
const down = (s, i) => s.downTurn[i] !== null, row = (s, back = 1) => s.scores.at(-back);
const opens = (s, e) => e.type === 'start' && s.scores.length > 0 && s.roundIndex < s.rounds.length - 1, first = (s, e) => e.type === 'start' && !s.scores.length;
const last = (s, e) => e.type === 'start' && s.roundIndex === s.rounds.length - 1;
const best = (s, n = s.scores.length) => { const [a, b] = sidesOf(s, n); return n && b.place > 1 ? a.players[0] % 2 : null; };
const lay = (e, who) => e.type === 'laidDown' && e.player === who;
const ended = (e) => e.type === 'roundEnd' || e.type === 'gameEnd', won = (s) => s.result.winner;
const one = (s, e, who) => e.type === 'discarded' && e.player === who && s.hands[who].length === 1;
const heavy = (s, i, min) => row(s)[i] >= min && row(s).every((v, j) => j === i || v < row(s)[i]);
const fed = (c, e, by) => { const t = c.findLast((l) => l.type === 'drew' && l.player === e.player); return t.from === 'discard' && t.giver === by && e.cards.includes(t.card.id); };
const run = (s, seat) => { let n = 0; while (n < s.scores.length && s.scores.at(-1 - n).some((v, i) => v === 0 && mates(i, seat))) n++; return n; };
const sum = (s, x, i) => !/\d/.test(x.text) || x.text.includes(row(s)[i]);
const TRUE = {
  helloMate: (s, x, e) => first(s, e) && mine(x), helloTeams: (s, x, e) => first(s, e), helloPal: (s, x, e) => first(s, e) && foe(x) && pal(x),
  behind: (s, x, e) => opens(s, e) && mine(x) && best(s) === 1, ourLead: (s, x, e) => opens(s, e) && mine(x) && best(s) === 0,
  turnedMate: (s, x, e) => opens(s, e) && mine(x) && best(s) === 0 && best(s, s.scores.length - 1) === 1,
  mateHard: (s, x, e) => opens(s, e) && mine(x) && heavy(s, 0, 50), readyMate: (s, x, e) => opens(s, e) && mine(x), lastMate: (s, x, e) => last(s, e) && mine(x),
  palLead: (s, x, e) => opens(s, e) && foe(x) && pal(x) && best(s) === 1, palBehind: (s, x, e) => opens(s, e) && foe(x) && pal(x) && best(s) === 0,
  palTurned: (s, x, e) => opens(s, e) && foe(x) && pal(x) && best(s) === 1 && best(s, s.scores.length - 1) === 0,
  palReady: (s, x, e) => opens(s, e) && foe(x) && pal(x), palLast: (s, x, e) => last(s, e) && foe(x) && pal(x),
  waited: (s, x, e) => e.type === 'waited' && mine(x), mateSlow: (s, x, e) => e.type === 'slow' && mine(x),
  mateLate: (s, x, e) => e.type === 'turn' && e.player === 0 && mine(x) && [1, 2, 3].every((i) => down(s, i)) && !down(s, 0),
  iDownMate: (s, x, e) => lay(e, MATE) && mine(x) && !down(s, 0), bothDown: (s, x, e) => lay(e, MATE) && mine(x) && down(s, 0),
  mateDown: (s, x, e) => lay(e, 0) && mine(x) && !down(s, MATE), mateBoth: (s, x, e) => lay(e, 0) && mine(x) && down(s, MATE),
  mateDownFed: (s, x, e, c) => lay(e, 0) && mine(x) && !mates(x.about, 0) && fed(c, e, x.about),
  mateOne: (s, x, e) => one(s, e, 0) && mine(x), iOneMate: (s, x, e) => one(s, e, MATE) && mine(x),
  foeDown: (s, x, e) => lay(e, x.about) && mine(x) && !mates(x.about, 0), foeOne: (s, x, e) => one(s, e, x.about) && mine(x) && !mates(x.about, 0),
  mateJoker: (s, x, e) => e.type === 'drew' && e.from === 'discard' && e.player === 0 && e.card.joker && mine(x),
  mateDropJoker: (s, x, e) => e.type === 'discarded' && e.player === 0 && s.discard.at(-1).joker && mine(x),
  mateAdds: (s, x, e) => e.type === 'laidOff' && e.player === 0 && e.owner === MATE && mine(x), iAddMate: (s, x, e) => e.type === 'laidOff' && e.player === MATE && e.owner === 0 && mine(x),
  palFed: (s, x, e, c) => e.type === 'drew' && e.player === x.about && foe(x) && pal(x) && c.filter((l) => l.type === 'drew' && l.from === 'discard' && l.player === x.about && l.giver === 0).length >= 2,
  palDown: (s, x, e) => lay(e, x.about) && foe(x) && pal(x) && !down(s, x.seat), palBoth: (s, x, e) => lay(e, x.about) && foe(x) && pal(x) && down(s, x.seat),
  theyBoth: (s, x, e) => (lay(e, 0) || lay(e, MATE)) && foe(x) && down(s, 0) && down(s, MATE), palOne: (s, x, e) => one(s, e, x.about) && foe(x) && pal(x),
  mateWon: (s, x, e) => ended(e) && won(s) === 0 && mine(x), iWonMate: (s, x, e) => ended(e) && won(s) === MATE && mine(x),
  mateRun: (s, x, e) => ended(e) && mine(x) && run(s, 0) >= 2, palRun: (s, x, e) => ended(e) && foe(x) && pal(x) && run(s, 1) >= 2,
  foeWon: (s, x, e) => ended(e) && mine(x) && x.about === won(s) && !mates(won(s), 0),
  mateStuck: (s, x, e) => ended(e) && mine(x) && heavy(s, 0, 70) && !mates(won(s), 0), sorryMate: (s, x, e) => ended(e) && mine(x) && heavy(s, MATE, 70) && !mates(won(s), 0) && sum(s, x, MATE),
  palStuck: (s, x, e) => ended(e) && foe(x) && pal(x) && heavy(s, x.about, 70) && mates(won(s), 0) && sum(s, x, x.about), palWon: (s, x, e) => ended(e) && foe(x) && pal(x) && x.about === won(s),
  // Dependen de con quién se jugó antes: parejas.test.js.
  againMate: () => false, foeMate: () => false, exMate: () => false,
};
// Las de siempre que no van con la pareja: se le dicen a un rival, o se dicen de uno.
const TO_RIVAL = ['nextRound', 'youHardLast', 'youWonLast', 'youStreak', 'youTake', 'youTookJoker', 'youDropJoker', 'youDown', 'youOpen', 'youDownFast', 'youDownBefore', 'youDownAfter', 'youDownLast', 'youAdd', 'youAddMine', 'youAddMineAgain', 'iAddYours', 'youUnload', 'youOne', 'youOneStuck', 'youTwo', 'youWon', 'youWonAgain', 'youSoClose',
  'youStuck', 'late', 'lateOnce', 'lateLong', 'slow', 'heardWin', 'heardLoss', 'pastBeatMe', 'pastIWon', 'fedMe', 'fedMeAgain', 'fedYou', 'fedYouAgain', 'downFedByMe', 'iDownFedByYou', 'hello'];
const OF_RIVAL = ['heDown', 'heDownBefore', 'heDownFedByYou', 'heDownFedByMe', 'heOne', 'heOneStuck', 'heLow', 'heWon', 'heWonAgain', 'fedHim', 'heFedMe', 'heStuck'];

/** Partidas completas, con lo que se oyó y la jugada que lo provocó: see({ x, re, e, s, round }). */
function listen(games, see, table = pairs) {
  for (let g = 0; g < games; g++) {
    const d = talk(g), seen = new Set();
    let round = [];
    follow(d, table(g, { slow: true }), (e, s, t) => {
      if (e.type === 'deal') round = [];
      round.push(e);
      const [x, re] = d.director.waiting;
      if (!x || x.asked !== t || seen.has(x)) return;
      seen.add(x);
      see({ x, re, e, s, round, g });
    });
  }
}

test('lo que se dice de a dos es cierto, y a la pareja no se le habla como a un rival', () => {
  assert.deepEqual(Object.keys(TRUE).sort(), BOTH.map((x) => x.id).sort(), 'cada escena tiene su comprobación');
  const heard = {};
  listen(140, ({ x, re, e, s, round, g }) => {
    const say = `${x.scene}: «${x.text}» (${x.seat}, partida ${g})`;
    if (TRUE[x.scene]) assert.ok(TRUE[x.scene](s, x, e, round), say);
    if (TO_RIVAL.includes(x.scene)) assert.ok(foe(x), say);
    if (OF_RIVAL.includes(x.scene)) assert.ok(!mates(x.about, x.seat), say);
    assert.ok(!['heFedYou', 'youLead', 'iLead', 'heLeads', 'even'].includes(x.scene), say);
    for (const y of re ? [x, re] : [x]) assert.ok(!/[{}]|undefined|null/.test(y.text) && y.text.length <= (y.seat === 2 ? 75 : 42) && y.seat !== 0 && y.about !== y.seat, y.text);
    heard[x.scene] = (heard[x.scene] ?? 0) + 1;
  });
  if (process.env.VER) console.log(Object.fromEntries(BOTH.map(({ id }) => [id, heard[id] ?? 0])));
  assert.deepEqual(BOTH.map((x) => x.id).filter((id) => !heard[id] && !/Joker$|^(againMate|foeMate|exMate)$/.test(id)), [], 'todas llegan a salir');
});

test('responde quien corresponde: el rival apoya a su pareja, la de la persona la defiende y los de enfrente devuelven la pelota', () => {
  const kinds = { pal: 0, cross: 0 }, moods = Object.fromEntries(MOODS.map((m) => [m, new Set(own(m))])), used = new Set();
  let all = 0, answered = 0;
  listen(80, ({ x, re }) => {
    all++;
    if (!re) return;
    answered++;
    const say = `«${x.text}» (${x.scene}) ↳ «${re.text}»`, isPal = mates(x.seat, re.seat);
    kinds[isPal ? 'pal' : 'cross']++;
    assert.ok(re.re === x.seat && re.seat !== x.seat, say);
    for (const m of ['palYes', 'palNo', 'palBack']) if (moods[m].has(re.line)) { assert.ok(isPal, say); used.add(m); }
    for (const m of ['proud', 'defend']) if (moods[m].has(re.line)) { assert.ok(re.seat === MATE && !isPal, say); used.add(m); }
    if (moods.foeBack.has(re.line)) { assert.ok(x.seat === MATE && !isPal, say); used.add('foeBack'); }
    // Lo que ya se contestaba en las mesas de cuatro sueltos es de rival a rival: entre dos que juegan juntos no sirve.
    if (isPal && ['iWon', 'iWonAgain', 'soClose', 'stuck', 'myRevenge', 'boast', 'iOneStuck', 'iDownLast'].includes(x.scene)) assert.ok(!SCENES.find((y) => y.id === x.scene).answers.some((a) => a.lines.includes(re.line)), say);
  });
  if (process.env.VER) console.log(kinds, answered / all);
  assert.deepEqual([...used].sort(), [...MOODS].sort(), 'todos los ánimos se oyen');
  assert.ok(kinds.pal > answered * .2 && kinds.cross > answered * .3, JSON.stringify(kinds));
  assert.ok(answered / all > .25, `se responden ${(answered / all).toFixed(2)}`);
});

// ── Sin cansar ──

test('se habla tanto como antes: casi todo el rato se juega callado', () => {
  const m = measure(60, pairs, pairTalk), say = JSON.stringify(m);
  assert.ok(m['globos por ronda mientras se juega'] < 3.4 && m['globos por ronda mientras se juega'] > 2, say);
  assert.ok(m['segundos con un globo a la vista, por ronda'] < 9.5, say);
  assert.ok(m['cierres de ronda comentados'] > .65 && m['bajadas de la persona comentadas'] > .7, say);
});

test('con la misma pareja y los mismos rivales, noche tras noche, no se repiten', () => {
  let used = [], past = [];
  const heard = [], table = pairs(3).cast;
  for (let g = 0; g < 12; g++) {
    const d = talk(40 + g, { past, used, onUse: (u) => { used = JSON.parse(JSON.stringify(u)); } });
    const { game } = follow(d, { ...pairs(g), cast: table });
    heard.push(...d.said.map((x) => x.line));
    const sides = sidesOf(game.state);
    past = addGame(past, game.state, game.state.players.map((_, player) => ({ ...sides.find((x) => x.players.includes(player)), player })), MATE);
  }
  assert.ok(heard.length > 150, `${heard.length} frases`);
  heard.forEach((t, i) => assert.ok(!heard.slice(Math.max(0, i - 120), i).includes(t), `«${t}» se oyó hace poco`));
  assert.ok(new Set(heard).size / heard.length > .8, `${new Set(heard).size} distintas de ${heard.length}`);
});

test('lo oído en Parejas se recuerda aunque en medio se juegue en otro modo', () => {
  let used = [];
  const onUse = (u) => { used = JSON.parse(JSON.stringify(u)); };
  const d = talk(1, { onUse }); follow(d, pairs(1));
  const heard = d.said.map((x) => x.line);
  follow(new Dialogue({ rng: createRng(2), today: NOON, used, onUse }), { cast: ['winston', 'daisy'], scoring: 'clasica', seed: 5 });
  assert.deepEqual(used.filter((t) => heard.includes(t)).sort(), [...new Set(heard)].sort());
});

// ── Quien habla con su voz ──

test('quien habla con su voz tiene la palabra todo lo que dura el audio, dice sólo lo grabado y le contestan', () => {
  const MS = 4200, recorded = new Set(Object.values(cast.tessa.lines).flat()), table = (g) => { const p = pairs(g); return { ...p, slow: true, cast: [p.cast[0], 'tessa', p.cast[2]] }; };
  let said = 0, answers = 0;
  for (let g = 0; g < 24; g++) {
    const d = talk(g, { spoken: (id) => (id === 'tessa' ? MS : 0) }), voice = [];
    follow(d, table(g), (e, s, t) => { if (e.type === 'luisa') voice.push([t, e.until]); });
    const hers = d.said.filter((x) => x.seat === MATE);
    said += hers.length;
    assert.ok(hers.length <= cast.tessa.most, `${hers.length} en una partida`);
    d.said.forEach((x, i) => {
      if (x.seat === MATE) assert.ok(recorded.has(x.line) && x.text === x.line, x.text);
      if (x.re === MATE) answers++;
      if (i) assert.ok(x.at >= d.said[i - 1].to, `«${x.text}» tapa a «${d.said[i - 1].text}»`);
      assert.ok(!voice.some(([a, b]) => x.at < b && x.to > a), `«${x.text}» pisa a Luisa`);
    });
  }
  assert.ok(said / 24 > 5, `${said / 24} por partida`);
  assert.ok(answers > 5, `le contestan ${answers} veces`);
});
