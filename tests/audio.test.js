import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { THEMES, STYLES } from '../js/audio/songs.js';
import { songInfo } from '../tools/version.js';

test('cincuenta temas en siete estilos, cada uno con su grabación al día (si falla: npm run sellar)', () => {
  for (const key of ['id', 'name', 'v']) assert.equal(new Set(THEMES.map((t) => t[key])).size, 50);
  assert.deepEqual(THEMES.map((t) => t.style), Object.keys(STYLES).flatMap((s) => Array(s === 'electro' ? 8 : 7).fill(s)));
  assert.deepEqual(readdirSync('music').sort(), THEMES.map((t) => `${t.id}.m4a`).sort());
  for (const { id, seconds, bytes, v } of THEMES) {
    assert.deepEqual({ seconds, bytes, v }, songInfo(id), id);
    assert.ok(seconds > (id === 'semilla' ? 80 : 90), id); // a Semilla se le quitó un silencio de 14 s a la mitad
  }
});
