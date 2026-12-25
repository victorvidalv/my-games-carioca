import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { CHARACTERS, getCharacter, headshot, nameRivals, portrait, showMode } from '../js/app/characters.js';
import { SKINS } from '../js/app/skins.js';
import { SCORING } from '../js/engine/scoring.js';
import { addGame, cleanHistory } from '../js/app/history.js';
import { Chatter } from '../js/app/chatter.js';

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

test('los rivales recuerdan partidas de su modo, y de los otros sólo se enteran', () => {
  const past = addGame([], { rounds: Array(8), scoring: 'clasica', players: [{}, { character: 'ruby' }] }, [{ player: 0, total: 50, cup: null }, { player: 1, total: 90, cup: null }]);
  assert.equal(past[0].scoring, 'clasica');
  assert.equal(cleanHistory([{ you: 1, rivals: [{ id: 'ruby', total: 2 }] }])[0].scoring, 'clasica');
  let k = 5; const rng = () => ((k = (k * 48271) % 2147483647) / 2147483647);
  const said = (scoring) => {
    const s = { players: [{ name: 'Ana' }, { name: getCharacter('ruby', scoring).name, character: 'ruby' }], rounds: Array(8).fill('2t'), scoring, roundIndex: 0, scores: [], downTurn: [null, null], hands: [[], []], rules: {} };
    return Array.from({ length: 1500 }, () => new Chatter({ rng, past }).react(s, { type: 'start' })).filter(Boolean);
  };
  const same = new Set(said('clasica').map((x) => x.id)), other = said('torneo');
  assert.ok(same.has('pastBeatMe') && !same.has('heardWin'));
  assert.ok(!other.some((x) => /^past/.test(x.id)));
  assert.ok(other.some((x) => x.id === 'heardWin' && x.text.includes('Ruby')));
});
