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

test('el nombre de una ventana no lo usa otro elemento: su estilo le caería encima', () => {
  // Así quedó tapado «Volver» en la clasificación del Tour y en el cuadro del Torneo: se llamaban igual que el botón para mirar las cartas de la pareja.
  // Una pantalla (section) sí puede compartirlo a propósito, como la clasificación.
  const uses = readdirSync('js', { recursive: true }).filter((f) => f.endsWith('.js')).flatMap((f) => [...readFileSync(`js/${f}`, 'utf8').matchAll(/\bh\(\s*[`'"]([a-z]\w*)((?:\.[a-z][\w-]*)+)/g)]
    .flatMap(([, tag, names]) => names.slice(1).split('.').map((name) => ({ f, tag, name }))));
  const windows = new Set(uses.filter((x) => x.tag === 'dialog').map((x) => x.name));
  assert.ok(windows.size > 10);
  assert.deepEqual(uses.filter((x) => windows.has(x.name) && !['dialog', 'section'].includes(x.tag)).map((x) => `${x.f}: ${x.tag}.${x.name}`), []);
});
