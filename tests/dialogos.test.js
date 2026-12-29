// Qué dicen los rivales: que las frases estén bien escritas y que sean ciertas cuando salen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, mixed } from './partida.js';
import { CLOCK } from './reloj.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { SCENES } from '../js/talk/scenes.js';
import { BASE, VOICES } from '../js/people/voices/index.js';
import { allPhrases, cleanMemory, MAX_LENGTH, pick } from '../js/talk/phrases.js';
import { MATES } from '../js/pairs/talk.js';
import { MOODS } from '../js/modes/parejas/talk/replies.js';
import { PAIR_SCENES, scenes as PAIR_TALK } from '../js/modes/parejas/talk/index.js';
import { inTwo, TESSA_SCENES } from '../js/modes/parejas/talk/tessa.js';
import { TABLE } from '../js/tessa/table-lines.js';
import { CHARACTERS, rosterOf } from '../js/people/characters.js';
import { createRng } from '../js/engine/rng.js';
import { FULL_GAME } from '../js/engine/rules.js';

const CHATS = Object.values(VOICES).flatMap((m) => m.chats ?? []), EVERY = [...SCENES, ...CHATS], scene = Object.fromEntries([...EVERY, ...MATES, ...PAIR_SCENES, ...TESSA_SCENES, ...inTwo(TABLE)].map((x) => [x.id, x]));
/** Los modos con voces propias de punta a cabo; las de Parejas van encima de otras (parejas.test.js). */
const WHOLE = Object.keys(VOICES).filter((id) => !VOICES[id].over);
const COPA = (g) => ({ cast: ['scarlett', 'charlie', 'ruby'], scoring: 'torneo', seed: 9000 + g });

// ── Las frases ──

test('las frases caben en el globo, no se repiten y no traen cuentas escritas a mano', () => {
  const all = allPhrases();
  assert.deepEqual(all.filter((t, i) => all.indexOf(t) !== i), []);
  const table = new Set(Object.values(TABLE).flatMap((x) => Object.values(x)).map(([t]) => t)); // lo que conversa Tessa va en su propio globo, más grande
  assert.deepEqual(all.filter((t) => t.length > (table.has(t) ? 75 : MAX_LENGTH)), []);
  assert.ok(all.length > 2000, `${all.length} frases`);
  // Contar «van tres» es cosa del motor ({veces}): escrito a mano sería mentira casi siempre.
  assert.deepEqual(all.filter((t) => /(?<!\p{L})(van|ya son|llevas|llevo) (dos|tres|cuatro)|(dos|tres) (seguidas|al hilo)/iu.test(t) && !['Si llevo dos y saco una…', 'Estoy aquí, contando las pelusas de mi manga. Van cuatro.'].includes(t)), []);
});

test('lo que va entre llaves siempre se puede llenar en esa escena', () => {
  const FROM_PAST = { quien: /^heard(Win|Loss)$/, dos: /^heardWin$/, puntos: /^(past|heard)Points$/ };
  const check = (id, lines, when, reply = false) => {
    for (const t of lines) for (const [, key] of t.matchAll(/\{(\w+)\}/g)) {
      const known = key === 'tu' || (key === 'otro' && (reply || Object.values(when).includes('other'))) || (key === 'veces' && !!(when.times ?? when.waits ?? when.streak)) || (key === 'pts' && !!when.pts) || (key === 'fechas' && !!when.fechas) || FROM_PAST[key]?.test(id);
      assert.ok(known, `${id}: «${t}»`);
    }
  };
  for (const x of [...EVERY, ...PAIR_TALK]) {
    check(x.id, x.lines ?? [], x.when);
    for (const a of x.answers ?? []) check(x.id, a.lines, x.when, true);
    if (x.also) { assert.ok(scene[x.also], x.id); check(x.id, scene[x.also].lines ?? [], x.when); }
    if (x.lines && !CHATS.includes(x)) assert.ok(x.lines.some((t) => !/\{(tu|dos|quien)\}/.test(t)), `${x.id} necesita una frase sin nombre`);
  }
  for (const [who, lines] of [...Object.entries(BASE), ...Object.values(VOICES).flatMap((m) => [...Object.entries(m.cast), ['cualquiera', { lines: m.common }], ['cualquiera', { lines: m.cup ?? {} }]])].map(([k, v]) => [k, v.lines])) {
    for (const [id, list] of Object.entries(lines)) {
      if (MOODS.includes(id)) { check(id, list, {}, true); continue; } // sirven para contestar en muchas escenas
      const reply = id.endsWith(':re'), x = scene[id.replace(':re', '')];
      assert.ok(x && (!reply || x.answers), `${who}: no hay escena ${id}`);
      check(id, list, x.when, reply);
    }
  }
});

