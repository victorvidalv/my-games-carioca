import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { AVATARS, CHARACTERS, getAvatar, getCharacter, guestsOf, headshot, nameRivals, portrait, rosterOf, showMode } from '../js/people/characters.js';
import { INVITED, SKINS, VISITORS } from '../js/people/skins.js';
import { cleanStars } from '../js/rewards/stars.js';
import { createRng } from '../js/engine/rng.js';
import { SCORING } from '../js/engine/scoring.js';
import { addGame, cleanHistory } from '../js/save/history.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { SCENES } from '../js/talk/scenes.js';
import { BASE, VOICES } from '../js/people/voices/index.js';
import { allPhrases, cleanMemory, MAX_LENGTH } from '../js/talk/phrases.js';

const MODES = ['clasica', ...Object.keys(SKINS)], ids = CHARACTERS.map((c) => c.id);
const LOOKS = [...MODES, 'calle'], cast = (mode) => (MODES.includes(mode) ? rosterOf(mode) : guestsOf(mode)); // con el elenco del multijugador, que no es de ningún modo de puntaje y habla en el servidor (sala-habla.test.js)
/** Lo que alguien diría en ese momento de la partida. */
const hear = (s, options, event) => { const d = new Dialogue(options), state = { history: [], ...s }; d.on({ type: 'deal' }, state, 0); d.on(event, state, 1000); return d.director.waiting[0]; };

test('cada modo tiene a sus 18 rivales y a sus invitados, y ningún nombre se repite entre modos', () => {
  for (const mode of Object.keys(SCORING)) assert.ok(MODES.includes(mode), `faltan los rivales de ${mode}`);
  for (const mode of Object.keys(SKINS)) assert.deepEqual(Object.keys(SKINS[mode]).sort(), [...ids].sort(), mode);
  const names = LOOKS.flatMap((mode) => cast(mode).map((id) => getCharacter(id, mode).name));
  assert.equal(new Set(names).size, LOOKS.flatMap(cast).length);
  for (const n of names) assert.match(n, /^[A-Z][a-z]{2,8}$/);
});

test('cada rival tiene busto e ícono propios en su modo, sin imágenes de más', () => {
  const all = LOOKS.flatMap((mode) => [...cast(mode), ...Object.keys(VISITORS[mode] ?? {})].map((id) => [id, mode]));
  const files = all.flatMap((who) => [portrait(...who), headshot(...who)]);
  assert.equal(new Set(files).size, files.length);
  for (const f of files) assert.ok(existsSync(f), f);
  const found = readdirSync('img/characters', { recursive: true }).filter((f) => f.endsWith('.webp'));
  assert.equal(found.length, files.length);
});

test('el modo en pantalla decide quién es cada rival; la persona no cambia', () => {
  showMode('torneo');
  assert.equal(getCharacter('scarlett').name, 'Edmund');
  assert.equal(getCharacter('scarlett').id, 'scarlett');
  assert.equal(headshot('scarlett'), 'img/characters/torneo/scarlett-head.webp');
  assert.equal(portrait('risa'), 'img/players/risa.webp');
  assert.equal(getCharacter('scarlett', 'clasica').name, 'Scarlett');
  showMode('clasica');
  assert.equal(portrait('scarlett'), 'img/characters/scarlett.webp');
  assert.equal(getCharacter('nadie'), undefined);
});

test('los avatares de quien juega: los que ya se podían elegir siguen, cada uno con sus imágenes y sin confundirse con un rival', () => {
  const mine = AVATARS.map((a) => a.id), rivals = LOOKS.flatMap((mode) => cast(mode));
  assert.equal(new Set(mine).size, mine.length);
  assert.equal(getAvatar('uno que no existe').id, 'risa');
  // Están en partidas y ajustes guardados: no se pueden quitar ni renombrar.
  for (const id of ['risa', 'paja', 'guino', 'afro', 'rubia', 'lentes', 'rulos', 'ala', 'traje']) assert.equal(getAvatar(id).id, id);
  for (const id of mine) assert.ok(!rivals.includes(id), id);
  const files = AVATARS.flatMap((a) => [portrait(a.id), headshot(a.id)]);
  assert.deepEqual(readdirSync('img/players').map((f) => `img/players/${f}`).sort(), files.sort());
});

test('una partida guardada antes de este cambio toma los nombres de su modo', () => {
  const players = [{ name: 'Ana', character: 'risa' }, { name: 'Scarlett', character: 'scarlett', cpu: true }];
  nameRivals({ players, scoring: 'invertido' });
  assert.deepEqual(players.map((p) => p.name), ['Ana', 'Victoria']);
});

