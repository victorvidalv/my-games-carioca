// Parejas: la persona y una CPU contra otras dos, sin conexión. Que la mesa pregunte lo que tiene que preguntar, que lo que se dice sea cierto y que lo ganado y lo guardado sigan valiendo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TESSA_ID } from '../js/tessa/index.js';
import { follow, playMatch } from './partida.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { MAX_LENGTH, allPhrases, cleanMemory } from '../js/talk/phrases.js';
import { SCENES } from '../js/talk/scenes.js';
import { VOICES } from '../js/talk/voices/index.js';
import { recall } from '../js/talk/past.js';
import { PAIR_SCENES, pairTalk } from '../js/modes/parejas/talk.js';
import { OCCASIONS, pairDownLines, pairEndLines, pairLines, pairPointLines, pairRoundLines } from '../js/modes/parejas/voice.js';
import { MATES } from '../js/pairs/talk.js';
import { mateOf, mates, sidesOf } from '../js/pairs/teams.js';
import { playWith, ready } from '../js/pairs/ai/index.js';
import { getCharacter, rosterOf } from '../js/app/characters.js';
import { addGame, cleanHistory, readGame } from '../js/app/history.js';
import { openSave, setupIn, summary } from '../js/app/saves.js';
import { cleanSetups, openSetups, seated, setupOf } from '../js/app/setups.js';
import { cleanStars, newStars } from '../js/app/stars.js';
import { FREE, ROAD } from '../js/app/unlocks.js';
import { Game } from '../js/engine/game.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS, getRound } from '../js/engine/rules.js';

const MODE = 'torneo', MATE = mateOf(0), ROSTER = rosterOf(MODE), BOTH = [...MATES, ...PAIR_SCENES];
const castAt = (g) => [0, 7, 13].map((k) => ROSTER[(g + k) % ROSTER.length]);
/** Lo mismo que hace la mesa (js/modes/parejas/table.js), con una persona que a veces dice que no. */
const pairPlay = (seed, asked = []) => {
  const rng = createRng(seed);
  return (p, game, cpus, tell) => {
    const view = game.view(p), mate = game.state.hands[mateOf(p)], person = p === MATE, plan = person ? ready(cpus[p], view, mate) : null, told = plan ? rng() < .5 : null;
    if (plan) asked.push({ told, plan, view });
    if (told === false) tell({ type: 'waited' });
    return playWith(cpus[p], view, mate, { told, person });
  };
};
const setup = (g, more = {}) => ({ cast: castAt(g), scoring: MODE, tally: g % 2 ? 'clasico' : 'copa', seed: 7000 + g, choose: pairPlay(g), ...more });

// ── La mesa ──

test('las partidas llegan al final con cualquiera de los dos puntajes; la pareja pregunta, y se hace lo que se le dice', () => {
  const asked = [];
  for (let g = 0; g < 12; g++) {
    const mine = [], { game } = playMatch(setup(g, { choose: pairPlay(g, mine) }), () => {});
    assert.equal(game.state.phase, 'gameEnd');
    assert.equal(game.state.scores.length, 8);
    assert.equal(game.state.tally, g % 2 ? 'clasico' : 'copa');
    const [first, second] = sidesOf(game.state);
    assert.ok(g % 2 ? first.total <= second.total : first.cup >= second.cup);
    asked.push(...mine);
  }
  assert.ok(asked.length > 40 && asked.some((x) => x.told) && asked.some((x) => !x.told), `${asked.length} preguntas`);
  for (const { plan, view } of asked) {
    assert.equal(plan.groups.length, view.needs.length);
    assert.ok(plan.left >= 0 && plan.groups.flat().every((c) => view.hand.includes(c)));
  }
});

// ── Lo que se dicen ──

