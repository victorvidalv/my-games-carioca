import test from 'node:test';
import assert from 'node:assert/strict';
import { listed as filesOf, versionOf } from '../tools/version.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

test('el service worker guarda todos los archivos de la app', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const listed = filesOf(sw);
  for (const f of listed) assert.ok(existsSync(f), `no existe ${f}`);
  for (const dir of ['js', 'css', 'img', 'voice'])
    for (const f of readdirSync(dir, { recursive: true }))
      if (/\.(js|css|webp|svg|m4a)$/.test(f)) assert.ok(listed.includes(`${dir}/${f}`), `falta ${dir}/${f} en sw.js`);
});

test('la versión corresponde al contenido (si falla: npm run sellar)', () => {
  const sw = readFileSync('sw.js', 'utf8');
  assert.ok(sw.includes(`const VERSION = '${versionOf(sw)}'`), 'corre `npm run sellar`');
});

test('nada se pide a otros servidores', () => {
  const sw = readFileSync('sw.js', 'utf8');
  for (const f of filesOf(sw).filter((x) => /\.(js|css|html|webmanifest)$/.test(x)))
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(f, 'utf8')), f);
});

test('todos los archivos de la app se pueden leer como JavaScript válido', async () => {
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const files = [...filesOf(readFileSync('sw.js', 'utf8')).filter((f) => f.endsWith('.js')), 'sw.js'];
  const run = promisify(execFile);
  const bad = (await Promise.all(files.map((f) => run(process.execPath, ['--check', f]).then(() => null, (e) => `${f}: ${e.stderr.split('\n').find((l) => /Error/.test(l))}`)))).filter(Boolean);
  assert.deepEqual(bad, []);
});

test('cada as, figura y joker tiene su dibujo, y los cuatro jokers son distintos', async () => {
  const { cardImage } = await import('../js/ui/deck.js');
  const { createDeck } = await import('../js/engine/cards.js');
  const drawn = createDeck().filter((c) => c.joker || c.rank > 10 || c.rank === 1).map(cardImage);
  assert.equal(new Set(drawn).size, 20);
  for (const f of drawn) assert.ok(existsSync(f), f);
});