test('ninguna frase nombra a un rival que no sea de su modo, escrita o hablada', () => {
  // Los nombres salen siempre de la partida. Sólo las charlas de un modo (chats) nombran a alguien, y tiene que ser quien participa en ellas.
  const names = MODES.flatMap((mode) => rosterOf(mode).map((id) => getCharacter(id, mode).name)), named = new RegExp(`(?<![\\p{L}])(${names.join('|')})(?![\\p{L}])`, 'u');
  const chats = Object.entries(VOICES).flatMap(([mode, v]) => (v.chats ?? []).map((x) => ({ ...x, mode })));
  const inChats = new Set(chats.flatMap((x) => [...x.lines, ...x.answers.flatMap((a) => a.lines)]));
  assert.deepEqual(allPhrases().filter((t) => named.test(t) && !inChats.has(t)), []);
  for (const x of chats) for (const t of [...x.lines, ...x.answers.flatMap((a) => a.lines)]) for (const [n] of t.matchAll(new RegExp(named, 'gu'))) assert.ok([x.as, x.with].some((id) => getCharacter(id, x.mode).name === n), `${x.id}: ${t}`);
  assert.ok(!named.test(readFileSync('js/audio/voice.js', 'utf8').replace(/^\s*\/\/.*$/gm, '')), 'la voz');

  // Con partidas recientes de todos los modos, sólo se nombra a gente del que se juega.
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647), int = (n) => Math.floor(rng() * n);
  const playable = Object.keys(SCORING), heard = Object.fromEntries(playable.map((m) => [m, new Set()]));
  const table = (scoring) => rosterOf(scoring).sort(() => rng() - .5).slice(0, 1 + int(3));
  for (let i = 0; i < 9000; i++) {
    let past = [];
    for (let g = 0; g < 7; g++) {
      const scoring = playable[int(playable.length)];
      past = addGame(past, { rounds: Array(8), scoring, players: [{}, ...table(scoring).map((character) => ({ character }))] }, [0, 1, 2, 3].map((player) => ({ player, total: 20 + int(200), cup: int(2) ? null : int(5) })));
    }
    const scoring = playable[i % playable.length], here = rosterOf(scoring).map((id) => getCharacter(id, scoring).name), last = int(3) ? 0 : 1, now = table(scoring);
    const s = { players: [{ name: 'Tú' }, ...now.map((id) => ({ name: getCharacter(id, scoring).name, character: id }))], rounds: ['2t', '3t'], scoring, roundIndex: last, scores: last ? [Array(now.length + 1).fill(9)] : [], downTurn: Array(now.length + 1).fill(null), hands: Array(now.length + 1).fill([]), rules: {} };
    const x = hear(s, { rng, past }, { type: 'start' }), said = x?.text.match(new RegExp(named, 'gu')) ?? [];
    for (const n of said) { assert.ok(here.includes(n), `"${x.text}" en ${scoring}`); heard[scoring].add(n); }
  }
  for (const m of playable) assert.ok(heard[m].size > 9, `en ${m} se nombran entre ellos`);
});

