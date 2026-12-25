import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CHARACTERS, getCharacter, headshot, nameRivals, portrait, showMode } from '../js/app/characters.js';
import { SKINS } from '../js/app/skins.js';
import { SKIN_LINES } from '../js/app/skin-lines.js';
import { SCORING } from '../js/engine/scoring.js';
import { addGame, cleanHistory } from '../js/app/history.js';
import { CASES, Chatter, cleanMemory, MAX_LENGTH, MODE_LINES, OWN } from '../js/app/chatter.js';

const MODES = ['clasica', ...Object.keys(SKINS)], ids = CHARACTERS.map((c) => c.id);

test('cada modo tiene a sus 18 rivales, y ningún nombre se repite entre modos', () => {
  for (const mode of Object.keys(SCORING)) assert.ok(MODES.includes(mode), `faltan los rivales de ${mode}`);
  for (const mode of Object.keys(SKINS)) assert.deepEqual(Object.keys(SKINS[mode]).sort(), [...ids].sort(), mode);
  const names = MODES.flatMap((mode) => ids.map((id) => getCharacter(id, mode).name));
  assert.equal(new Set(names).size, MODES.length * 18);
  for (const n of names) assert.match(n, /^[A-Z][a-z]{2,8}$/);
});

test('cada rival tiene busto e ícono propios en su modo, sin imágenes de más', () => {
  const files = MODES.flatMap((mode) => ids.flatMap((id) => [portrait(id, mode), headshot(id, mode)]));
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

test('una partida guardada antes de este cambio toma los nombres de su modo', () => {
  const players = [{ name: 'Ana', character: 'risa' }, { name: 'Scarlett', character: 'scarlett', cpu: true }];
  nameRivals({ players, scoring: 'invertido' });
  assert.deepEqual(players.map((p) => p.name), ['Ana', 'Victoria']);
});

test('ninguna frase nombra a un rival que no sea de su modo, escrita o hablada', () => {
  // Escritas a mano: ni las de los rivales ni las de la voz llevan nombres; siempre salen de la partida.
  const names = MODES.flatMap((mode) => ids.map((id) => getCharacter(id, mode).name)), named = new RegExp(`(?<![\\p{L}])(${names.join('|')})(?![\\p{L}])`, 'u');
  for (const f of ['js/app/chatter.js', 'js/app/skin-lines.js', 'js/audio/voice.js']) assert.ok(!named.test(readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '')), f);

  // Con partidas recientes de todos los modos, sólo se nombra a gente del que se juega.
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647), int = (n) => Math.floor(rng() * n);
  const playable = Object.keys(SCORING), heard = Object.fromEntries(playable.map((m) => [m, new Set()]));
  const table = () => [...ids].sort(() => rng() - .5).slice(0, 1 + int(3));
  for (let i = 0; i < 9000; i++) {
    let past = [];
    for (let g = 0; g < 7; g++) {
      const scoring = playable[int(playable.length)];
      past = addGame(past, { rounds: Array(8), scoring, players: [{}, ...table().map((character) => ({ character }))] }, [0, 1, 2, 3].map((player) => ({ player, total: 20 + int(200), cup: scoring === 'clasica' ? null : int(5) })));
    }
    const scoring = playable[i % playable.length], here = ids.map((id) => getCharacter(id, scoring).name), last = int(3) ? 0 : 1, now = table();
    const s = { players: [{ name: 'Tú' }, ...now.map((id) => ({ name: getCharacter(id, scoring).name, character: id }))], rounds: ['2t', '3t'], scoring, roundIndex: last, scores: last ? [Array(now.length + 1).fill(9)] : [], downTurn: Array(now.length + 1).fill(null), hands: Array(now.length + 1).fill([]), rules: {} };
    const x = new Chatter({ rng, past }).react(s, { type: 'start' }), said = x?.text.match(new RegExp(named, 'gu')) ?? [];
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
  const said = (scoring) => new Set(Array.from({ length: 1500 }, () => new Chatter({ rng, past }).react({ players: [{ name: 'Ana' }, { name: getCharacter('ruby', scoring).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring, roundIndex: 0, scores: [], downTurn: [null, null], hands: [[], []], rules: {} }, { type: 'start' })?.id));
  assert.ok(said('clasica').has('pastBeatMe') && !said('clasica').has('pastIWon'));
  assert.ok(said('torneo').has('pastIWon') && !said('torneo').has('pastBeatMe'));
  assert.ok(![...said('invertido')].some((id) => /^(past|heard)/.test(id)));
});

test('las frases de un modo son cortas, propias, y sólo salen en él', () => {
  const others = [...Object.values(CASES).flatMap((c) => c.lines), ...Object.values(OWN).flatMap((o) => Object.values(o).flat())], all = Object.values(MODE_LINES).flatMap((m) => Object.values(m).flat());
  assert.equal(new Set([...all, ...others]).size, all.length + new Set(others).size);
  for (const [mode, cases] of Object.entries(MODE_LINES)) {
    assert.ok(Object.hasOwn(SKINS, mode), mode);
    for (const [id, lines] of Object.entries(cases)) {
      assert.ok(CASES[id], id);
      assert.ok(lines.length * 3 <= CASES[id].lines.length + lines.length, `${mode} ${id}: son un toque, no la mayoría`);
      for (const t of lines) { assert.ok(t.length <= MAX_LENGTH, t); assert.ok(!/\{(?!tu\})/.test(t), t); }
    }
  }
  assert.deepEqual(cleanMemory(all), all);
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  for (const mode of MODES) {
    const s = { players: [{ name: 'Ana' }, { name: getCharacter('ruby', mode).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring: mode, roundIndex: 1, scores: [[20, 30]], downTurn: [null, null], hands: [[], []], rules: {} };
    const heard = new Set(Array.from({ length: 3000 }, () => new Chatter({ rng, today: () => null }).react(s, { type: 'start' })?.line));
    for (const [m, cases] of Object.entries(MODE_LINES)) assert.equal(cases.startNext.some((t) => heard.has(t)), m === mode, `${m} en ${mode}`);
  }
});

test('cada rival tiene frases de quien es en su modo, y sólo las dice ahí', () => {
  const flat = (o) => Object.values(o).flatMap((x) => (Array.isArray(x) ? x : x.lines ?? flat(x)));
  const all = flat(SKIN_LINES), rest = [...flat(CASES), ...flat(OWN), ...flat(MODE_LINES)];
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual(all.filter((t) => rest.includes(t)), []);
  assert.deepEqual(cleanMemory(all), all);
  for (const mode of Object.keys(SKINS)) {
    assert.deepEqual(Object.keys(SKIN_LINES[mode]).sort(), [...ids].sort(), mode);
    for (const id of ids) for (const [event, lines] of Object.entries(SKIN_LINES[mode][id])) {
      assert.ok(CASES[event], `${mode} ${id} ${event}`);
      assert.ok(event !== (mode === 'eliminatoria' ? 'startFirst' : 'startDuel'), 'el Torneo se saluda distinto');
      for (const t of lines) { assert.ok(t.length <= MAX_LENGTH, t); assert.ok(!/\{(?!tu\})/.test(t), t); }
    }
  }
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  for (const mode of MODES) {
    const s = { players: [{ name: 'Ana' }, { name: getCharacter('ruby', mode).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring: mode, roundIndex: 1, scores: [[20, 30]], turn: 1, downTurn: [null, null], hands: [[], []], rules: {} };
    let clock = 0; const heard = new Set(Array.from({ length: 4000 }, () => new Chatter({ rng, now: () => (clock += 60000), today: () => null }).react(s, { type: 'turn', player: 1 })?.line));
    for (const m of Object.keys(SKIN_LINES)) assert.equal(SKIN_LINES[m].ruby.think.some((t) => heard.has(t)), m === mode, `${m} en ${mode}`);
  }
});
