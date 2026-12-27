// Ningún archivo del juego queda con restos de una unión a medias ni con una regla de estilo sin cerrar: el navegador se los salta sin avisar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

test('los archivos del juego están enteros', () => {
  const files = ['index.html', 'sw.js', 'README.md', ...['css', 'js'].flatMap((d) => readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`))].filter((f) => /\.(html|js|css|md)$/.test(f));
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    assert.doesNotMatch(text, /^(<{7} |={7}$|>{7} )/m, `${f} quedó con restos de una unión`);
    if (f.endsWith('.css')) assert.equal(text.split('{').length, text.split('}').length, `${f} tiene una llave de más o de menos`);
  }
});
