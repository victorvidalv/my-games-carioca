import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

test('el service worker guarda todos los archivos de la app', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const listed = [...sw.matchAll(/'([\w./-]+\.\w+)'/g)].map((m) => m[1]);
  for (const f of listed) assert.ok(existsSync(f), `no existe ${f}`);
  for (const dir of ['js', 'css', 'img'])
    for (const f of readdirSync(dir, { recursive: true }))
      if (/\.(js|css|webp|svg)$/.test(f)) assert.ok(listed.includes(`${dir}/${f}`), `falta ${dir}/${f} en sw.js`);
});