test('cada modo guarda sus propios recuerdos', () => {
  const play = (past, scoring, total) => addGame(past, { rounds: Array(8), scoring, players: [{}, { character: 'ruby' }] }, [{ player: 0, total, cup: null }, { player: 1, total: 90, cup: null }]);
  let past = play([], 'clasica', 50);
  for (let i = 0; i < 5; i++) past = play(past, 'torneo', 200 + i);
  assert.deepEqual(past.map((g) => [g.scoring, g.you]), [['clasica', 50], ['torneo', 202], ['torneo', 203], ['torneo', 204]]);
  assert.equal(cleanHistory([{ you: 1, rivals: [{ id: 'ruby', total: 2 }] }])[0].scoring, 'clasica'); // de antes de que hubiera skins
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  const said = (scoring) => new Set(Array.from({ length: 1500 }, () => hear({ players: [{ name: 'Ana' }, { name: getCharacter('ruby', scoring).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring, roundIndex: 0, scores: [], downTurn: [null, null], hands: [[], []], rules: {} }, { rng, past }, { type: 'start' })?.scene));
  assert.ok(said('clasica').has('pastBeatMe') && !said('clasica').has('pastIWon'));
  assert.ok(said('torneo').has('pastIWon') && !said('torneo').has('pastBeatMe'));
  assert.ok(![...said('invertido')].some((id) => /^(past|heard)/.test(id)));
});

test('las frases de un modo son cortas, propias, y sólo salen en él', () => {
  const lines = Object.fromEntries(SCENES.map((x) => [x.id, x.lines])), all = Object.values(VOICES).flatMap((m) => Object.values(m.common).flat());
  for (const [mode, { common, over }] of Object.entries(VOICES)) {
    if (over) continue; // Parejas, encima de otras: parejas.test.js
    assert.ok(MODES.includes(mode), mode);
    for (const [id, own] of Object.entries(common)) {
      assert.ok(lines[id], id);
      assert.ok(own.length * 3 <= lines[id].length + own.length, `${mode} ${id}: son un toque, no la mayoría`);
      for (const t of own) { assert.ok(t.length <= MAX_LENGTH, t); assert.ok(!/\{(?!tu\})/.test(t), t); }
    }
  }
  assert.deepEqual(cleanMemory(all), all);
  const rng = createRng(5);
  for (const mode of MODES) {
    const s = { players: [{ name: 'Ana' }, { name: getCharacter('ruby', mode).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring: mode, roundIndex: 1, scores: [[20, 30]], downTurn: [null, null], hands: [[], []], rules: {} };
    const heard = new Set(Array.from({ length: 3000 }, () => hear(s, { rng, today: () => null }, { type: 'start' })?.line));
    for (const [m, { common, over }] of Object.entries(VOICES)) if (!over) assert.equal(common.nextRound.some((t) => heard.has(t)), m === mode, `${m} en ${mode}`);
  }
});

test('cada rival tiene frases de quien es en su modo, y sólo las dice ahí', () => {
  assert.deepEqual(Object.keys(VOICES).filter((m) => !VOICES[m].over).sort(), [...MODES].sort());
  assert.deepEqual(Object.keys(BASE).sort(), [...ids].sort());
  for (const mode of MODES) {
    assert.deepEqual(Object.keys(VOICES[mode].cast).sort(), rosterOf(mode).sort(), mode);
    for (const id of rosterOf(mode)) {
      const { lines } = VOICES[mode].cast[id];
      assert.ok(Object.keys(lines).length >= 8, `${mode} ${id}`);
      assert.ok(!Object.hasOwn(lines, mode === 'eliminatoria' ? 'hello' : 'helloDuel'), 'el Torneo se saluda distinto');
      assert.deepEqual(cleanMemory(Object.values(lines).flat()), Object.values(lines).flat());
    }
  }
  const rng = createRng(5);
  for (const mode of MODES) {
    const s = { players: [{ name: 'Ana' }, { name: getCharacter('ruby', mode).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring: mode, roundIndex: 1, scores: [[20, 30]], downTurn: [null, 1], hands: [[1], [1, 2]], turnCount: 4, rules: {} };
    const heard = new Set(Array.from({ length: 2000 }, () => hear(s, { rng }, { type: 'laidDown', player: 1, cards: [] })?.line));
    for (const m of MODES) assert.equal(VOICES[m].cast.ruby.lines.iDownFirst.some((t) => heard.has(t)), m === mode, `${m} en ${mode}`);
  }
});

test('los invitados existen sólo en su modo', () => {
  assert.equal(Object.keys(INVITED.eliminatoria).length, 18);
  const all = Object.values(INVITED).flatMap((x) => Object.keys(x));
  assert.equal(new Set([...all, ...ids]).size, all.length + ids.length, 'cada id es de alguien distinto');
  for (const mode of MODES) {
    const mine = Object.keys(INVITED[mode] ?? {});
    assert.deepEqual(rosterOf(mode), [...ids, ...mine]);
    for (const id of all) assert.equal(getCharacter(id, mode)?.id, mine.includes(id) ? id : undefined, `${id} en ${mode}`);
  }
  showMode('eliminatoria');
  assert.deepEqual([getCharacter('gordon').id, getCharacter('gordon').name, getCharacter('gordon').plays, portrait('gordon')], ['gordon', 'Gordon', 'arriesga', 'img/characters/eliminatoria/gordon.webp']);
  showMode('clasica');
  // Se acuerdan de quien jugó con ellos, pero sólo donde existen; y no suman estrellas por rival.
  const met = (scoring) => cleanHistory([{ you: 10, scoring, rivals: [{ id: 'gordon', total: 30 }] }]).length;
  assert.deepEqual(MODES.map(met), MODES.map((m) => (m === 'eliminatoria' ? 1 : 0)));
  assert.ok(all.every((id) => !Object.hasOwn(cleanStars({ gordon: ['facil'] }), id)));
});