const lines = (id) => [VOICES.parejas.common, ...Object.values(VOICES.parejas.cast).map((v) => v.lines)].flatMap((l) => l[id] ?? []);
test('cada uno de a bordo tiene qué decirle a su pareja, y sus frases caben, no se repiten y se pueden decir', () => {
  assert.deepEqual(Object.keys(VOICES.parejas.cast).sort(), [...ROSTER, TESSA_ID].sort());
  const ids = new Set(BOTH.map((x) => x.id)), all = [], board = Object.entries(VOICES.parejas.cast).filter(([id]) => id !== TESSA_ID).map(([, v]) => v.lines); // lo de Tessa, en tessa.test.js
  for (const l of [VOICES.parejas.common, ...board]) for (const [id, list] of Object.entries(l)) { assert.ok(ids.has(id), id); all.push(...list); }
  assert.ok(all.length > 200, `${all.length} frases`);
  assert.deepEqual(all.filter((t, i) => all.indexOf(t) !== i || t.length > MAX_LENGTH), []);
  for (const [id, v] of Object.entries(VOICES.parejas.cast)) for (const x of ['helloMate', 'mateDown', 'mateWon', 'iWonMate', 'waited']) assert.ok(v.lines[x]?.length, `${id}: ${x}`);
  for (const { id } of BOTH.filter((x) => !['behind', 'bothDown'].includes(x.id))) { // ésas las dice sólo Tessa
    // Quien no ha puesto su nombre no oye las que lo llevan.
    assert.ok(lines(id).some((t) => !t.includes('{')) || id === 'palWon', `${id} necesita una frase sin nombre`);
    for (const t of lines(id)) for (const [, key] of t.matchAll(/\{(\w+)\}/g)) assert.ok(key === 'tu' || (key === 'otro' && id === 'palWon'), t);
  }
  // Se recuerdan entre partidas aunque en medio se juegue en otro modo, igual que las demás.
  assert.deepEqual(cleanMemory(all), all.slice(-cleanMemory(all).length));
  assert.ok(all.every((t) => allPhrases().includes(t)));
});

test('lo que se dice de a dos es cierto: quién es la pareja de quién, quién cerró y quién va ganando', () => {
  const heard = {}, talks = [];
  const team = (s, a, b) => mates(a, b) || a === b, won = (s) => s.result.winner;
  const TRUE = {
    helloMate: (s, x, e) => e.type === 'start' && !s.scores.length && x.seat === MATE, helloTeams: (s, x, e) => e.type === 'start' && !s.scores.length,
    ourLead: (s, x, e) => e.type === 'start' && x.seat === MATE && sidesOf(s)[0].players.includes(0) && sidesOf(s)[1].place > 1,
    mateDown: (s, x, e) => e.type === 'laidDown' && e.player === 0 && x.seat === MATE, mateOne: (s, x, e) => e.type === 'discarded' && e.player === 0 && s.hands[0].length === 1 && x.seat === MATE,
    mateWon: (s, x) => won(s) === 0 && x.seat === MATE, iWonMate: (s, x) => won(s) === MATE && x.seat === MATE, palWon: (s, x) => x.seat !== MATE && x.about === won(s) && team(s, x.seat, won(s)) && won(s) !== x.seat,
    waited: (s, x, e) => e.type === 'waited' && x.seat === MATE,
    // Lo que sólo se le dice a un rival, o de un rival.
    ...Object.fromEntries(['youDown', 'youOpen', 'youDownBefore', 'youWon', 'youWonAgain', 'youOne', 'youUnload', 'heardWin', 'heardLoss', 'pastBeatMe', 'pastIWon'].map((id) => [id, (s, x) => x.seat !== MATE])),
    heWon: (s, x) => !team(s, x.about, x.seat), heOne: (s, x) => !team(s, x.about, x.seat), soClose: (s, x) => !team(s, won(s), x.seat),
  };
  for (let g = 0; g < 54; g++) {
    const d = new Dialogue({ rng: createRng(g), today: () => new Date(2026, 0, 6, 15), ...pairTalk() });
    let last = null, n = 0;
    follow(d, setup(g, { slow: true }), (e, s) => {
      for (const x of [...d.director.waiting, ...d.said.slice(n)]) {
        if (x === last || x.checked) continue;
        x.checked = true;
        assert.ok(!['heFedYou', 'youLead', 'iLead', 'heLeads', 'even', 'againMate', 'foeMate', 'exMate'].includes(x.scene), x.scene);
        if (TRUE[x.scene] && !x.re) assert.ok(TRUE[x.scene](s, x, e), `${x.scene}: «${x.text}»`);
      }
      n = d.said.length;
    });
    for (const x of d.said) { heard[x.scene] = (heard[x.scene] ?? 0) + 1; assert.ok(!/[{}]|undefined|null/.test(x.text), x.text); if (setup(g).tally === 'clasico') assert.ok(!Object.values(VOICES.torneo.cup).flat().includes(x.line), x.line); }
    talks.push(d.said.length);
  }
  if (process.env.VER) console.log(heard);
  for (const id of ['helloMate', 'helloTeams', 'mateDown', 'mateWon', 'iWonMate', 'palWon', 'waited', 'ourLead']) assert.ok(heard[id], `nunca salió ${id}`);
  const often = talks.reduce((a, b) => a + b) / talks.length;
  assert.ok(often > 8 && often < 45, `${often} globos por partida: se conversa sin molestar`);
});

