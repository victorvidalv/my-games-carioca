// El viaje del tour: el sonido de cada nave y la ruta completa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CITIES } from '../js/tessa/cities.js';

test('cada nave tiene su sonido, y pesan poco', () => {
  const run = readFileSync('js/modes/tour/run.js', 'utf8');
  assert.match(run, /playScene\(`js\/audio\/viaje-/);
  assert.ok(CITIES.every((c) => c.country));
  for (const by of new Set(CITIES.map((c) => c.by).filter(Boolean))) {
    const file = `js/audio/viaje-${by.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}.m4a`;
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size < 40_000, file);
  }
});