test('cada personaje tiene su manera de hablar', () => {
  for (const { id } of CHARACTERS) {
    const v = BASE[id];
    assert.ok(Object.keys(v.lines).length >= 6 && Math.abs(v.talk) <= 5 && v.react >= 400 && v.react <= 1300, id);
  }
  const families = new Set([...EVERY, ...TESSA_SCENES].map((x) => x.family ?? x.id));
  for (const v of [...Object.values(BASE), ...Object.values(VOICES).flatMap((m) => Object.values(m.cast))]) for (const f of Object.keys(v.likes ?? {})) assert.ok(families.has(f), f);
});

// En los cuatro modos cada rival tiene su voz.
test('con voz propia, a cada rival se le reconoce: casi todo momento frecuente tiene algo suyo, y se oye', () => {
  const OFTEN = ['hello', 'think', 'iDraw', 'iDownFirst', 'iDown', 'youOpen', 'youDown', 'youDownFast', 'heDown', 'fedYou', 'fedYouAgain', 'fedMeAgain', 'downFedByMe', 'youOne', 'iOne', 'slow', 'iWon', 'youWon', 'heWon', 'soClose', 'stuck', 'last'];
  // De a dos no hay otro rival de quien hablar, y se saluda y se cierra de otra manera.
  const DUEL = [...OFTEN.filter((x) => !['hello', 'heDown', 'heWon', 'stuck'].includes(x)), 'helloDuel', 'helloStage', 'helloFinal', 'duelWon', 'duelLost'];
  for (const mode of WHOLE) {
    const often = mode === 'eliminatoria' ? DUEL : OFTEN, seats = mode === 'eliminatoria' ? [0] : [0, 6, 12];
    const roster = rosterOf(mode), own = Object.fromEntries(roster.map((id) => [id, [(!VOICES[mode].apart && BASE[id]) || { lines: {} }, VOICES[mode].cast[id]].map((v) => v.lines)]));
    for (const id of roster) assert.deepEqual(often.filter((x) => !own[id].some((l) => l[x]?.length)), [], `${mode}: ${id}`);
    let said = 0, his = 0;
    for (let g = 0; g < roster.length; g++) {
      const cast = seats.map((k) => roster[(g + k) % roster.length]), d = new Dialogue({ rng: createRng(60 + g) });
      follow(d, { cast, scoring: mode, stage: 0, seed: 5000 + g, name: 'Ana' });
      for (const x of d.said) { said++; if (own[cast[x.seat - 1]].some((l) => Object.values(l).flat().includes(x.line))) his++; }
    }
    assert.ok(his / said > .5, `${mode}: ${(his / said).toFixed(2)} de lo que se oye es propio`);
    if (process.env.VER) console.log(mode, his / said);
  }
});

test('en el Torneo se juega de a dos: ninguna frase de sus voces supone más gente en la mesa', () => {
  const { common, cast } = VOICES.eliminatoria, heard = (line) => pick({ own: [line], common: [], ownWide: [], commonWide: [] }, { tu: 'Ana', veces: 'dos' }, { used: [], crowd: false, rng: () => 0 });
  for (const lines of [common, ...Object.values(cast).map((v) => v.lines)]) assert.deepEqual(Object.values(lines).flat().filter((line) => !heard(line)), []);
});

test('quien habla de una manera muy suya (la mima, el que rima, la cavernícola, el autómata) sólo dice lo suyo, aunque se queden sin nada que decir', () => {
  const alone = WHOLE.map((mode) => [mode, VOICES[mode]]).flatMap(([mode, { cast }]) => Object.keys(cast).filter((id) => cast[id].only).map((id) => [mode, id]));
  assert.ok(alone.length);
  for (const [mode, id] of alone) {
    const { lines } = VOICES[mode].cast[id], own = new Set([...Object.values(lines), ...(VOICES[mode].chats ?? []).flatMap((x) => [...(x.as === id ? [x.lines] : []), ...x.answers.filter((a) => a.as === id).map((a) => a.lines)])].flat());
    let used = [], said = 0;
    for (let g = 0; g < 12; g++) {
      const cast = mode === 'eliminatoria' ? [id] : [id, 'marcus', 'grace'], d = new Dialogue({ rng: createRng(g), used, onUse: (u) => { used = u; }, today: () => new Date(2026, 0, 6, 1) }); // siempre a la misma hora: los saludos dependen de ella
      follow(d, { cast, scoring: mode, stage: 0, seed: 700 + g, name: 'Ana', slow: true });
      for (const x of d.said) if (x.seat === 1) { said++; assert.equal(x.acts, !!VOICES[mode].cast[id].acts); assert.ok(own.has(x.line), `${id}: «${x.line}» (${x.scene})`); }
    }
    assert.ok(said > 40, `${id} habla ${said} veces en doce partidas`);
  }
});