const results = (state) => { const sides = sidesOf(state); return state.players.map((_, player) => ({ ...sides.find((x) => x.players.includes(player)), player })); };
/** Una partida de a dos terminada: total de cada ronda de la persona, su pareja y los rivales. */
const played = ([rival1, mate, rival2], scores, tally = 'clasico') => ({ players: [{ name: 'Ana', character: 'risa' }, ...[rival1, mate, rival2].map((character) => ({ character, name: getCharacter(character, MODE).name }))], rounds: scores.map(() => '2t'), scoring: MODE, tally, scores });

test('se acuerda de quién fue la pareja y quiénes los rivales', () => {
  const [a, b, c, d] = ROSTER, s = played([a, b, c], [[0, 40, 10, 50], [0, 60, 20, 30]]), past = addGame([], s, results(s), MATE);
  assert.deepEqual(past, cleanHistory(JSON.parse(JSON.stringify(past))));
  assert.equal(past[0].mate, b);
  assert.deepEqual(past[0].rivals.map((r) => r.id), [a, c]);
  assert.deepEqual([readGame(past[0]).won, readGame(past[0]).size], [true, 2]);
  const now = { scoring: MODE, rounds: ['2t'] };
  assert.deepEqual([recall(past, b, now).wasMate, recall(past, b, now).met, recall(past, b, now).wasFoe], [true, undefined, undefined]);
  assert.deepEqual([recall(past, a, now).wasFoe, recall(past, a, now).met], [true, 'beatMe']);
  assert.equal(recall(past, d, now).heard, 'won');
  // Quién saluda y cómo, según con quién se vuelve a jugar.
  const greet = (cast) => { const out = new Set(); for (let i = 0; i < 900; i++) { const t = new Dialogue({ rng: createRng(i), past, ...pairTalk() }), st = { ...Game.create({ players: played(cast, []).players, rounds: ['2t'], seed: 4, scoring: MODE }).state }; t.on({ type: 'deal' }, st, 0); t.on({ type: 'start' }, st, 1000); const x = t.director.waiting[0]; if (x) out.add(`${x.scene} ${x.seat}`); } return out; };
  const same = greet([a, b, c]), swapped = greet([b, a, c]);
  assert.ok(same.has('againMate 2') && !same.has('foeMate 2') && ![...same].some((x) => x.startsWith('exMate')));
  assert.ok(swapped.has('foeMate 2') && swapped.has('exMate 1') && ![...swapped].some((x) => x.startsWith('againMate')));
  assert.ok(![...same, ...swapped].some((x) => /^(heard|pastBeatMe).* 2$/.test(x)), 'a la pareja no se le habla de revancha');
});

// ── Luisa ──

test('lo que dice Luisa nombra la ronda que toca, y no llama ganador a quien no fue', () => {
  const text = (l) => l.map((x) => x.text).join(' ');
  assert.equal(OCCASIONS.length, 9);
  GAME_ROUNDS.forEach((id, i) => {
    const all = pairRoundLines(id, i + 1, GAME_ROUNDS.length);
    assert.ok(all.length >= 2, id);
    for (const { text: t } of all) {
      if (getRound(id).needs.includes('sucia')) assert.match(t, /escala sucia/i);
      if (id === '2t') assert.match(t, /dos tríos/i);
      assert.doesNotMatch(t, /copa|punto en juego/i, 'sirve en los dos formatos');
    }
    assert.equal(all.some((x) => pairLines('open').some((y) => y.file === x.file)), i === 0);
    assert.equal(all.some((x) => pairLines('last').some((y) => y.file === x.file)), i === GAME_ROUNDS.length - 1);
  });
  assert.match(text(pairDownLines(true)), /tu equipo/); assert.doesNotMatch(text(pairDownLines(false)), /tu equipo/);
  assert.match(text(pairPointLines(true)), /tu equipo/); assert.doesNotMatch(text(pairPointLines(false)), /tu equipo|para ti/);
  assert.doesNotMatch(text(pairEndLines('win')), /copa|estrella/); assert.match(text(pairEndLines('win', { stars: 2 })), /estrellas azules/);
  assert.doesNotMatch(text(pairEndLines('lose')), /estrella|copa/); assert.match(text(pairEndLines('tie')), /empate/i);
  assert.match(text(pairEndLines('lose', { tiebreak: true })), /desempate/);
});

