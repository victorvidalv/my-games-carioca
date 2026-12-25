import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { THEMES, STYLES, neighbour } from '../js/audio/songs.js';
import { songInfo } from '../tools/version.js';

test('veinticinco temas, cinco por estilo, cada uno con su grabación al día (si falla: npm run sellar)', () => {
  for (const key of ['id', 'name', 'v']) assert.equal(new Set(THEMES.map((t) => t[key])).size, 25);
  assert.deepEqual(THEMES.map((t) => t.style), Object.keys(STYLES).flatMap((s) => Array(5).fill(s)));
  assert.deepEqual(readdirSync('music').sort(), THEMES.map((t) => `${t.id}.m4a`).sort());
  for (const { id, seconds, v } of THEMES) {
    assert.deepEqual({ seconds, v }, songInfo(id), id);
    assert.ok(seconds > 90, id);
  }
});

test('al avanzar se da la vuelta: dentro del estilo, o por los veinticinco', () => {
  for (const [queue, count] of [['estilo', 5], ['tema', 5], ['todos', 25]]) for (const { id, style } of THEMES) {
    const seen = new Set();
    let at = id;
    for (let i = 0; i < count; i++) { seen.add(at); assert.equal(neighbour(neighbour(at, queue, 1), queue, -1), at); at = neighbour(at, queue, 1); }
    assert.equal(at, id);
    assert.equal(seen.size, count);
    if (count === 5) assert.ok([...seen].every((x) => THEMES.find((t) => t.id === x).style === style));
  }
});