test('quien trata de usted no tutea: ni lo suyo, ni lo que toma prestado de los demás', () => {
  const polite = Object.entries(VOICES).flatMap(([mode, { cast }]) => Object.keys(cast).filter((id) => cast[id].usted).map((id) => [mode, id])), names = { tu: 'Ana', otro: 'Edmund', veces: 'dos', pts: 40 };
  const heard = (line) => pick({ own: [line], common: [], ownWide: [], commonWide: [] }, names, { used: [], crowd: true, usted: true, rng: () => 0 });
  assert.ok(polite.length);
  for (const [mode, id] of polite) {
    assert.deepEqual(Object.values(VOICES[mode].cast[id].lines).flat().filter((line) => !heard(line)), [], `${id} se descuida`);
    for (let g = 0; g < 12; g++) {
      const d = new Dialogue({ rng: createRng(g) });
      follow(d, { cast: [id, 'marcus', 'grace'], scoring: mode, stage: 0, seed: 700 + g, name: 'Ana', slow: true });
      for (const x of d.said) if (x.seat === 1) assert.ok(!/(?<!\p{L})(tú|te|ti|tus?|contigo|tuy[oa]s?|vas|tienes|eres|\p{L}+[ai]ste)(?!\p{L})/iu.test(x.line.replace('{tu}', '')), `${id}: «${x.line}» (${x.scene})`);
    }
  }
});

test('a quien piensa se le acompaña: nadie lo apura ni le dice que demora', () => {
  const lines = [...scene.slow.lines, ...Object.values(BASE).flatMap((v) => v.lines.slow ?? []), ...Object.values(VOICES).filter((m) => m !== VOICES.invertido).flatMap((m) => [...(m.common?.slow ?? []), ...Object.values(m.cast).flatMap((v) => v.lines?.slow ?? [])])];
  assert.ok(lines.length > 100);
  assert.deepEqual(lines.filter((t) => /más (rápid|corto)|(?<!sin )apúr|bostez|abur|de una vez|segundos|minutos|se vence|dudando/i.test(t)), []);
});