// ── Lo ganado y lo guardado ──

test('las estrellas de la Copa siguen siendo las de Parejas; al ganar, son por los dos rivales y no por la pareja', () => {
  const [a, b, c] = ROSTER, copa = cleanStars({ [a]: ['facil'], [b]: ['facil', 'normal'] });
  const s = { ...played([a, b, c], [[0, 40, 10, 50]]) };
  s.players.forEach((p, i) => { if (i) Object.assign(p, { cpu: true, level: 'normal' }); });
  const places = results(s).map((x) => x.place), won = newStars(copa, s, places);
  assert.deepEqual(places, [1, 2, 1, 2]);
  assert.deepEqual(won.map((x) => x.id).sort(), [a, c].sort());
  assert.deepEqual(newStars(cleanStars({ [a]: ['normal'] }), s, places).map((x) => x.id), [c], 'la que ya se ganó en la Copa no se gana de nuevo');
  assert.deepEqual(newStars(copa, s, [2, 1, 2, 1]), []);
});

test('una Copa a medias de antes se sigue como se empezó, y una de a dos vuelve de a dos', () => {
  const old = Game.create({ players: [{ name: 'Ana', character: 'risa' }, ...castAt(2).map((character) => ({ name: 'x', character, cpu: true, level: 'dificil' }))], rounds: [...GAME_ROUNDS], seed: 9, scoring: MODE }).state;
  delete old.tally;
  const before = openSave(MODE, { state: JSON.parse(JSON.stringify(old)), ui: {} });
  assert.equal(before.pairs, undefined);
  assert.deepEqual(setupIn(before), { level: 'dificil', tally: 'copa' });
  assert.match(JSON.stringify(summary(before)), /Moderna de antes/);
  const now = openSave(MODE, { state: { ...JSON.parse(JSON.stringify(old)), tally: 'clasico' }, ui: {}, pairs: true });
  assert.equal(now.pairs, true);
  assert.deepEqual(setupIn(now), { level: 'dificil', tally: 'clasico' });
  assert.match(JSON.stringify(summary(now)), /Clásica/);
  // Con menos gente no es de a dos, aunque lo diga.
  assert.equal(openSave(MODE, { state: { ...old, players: old.players.slice(0, 3) }, ui: {}, pairs: true }).pairs, undefined);
  assert.equal(openSave(MODE, { state: {}, pairs: true }), null);
});

test('en Parejas nunca queda un puesto vacío, y lo elegido en la Copa se conserva', () => {
  const free = ROAD[MODE].slice(0, FREE), old = { scoring: MODE, cast: [free[3], null, null], level: 'experto', tally: null, modes: { [MODE]: { cast: [free[3], null, null], level: 'experto' } } };
  cleanSetups(old);
  openSetups(old, { clasica: {}, [MODE]: {}, invertido: {} }, { clasica: [], [MODE]: [], invertido: [], mazos: [] });
  const { cast, level, tally } = setupOf(old, MODE);
  assert.equal(cast.filter(Boolean).length, 3);
  assert.equal(new Set(cast).size, 3);
  assert.ok(cast.includes(free[3]));
  assert.deepEqual([level, tally], ['experto', 'copa']);
  assert.ok(cast.every((id) => free.includes(id)), 'sólo entran los que ya están abiertos');
  assert.equal(seated([null, null, null], MODE, {}, { [MODE]: [] }).filter(Boolean).length, 3);
});

test('las escenas de siempre siguen estando, menos las que de a dos no serían ciertas', () => {
  const { scenes } = pairTalk(), ids = scenes.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(SCENES.map((x) => x.id).filter((id) => !ids.includes(id)).sort(), ['heFedYou', 'heLeads', 'iLead', 'youLead']);
});
