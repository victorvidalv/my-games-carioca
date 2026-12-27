// Parejas: la persona y una CPU contra otras dos, sin conexión. Que la mesa pregunte lo que tiene que preguntar y que lo ganado y lo guardado sigan valiendo. Lo que se conversa está en parejas-habla.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pairPlay, playMatch } from './partida.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { recall } from '../js/talk/past.js';
import { pairTalk } from '../js/modes/parejas/talk/index.js';
import { OCCASIONS, pairDownLines, pairEndLines, pairLines, pairPointLines, pairRoundLines } from '../js/modes/parejas/voice.js';
import { mateOf, sidesOf } from '../js/pairs/teams.js';
import { getCharacter, rosterOf } from '../js/people/characters.js';
import { addGame, cleanHistory, readGame } from '../js/save/history.js';
import { openSave, setupIn, summary } from '../js/save/saves.js';
import { cleanSetups, openSetups, seated, setupOf } from '../js/save/setups.js';
import { cleanStars, newStars } from '../js/rewards/stars.js';
import { FREE, ROAD } from '../js/rewards/unlocks.js';
import { Game } from '../js/engine/game.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS, getRound } from '../js/engine/rules.js';

const MODE = 'torneo', MATE = mateOf(0), ROSTER = rosterOf(MODE);
const castAt = (g) => [0, 7, 13].map((k) => ROSTER[(g + k) % ROSTER.length]);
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