test('en el podio se despide un rival: con lo suyo o con lo de todos, sin repetir lo de la vez pasada y sin nombre si no lo hay', () => {
  const s = (id, scoring, name = 'Ana') => ({ players: [{ name }, { name: 'Rival', character: id }, { name: 'Grace', character: 'grace' }], scoring, rounds: ['2t'], roundIndex: 0, scores: [[0, 20, 30]] });
  for (const { id } of CHARACTERS.slice(0, 18)) for (const won of [true, false]) {
    let used = [];
    const say = (name) => new Dialogue({ rng: createRng(used.length + 1), used, onUse: (u) => { used = u; } }).goodbye(s(id, 'clasica', name), 1, won), said = Array.from({ length: 5 }, () => say().text);
    assert.equal(new Set(said).size, 5, `${id} se repite`);
    assert.ok(!/\{|null/.test(said.join() + say('Tú').text));
  }
  // La mima no dice lo de nadie: si no tiene con qué, calla.
  assert.equal(new Dialogue().goodbye(s('naomi', 'invertido'), 1, true), null);
});

test('una memoria dañada o vieja no rompe nada', () => {
  for (const bad of [null, 5, 'x', {}, [3, null, {}]]) assert.deepEqual(cleanMemory(bad), []);
  assert.deepEqual(cleanMemory(['Mmm…', 'Mmm…', 3, 'Veamos…']), ['Mmm…', 'Veamos…']);
  assert.equal(cleanMemory(Array.from({ length: 50000 }, (_, i) => `vieja ${i}`)).at(-1), 'vieja 49999');
  assert.ok(cleanMemory(Array.from({ length: 50000 }, (_, i) => `vieja ${i}`)).length < 15000, 'no crece para siempre');
});

test('primero salen las que nunca se han dicho; cuando se acaban, las que llevan más tiempo calladas, y si no han descansado se calla', () => {
  const pools = { own: ['mía 1', 'mía 2'], common: ['una', 'dos', 'tres'], ownWide: ['mía 3'], commonWide: ['cuatro', 'cinco', 'seis', 'siete'] }, all = Object.values(pools).flat();
  const rng = createRng(4), heard = [], say = () => { const t = pick(pools, {}, { used: heard, crowd: true, rng }); if (t) heard.push(t); return t; };
  for (let i = 0; i < all.length; i++) say();
  assert.equal(new Set(heard).size, all.length);
  assert.equal(say(), null);
  heard.push(...Array.from({ length: 125 }, (_, i) => `otra ${i}`));
  assert.ok(all.slice(0, 10).includes(say()) && heard.indexOf(heard.at(-1)) < 5, 'vuelve una de las más antiguas');
});

// ── Lo que se dice es cierto ──

// Qué tiene que haber pasado para cada escena, escrito aparte del motor: s, la mesa · x, lo dicho · e, la jugada · c.round, las jugadas de esta ronda, llevadas por la prueba.
const down = (s, i) => s.downTurn[i] !== null, seats = (s) => s.players.map((_, i) => i);
const lap = (s) => Math.floor(s.downTurn.find((t) => t !== null) / s.players.length) + 1; // en qué vuelta cayó la primera bajada
const alone = (s, i) => seats(s).every((j) => down(s, j) === (j === i));
const took = (e, by, from) => e.type === 'drew' && e.from === 'discard' && e.player === by && (from === undefined || e.giver === from);
const gifts = (c, from, to) => c.round.filter((l) => took(l, to, from)).length;
const lay = (e, who) => e.type === 'laidDown' && e.player === who;
const fedBy = (c, e, from) => { const t = c.round.findLast((l) => l.type === 'drew' && l.player === e.player); return t.from === 'discard' && t.giver === from && e.cards.includes(t.card.id); };
const stuck = (row, i) => row.every((v, j) => j === i || v < row[i]);
const streak = (s, i) => { let n = 0; while (s.scores.at(-1 - n)?.[i] === 0) n++; return n; };
const one = (c, e, who) => { let n = 0; const own = c.round.filter((l) => l.type === 'discarded' && l.player === who); while (own.at(-1 - n)?.left === 1) n++; return e.type === 'discarded' && e.player === who ? n : 0; };
const lead = (s, c, i) => seats(s).every((j) => j === i || c.better(i, j));
const ended = (e) => e.type === 'roundEnd', last = (s) => s.scores.at(-1);
const adds = (c, owner) => { const from = c.round.findLastIndex((l) => l.type === 'turn'); return c.round.slice(from).filter((l) => l.type === 'laidOff' && (owner === undefined || l.owner === owner)).length; };
const starting = (e, s) => e.type === 'start' && s.scores.length > 0;
const TRUE = {
  hello: (s, x, e) => e.type === 'start' && !s.scores.length && s.scoring !== 'eliminatoria', helloDuel: (s, x, e) => e.type === 'start' && !s.scores.length && s.scoring === 'eliminatoria',
  helloStage: (s, x, e, c) => TRUE.helloDuel(s, x, e) && c.stage < 3, helloFinal: (s, x, e, c) => TRUE.helloDuel(s, x, e) && c.stage === 3,
  ...CLOCK,
  nextRound: (s, x, e) => starting(e, s), ...Object.fromEntries(FULL_GAME.slice(1, -1).map((id) => [`play${id}`, (s, x, e) => starting(e, s) && s.rounds[s.roundIndex] === id])),
  youWonLast: (s, x, e) => starting(e, s) && last(s)[0] === 0, iWonLast: (s, x, e) => starting(e, s) && last(s)[x.seat] === 0, youStreak: (s, x, e, c) => starting(e, s) && streak(s, 0) >= 2 && c.counts(x, streak(s, 0)),
  youHardLast: (s, x, e) => starting(e, s) && last(s)[0] >= 50 && stuck(last(s), 0), youLead: (s, x, e, c) => starting(e, s) && lead(s, c, 0), iLead: (s, x, e, c) => starting(e, s) && lead(s, c, x.seat), heLeads: (s, x, e, c) => starting(e, s) && x.about > 0 && lead(s, c, x.about),
  myRevenge: (s, x, e) => starting(e, s) && stuck(last(s), x.seat) && (!/\d/.test(x.text) || x.text.includes(last(s)[x.seat])), boast: (s, x, e) => starting(e, s), last: (s, x, e) => starting(e, s) && s.roundIndex === s.rounds.length - 1,
  lastTight: (s, x, e, c) => TRUE.last(s, x, e) && c.gap <= 1,
  think: (s, x, e) => e.type === 'turn' && e.player === x.seat, iDraw: (s, x, e) => e.type === 'drew' && e.from === 'stock' && e.player === x.seat,
  iTake: (s, x, e) => took(e, x.seat), fedMe: (s, x, e) => took(e, x.seat, 0), fedMeAgain: (s, x, e, c) => took(e, x.seat, 0) && gifts(c, 0, x.seat) >= 2 && c.counts(x, gifts(c, 0, x.seat)), heFedMe: (s, x, e) => x.about > 0 && took(e, x.seat, x.about),
  fedHim: (s, x, e, c) => took(e, x.about, 0) && x.about !== x.seat && gifts(c, 0, x.about) >= 2 && c.counts(x, gifts(c, 0, x.about)),
  youTake: (s, x, e) => took(e, 0), fedYou: (s, x, e) => took(e, 0, x.seat), fedYouAgain: (s, x, e, c) => took(e, 0, x.seat) && gifts(c, x.seat, 0) >= 2 && c.counts(x, gifts(c, x.seat, 0)),
  heFedYou: (s, x, e, c) => took(e, 0, x.about) && x.about !== x.seat && gifts(c, x.about, 0) >= 2 && c.counts(x, gifts(c, x.about, 0)),
  youTookJoker: (s, x, e) => took(e, 0) && e.card.joker, heDroppedJoker: (s, x, e) => took(e, 0, x.about) && x.about > 0 && e.card.joker, iTookJoker: (s, x, e) => took(e, x.seat) && e.card.joker,
  youDropJoker: (s, x, e) => e.type === 'discarded' && e.player === 0 && s.discard.at(-1).joker && s.rounds[s.roundIndex] !== 'real',
  youOpen: (s, x, e) => lay(e, 0) && alone(s, 0), youDownFast: (s, x, e) => TRUE.youOpen(s, x, e) && lap(s) <= 2, youDownSlow: (s, x, e) => TRUE.youOpen(s, x, e) && lap(s) >= 7,
  youDown: (s, x, e) => lay(e, 0) && !alone(s, 0), youDownBefore: (s, x, e) => TRUE.youDown(s, x, e) && !down(s, x.seat), youDownAfter: (s, x, e) => TRUE.youDown(s, x, e) && down(s, x.seat),
  youDownLast: (s, x, e) => TRUE.youDown(s, x, e) && s.downTurn.every((t) => t !== null), youDownLight: (s, x, e) => lay(e, 0) && s.hands[0].length <= 3,
  downFedByMe: (s, x, e, c) => lay(e, 0) && fedBy(c, e, x.seat), downFedByOther: (s, x, e, c) => lay(e, 0) && x.about !== x.seat && fedBy(c, e, x.about),
  iDownFirst: (s, x, e) => lay(e, x.seat) && alone(s, x.seat), iDownFast: (s, x, e) => TRUE.iDownFirst(s, x, e) && lap(s) <= 2, iDownSlow: (s, x, e) => TRUE.iDownFirst(s, x, e) && lap(s) >= 7,
  iDown: (s, x, e) => lay(e, x.seat) && !alone(s, x.seat), iDownLast: (s, x, e) => TRUE.iDown(s, x, e) && s.downTurn.every((t) => t !== null), iDownFedByYou: (s, x, e, c) => lay(e, x.seat) && fedBy(c, e, 0),
  heDown: (s, x, e) => lay(e, x.about) && x.about > 0 && x.about !== x.seat, heDownBefore: (s, x, e) => TRUE.heDown(s, x, e) && !down(s, x.seat), heDownFedByYou: (s, x, e, c) => TRUE.heDown(s, x, e) && fedBy(c, e, 0), heDownFedByMe: (s, x, e, c) => TRUE.heDown(s, x, e) && fedBy(c, e, x.seat),
  iAdd: (s, x, e) => e.type === 'laidOff' && e.player === x.seat, iAddYours: (s, x, e) => TRUE.iAdd(s, x, e) && e.owner === 0, youAdd: (s, x, e) => e.type === 'laidOff' && e.player === 0, youAddMine: (s, x, e) => TRUE.youAdd(s, x, e) && e.owner === x.seat,
  youAddMineAgain: (s, x, e, c) => TRUE.youAddMine(s, x, e) && adds(c, x.seat) >= 2, youUnload: (s, x, e, c) => TRUE.youAdd(s, x, e) && adds(c) >= 3 && s.hands[0].length <= 4,
  youOne: (s, x, e, c) => one(c, e, 0) === 1, youOneStuck: (s, x, e, c) => one(c, e, 0) >= 2 && c.counts(x, one(c, e, 0)), youTwo: (s, x, e) => e.player === 0 && s.hands[0].length === 2,
  iOne: (s, x, e, c) => one(c, e, x.seat) === 1, iOneStuck: (s, x, e, c) => one(c, e, x.seat) >= 2 && c.counts(x, one(c, e, x.seat)), iTwo: (s, x, e) => e.player === x.seat && s.hands[x.seat].length === 2,
  heLow: (s, x, e) => e.type === 'discarded' && e.player === x.about && x.about !== x.seat && s.hands[x.about].length <= 2, heOne: (s, x, e, c) => TRUE.heLow(s, x, e) && one(c, e, x.about) === 1, heOneStuck: (s, x, e, c) => TRUE.heLow(s, x, e) && one(c, e, x.about) >= 2 && c.counts(x, one(c, e, x.about)),
  late: (s, x, e) => e.type === 'turn' && e.player === 0 && seats(s).every((i) => down(s, i) === (i !== 0)), lateOnce: (s, x, e) => TRUE.late(s, x, e), lateLong: (s, x, e, c) => TRUE.late(s, x, e) && c.round.filter((l) => l.type === 'turn' && l.player === 0 && l.down.slice(1).every((t) => t !== null)).length >= 3,
  reshuffle: (s, x, e) => e.reshuffled && s.reshuffles > 0, slow: (s, x, e) => e.type === 'slow',
  boastPaid: (s, x, e, c) => ended(e) && last(s)[x.seat] === 0 && c.promised(x.seat), boastLost: (s, x, e, c) => ended(e) && last(s)[x.seat] !== 0 && c.promised(x.seat),
  soClose: (s, x, e) => ended(e) && last(s)[0] === 0 && s.hands[x.seat].length === 1, youSoClose: (s, x, e) => ended(e) && last(s)[x.seat] === 0 && s.hands[0].length === 1,
  iWon: (s, x, e) => ended(e) && last(s)[x.seat] === 0, iWonFirst: (s, x, e) => TRUE.iWon(s, x, e) && s.scores.filter((r) => r[x.seat] === 0).length === 1 && s.scores.length > 2, iWonAgain: (s, x, e, c) => ended(e) && streak(s, x.seat) >= 2 && c.counts(x, streak(s, x.seat)),
  youWon: (s, x, e) => ended(e) && last(s)[0] === 0, youWonAgain: (s, x, e, c) => ended(e) && streak(s, 0) >= 2 && c.counts(x, streak(s, 0)), heWon: (s, x, e) => ended(e) && x.about > 0 && x.about !== x.seat && last(s)[x.about] === 0, heWonAgain: (s, x, e, c) => TRUE.heWon(s, x, e) && streak(s, x.about) >= 2 && c.counts(x, streak(s, x.about)),
  stuck: (s, x, e) => ended(e) && stuck(last(s), x.seat) && last(s)[x.seat] >= 70 && (!/\d/.test(x.text) || x.text.includes(last(s)[x.seat])), youStuck: (s, x, e) => ended(e) && stuck(last(s), 0) && last(s)[0] >= 70,
  heStuck: (s, x, e) => ended(e) && x.about !== x.seat && stuck(last(s), x.about) && (!/\d/.test(x.text) || x.text.includes(last(s)[x.about])), nobody: (s, x, e) => ended(e) && !last(s).includes(0),
  duelLost: (s, x, e, c) => ended(e) && s.phase === 'gameEnd' && c.better(0, x.seat) && s.scoring === 'eliminatoria', duelLostStage: (s, x, e, c) => TRUE.duelLost(s, x, e, c) && c.stage < 3, duelLostFinal: (s, x, e, c) => TRUE.duelLost(s, x, e, c) && c.stage === 3,
  duelWon: (s, x, e, c) => ended(e) && s.phase === 'gameEnd' && c.better(x.seat, 0) && s.scoring === 'eliminatoria', duelWonFinal: (s, x, e, c) => TRUE.duelWon(s, x, e, c) && c.stage === 3,
};
// El tour: si la partida terminara como va, 3 puntos al primero y 1 al segundo.
const running = (s, c) => { const n = seats(s).map((i) => 1 + seats(s).filter((j) => c.better(j, i)).length); return { place: n, was: c.season.seats.map((x) => x.points), then: c.season.seats.map((x, i) => x.points + [3, 1, 0][n[i] - 1]) }; };
const league = (id, test) => { TRUE[id] = (s, x, e, c) => starting(e, s) && !!c.season && test({ ...running(s, c), me: x.seat, season: c.season, x, final: s.roundIndex === s.rounds.length - 1 }); };
league('leaguePass', (r) => r.was[r.me] <= r.was[0] && r.then[r.me] > r.then[0]); league('leagueHold', (r) => r.was[r.me] >= r.was[0] && r.then[r.me] < r.then[0]);
league('leagueNeck', (r) => r.then[0] - r.then[r.me] === 1); league('leagueAhead', (r) => r.then[r.me] - r.then[0] === 1); league('leagueEven', (r) => r.then[r.me] === r.then[0]);
league('leagueYouTop', (r) => r.season.seats[0].top && r.place[0] === 1); league('leagueYouShake', (r) => r.season.seats[0].top && r.place[0] === 3); league('leagueITop', (r) => r.season.seats[r.me].top && r.place[r.me] === 1); league('leagueIShake', (r) => r.season.seats[r.me].top && r.place[r.me] > 1);
league('leagueRun', (r) => r.place[0] === 1 && r.season.seats[0].run >= 2 && (!r.x.line.includes('{fechas}') || r.x.text.toLowerCase().includes(NUMBERS[r.season.seats[0].run])));
league('leagueLastPass', (r) => r.final && r.was[r.me] <= r.was[0] && r.then[r.me] > r.then[0]); league('leagueLastHold', (r) => r.final && r.was[r.me] >= r.was[0] && r.then[r.me] < r.then[0]); league('leagueLastDate', (r) => r.final && r.season.last);
const REMEMBERED = ['pastBeatMe', 'pastIWon', 'pastClose', 'pastLow', 'pastStreak', 'pastDrought', 'heardWin', 'heardLoss', 'pastPoints', 'heardPoints', 'pastRevenge', 'pastDefend'];
const NUMBERS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'];
const counts = (x, n) => !x.line.includes('{veces}') || new RegExp(`(?<!\\p{L})${NUMBERS[n]}(?!\\p{L})`, 'iu').test(x.text);
const wins0 = (s, i) => s.scores.filter((r) => r[i] === 0).length;
/** Quién va mejor, calculado aquí: puntos de cartas o de Moderna, o rondas ganadas en un duelo de Moderna. En un tour o un duelo de Clásica, puntos y después rondas ganadas; estrecho es a 20 puntos o menos. */
function standings(s) {
  const sum = seats(s).map((i) => s.scores.reduce((a, r) => a + r[i], 0)), wins = seats(s).map((i) => s.scores.filter((r) => r.every((v, j) => j === i || v > r[i])).length);
  const cup = sum.map((t, i) => s.scores.filter((r) => r[i] === 0).length - Math.floor(t / 100));
  const classic = (s.tally ?? (s.scoring === 'clasica' ? 'clasico' : 'copa')) === 'clasico';
  if (s.scoring === 'eliminatoria' && !classic) return { better: (a, b) => wins[a] > wins[b] };
  if (classic && s.scoring !== 'clasica' && s.scoring !== 'torneo') { const best = seats(s).map((i) => sum[i] - wins0(s, i) / 100), top = [...sum].sort((a, b) => a - b); return { better: (a, b) => best[a] < best[b], gap: (top[1] - top[0]) / 20 }; }
  if (classic) return { better: (a, b) => sum[a] < sum[b], gap: Infinity };
  const order = seats(s).sort((a, b) => cup[b] - cup[a] || sum[a] - sum[b]);
  return { better: (a, b) => cup[a] > cup[b] || (cup[a] === cup[b] && sum[a] < sum[b]), gap: cup[order[0]] - cup[order[1]] };
}

test('todo lo que se dice es cierto en ese momento, en los cuatro modos', () => {
  assert.deepEqual([...Object.keys(TRUE), ...REMEMBERED].sort(), SCENES.filter((x) => x.when.on !== 'bye').map((x) => x.id).sort(), 'cada escena tiene su comprobación');
  const seen = {}, spoke = new Set(), named = new Set();
  for (let g = 0; g < 600; g++) {
    const setup = { ...(g % 5 ? mixed(g) : { ...COPA(g), stage: 0 }), slow: true, name: g % 7 ? 'Ana' : 'Tú' }, when = new Date(2026, 0, 1 + g, (g * 5) % 24, 30), checked = new Set();
    const d = new Dialogue({ rng: createRng(g), today: () => when });
    let round = [], from = 0;
    follow(d, setup, (e, s, t) => {
      if (e.type === 'deal') { round = []; from = d.said.length; }
      if (e.type === 'luisa') return;
      round.push({ ...e, left: s.hands[e.player]?.length, down: s.downTurn.slice() });
      const [x, re] = d.director.waiting;
      if (!x || x.asked !== t || checked.has(x)) return;
      checked.add(x);
      const c = { when, round, stage: setup.stage, season: setup.season, counts, ...standings(s), promised: (seat) => d.said.slice(from).some((y) => y.scene === 'boast' && y.seat === seat) };
      const say = `«${x.text}» (${x.scene}) tras ${e.type} en ${s.scoring}`;
      if (x.scene.startsWith('chat-')) assert.ok(e.type === 'turn' && e.player > 0 && s.players.some((p) => p.character === scene[x.scene].with), say);
      else assert.ok(TRUE[x.scene](s, x, e, c), say);
      assert.ok(x.seat > 0 && x.seat < s.players.length && x.seat !== x.about, `${say}: habla un rival, y no de sí mismo`);
      if (re) assert.ok(re.seat > 0 && re.seat !== x.seat && s.players.length > 2 && re.re === x.seat, `${say}: ${re.text}`);
      for (const y of re ? [x, re] : [x]) {
        assert.ok(!/[{}]|undefined|null/.test(y.text) && y.text.length <= 42 && /^[¡¿…]*(\p{Lu}|\d)/u.test(y.text), y.text);
        if (setup.name === 'Tú') assert.ok(!y.line.includes('{tu}'), y.text);
        spoke.add(s.players[y.seat].character); if (y.about > 0) named.add(s.players[y.about].character);
      }
      seen[x.scene] = (seen[x.scene] ?? 0) + 1;
    });
  }
  const rare = /Joker|^nobody$/; // dependen mucho de la suerte
  assert.deepEqual(Object.keys(TRUE).filter((id) => !seen[id] && !rare.test(id) && !CLOCK[id] && !/^play/.test(id)), [], 'todas llegan a salir');
  assert.deepEqual(CHARACTERS.map((c) => c.id).filter((id) => !spoke.has(id) || !named.has(id)), [], 'todos hablan y a todos los nombran');
  if (process.env.VER) console.log(seen);
});

test('las jugadas raras también se cuentan bien: jokers y varias cartas agregadas de una vez', () => {
  const s = (more) => ({ players: [{ name: 'Ana' }, { name: 'Ruby', character: 'ruby' }, { name: 'Grace', character: 'grace' }], rounds: ['2t', '3t'], roundIndex: 0, scores: [], downTurn: [null, null, null], hands: [[1, 2, 3, 4], [1, 2, 3], [1, 2, 3]], rules: { fullJokers: { real: 0 } }, turnCount: 5, history: [], phase: 'play', ...more });
  const hear = (state, ...events) => { const out = new Set(); for (let i = 0; i < 60; i++) { const d = new Dialogue({ rng: createRng(i) }); d.on({ type: 'deal' }, state, 0); events.forEach((e, k) => d.on(e, state, 1000 + k)); if (d.director.waiting[0]) out.add(d.director.waiting[0].scene); } return [...out].sort(); };
  const joker = { id: 9, joker: true };
  assert.deepEqual(hear(s(), { type: 'drew', player: 0, from: 'discard', giver: 1, card: joker }), ['heDroppedJoker', 'youTookJoker']);
  assert.deepEqual(hear(s(), { type: 'drew', player: 1, from: 'discard', giver: 0, card: joker }), ['iTookJoker']);
  assert.deepEqual(hear(s(), { type: 'discarded', player: 0, card: joker }), ['youDropJoker']);
  assert.deepEqual(hear(s({ rounds: ['real'] }), { type: 'discarded', player: 0, card: joker }), [], 'en la escala real el joker no sirve');
  const laid = s({ downTurn: [1, 1, 1] });
  assert.deepEqual(hear(laid, { type: 'laidOff', player: 0, owner: 1, count: 2 }), ['youAddMineAgain']);
  assert.ok(!hear(laid, { type: 'laidOff', player: 0, owner: 1, count: 1 }).includes('youAddMineAgain'));
  assert.ok(hear(laid, { type: 'laidOff', player: 0, owner: 2, count: 1 }, { type: 'laidOff', player: 0, owner: 1, count: 1 }).every((id) => id !== 'youAddMineAgain'), 'una a cada uno no es «otra»');
});

test('al retomar una partida guardada, los rivales se acuerdan de lo que ya pasó en ella', () => {
  const card = { id: 7, rank: 5, suit: 0 };
  const s = { players: [{ name: 'Ana' }, { name: 'Ruby', character: 'ruby' }], scoring: 'clasica', rounds: ['2t', '3t', '4t'], roundIndex: 1, scores: [[0, 30]], downTurn: [null, null], hands: [Array(13).fill(1), Array(12).fill(1)], rules: {}, turnCount: 6, phase: 'play',
    history: [{ type: 'discard', player: 1, card }, { type: 'take', player: 0, card }, { type: 'discard', player: 0, card }, { type: 'reshuffle' }, { type: 'discard', player: 1, card }, { type: 'reshuffle' }, { type: 'take', player: 0, card }] };
  const d = new Dialogue({ rng: createRng(2) }); // sin 'deal': la mesa se armó con la ronda empezada
  d.on({ type: 'drew', player: 0, from: 'discard', giver: 1, card }, s, 0);
  const x = d.director.waiting[0];
  assert.equal(x.scene, 'fedYouAgain');
  assert.ok(counts(x, 2), x.text);
});
