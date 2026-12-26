import test from 'node:test';
import assert from 'node:assert/strict';
import { listed as filesOf, versionOf } from '../tools/version.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
import { offlineText } from '../js/app/offline.js';

test('el service worker guarda todos los archivos de la app', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const listed = filesOf(sw);
  for (const f of listed) assert.ok(existsSync(f), `no existe ${f}`);
  for (const dir of ['js', 'css', 'img', 'voice'])
    for (const f of readdirSync(dir, { recursive: true }))
      if (/\.(js|css|webp|svg|m4a|wav)$/.test(f)) assert.ok(listed.includes(`${dir}/${f}`), `falta ${dir}/${f} en sw.js`);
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

// El service worker con una red y una caché de mentira.
function worker({ fail = () => false, body = (f) => `contenido de ${f}`, version, stores = new Map() }) {
  const on = {}, asked = [];
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return { match: async (f) => m.has(f) ? new Response(m.get(f)) : undefined, put: async (f, r) => { m.set(f, await r.text()); } };
  };
  const src = readFileSync('sw.js', 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`).replace(/const FILES = \[[\s\S]*?\n\];/, "const FILES = ['a', 'b', 'c'];");
  vm.runInNewContext(src, {
    caches: { open, delete: async (n) => stores.delete(n), keys: async () => [...stores.keys()] }, crypto: webcrypto, Blob, URL, Uint8Array,
    location: { hostname: 'juego.cl', href: 'https://juego.cl/sw.js', origin: 'https://juego.cl' }, self: { addEventListener: (t, f) => { on[t] = f; } },
    fetch: async (f) => { asked.push(f); if (fail(f)) throw new Error('sin red'); return new Response(body(f)); },
  });
  return { stores, asked, install: () => new Promise((ok, no) => on.install({ waitUntil: (p) => p.then(ok, no) })) };
}
const sha = (x) => createHash('sha256').update(x).digest();
const GOOD = `carioca-${sha(Buffer.concat(['a', 'b', 'c'].map((f) => sha(`contenido de ${f}`)))).toString('hex').slice(0, 12)}`;

test('una descarga cortada sigue donde iba, y no se da por instalada antes', async () => {
  const cut = worker({ version: GOOD, fail: (f) => f === 'b' });
  await assert.rejects(cut.install());
  const next = worker({ version: GOOD, stores: cut.stores });
  await next.install();
  assert.deepEqual(next.asked, ['b']);
  assert.equal(next.stores.get(GOOD).size, 3);
});

test('si el servidor mezcla versiones se bota lo descargado, para empezar limpio', async () => {
  const old = worker({ version: GOOD, body: (f) => (f === 'c' ? 'archivo viejo' : `contenido de ${f}`) });
  await assert.rejects(old.install(), /incompleta/);
  assert.equal(old.stores.has(GOOD), false);
});

test('el inicio dice la verdad sobre lo que falta para jugar sin conexión', () => {
  assert.equal(offlineText({ game: true, songs: 25, total: 25 }, false), 'Listo sin conexión');
  assert.ok(!/Listo/.test(offlineText({ game: false, songs: 25, total: 25 })) && !/Listo/.test(offlineText({ game: true, songs: 24, total: 25 })));
  assert.equal(offlineText({ game: true, songs: 24, total: 25 }, false), 'Falta 1 canción por guardar');
});
