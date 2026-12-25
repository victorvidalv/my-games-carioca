import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { THEMES, STYLES } from '../js/audio/songs.js';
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
