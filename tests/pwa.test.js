import test from 'node:test';
import assert from 'node:assert/strict';
import { listed as filesOf, sealed } from '../tools/version.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { createHash, webcrypto } from 'node:crypto';
import { installStatus } from '../js/app/offline.js';

test('el service worker guarda todos los archivos de la app', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const listed = filesOf(sw);
  for (const f of listed) assert.ok(existsSync(f), `no existe ${f}`);
  for (const dir of ['js', 'css', 'img', 'voice'])
    for (const f of readdirSync(dir, { recursive: true }))
      if (/\.(js|css|webp|svg|m4a|wav)$/.test(f)) assert.ok(listed.includes(`${dir}/${f}`), `falta ${dir}/${f} en sw.js`);
});

test('ningún archivo usa una constante de otro sin importarla', () => {
  const files = readdirSync('js', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(`js/${f}`, 'utf8')]);
  const shared = new Set(files.flatMap(([, code]) => [...code.matchAll(/^export const ([A-Z][A-Z_]+)\b/gm)].map((m) => m[1])));
  for (const [f, code] of files) {
    const bare = code.replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
    const imported = new Set([...bare.matchAll(/^(?:im|ex)port ([^;]*?) from/gm)].flatMap((m) => m[1].match(/\b[A-Z][A-Z_]+\b/g) ?? []));
    for (const name of shared) {
      if (imported.has(name) || new RegExp(`\\b${name}\\s*=[^=]|\\{[^{}=]*\\b${name}\\b[^{}=]*\\}\\s*=[^=]`).test(bare)) continue;
      assert.doesNotMatch(bare, new RegExp(`(?<!\\w|(?<!\\.\\.)\\.)${name}\\b(?!\\s*:)`), `${f} usa ${name}`);
    }
  }
});

test('la versión corresponde al contenido (si falla: npm run sellar)', () => {
  const sw = readFileSync('sw.js', 'utf8');
  assert.ok(sw === sealed(sw), 'corre `npm run sellar`');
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

// El service worker con una red y una caché de mentira. `files`: lo que tiene cada archivo en esta versión.
const sha = (x) => createHash('sha256').update(x).digest('hex').slice(0, 10);
const V1 = { a: 'uno', b: 'dos', c: 'tres' };
function worker({ fail = () => false, files = V1, body = (f) => files[f], version = 'carioca-1', stores = new Map(), full = () => false, active = null }) {
  const on = {}, asked = [], told = [];
  const key = (f) => new URL(f, 'https://juego.cl/').href;
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name);
    return {
      match: async (f) => m.has(key(f)) ? new Response(m.get(key(f))) : undefined, keys: async () => [...m.keys()].map((url) => ({ url })),
      put: async (f, r) => { if (full(f)) throw new Error('QuotaExceededError'); m.set(key(f), await r.text()); },
    };
  };
  const list = Object.entries(files).map(([f, text]) => `'${f}': ['${sha(text)}', ${text.length}]`).join(',');
  const src = readFileSync('sw.js', 'utf8').replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`).replace(/const FILES = \{[\s\S]*?\n\};/, `const FILES = {${list}};`);
  vm.runInNewContext(src, {
    caches: { open, has: async (n) => stores.has(n), delete: async (n) => stores.delete(n), keys: async () => [...stores.keys()] },
    crypto: webcrypto, URL, Uint8Array, AbortController, setTimeout, clearTimeout,
    location: { hostname: 'juego.cl', href: 'https://juego.cl/sw.js', origin: 'https://juego.cl' },
    self: { addEventListener: (t, f) => { on[t] = f; }, registration: { active }, clients: { matchAll: async () => [{ postMessage: (m) => told.push(m.avance) }] } },
    fetch: async (f) => { asked.push(f); if (fail(f)) throw new Error('sin red'); return new Response(body(f)); },
  });
  const run = (type, more) => new Promise((ok, no) => on[type]({ ...more, waitUntil: (p) => p.then(ok, no) }));
  return { stores, asked, told, install: () => run('install'), ask: () => run('message', { data: 'avance' }) };
}

test('una descarga cortada sigue donde iba, y no se da por instalada antes', async () => {
  const cut = worker({ fail: (f) => f === 'b' });
  await assert.rejects(cut.install());
  assert.deepEqual({ ...cut.told.at(-1) }, { done: 7, total: 10, trouble: 'red', update: false });
  const next = worker({ stores: cut.stores });
  await next.install();
  assert.deepEqual(next.asked, ['b']);
  assert.equal(next.told.at(-1).done, 10);
  assert.equal(next.stores.get('carioca-1').size, 3);
});

test('una actualización baja sólo lo que cambió y no toca la versión en uso', async () => {
  const old = worker({});
  await old.install();
  const files = { ...V1, b: 'dos, mejor', d: 'nuevo' };
  const cut = worker({ files, version: 'carioca-2', stores: old.stores, active: {}, fail: (f) => f === 'd' });
  await assert.rejects(cut.install());
  assert.deepEqual(cut.asked.sort(), ['b', 'd']);
  assert.equal(cut.told.at(-1).update, true);
  assert.deepEqual([...old.stores.get('carioca-1').values()].sort(), ['dos', 'tres', 'uno']);
});

test('un archivo que no es de esta versión no se guarda, y se pide de nuevo', async () => {
  const mixed = worker({ body: (f) => (f === 'c' ? 'archivo viejo' : V1[f]) });
  await assert.rejects(mixed.install());
  assert.equal(mixed.stores.get('carioca-1').size, 2);
  const next = worker({ stores: mixed.stores });
  await next.install();
  assert.deepEqual(next.asked, ['c']);
});

test('sin espacio lo dice, y con espacio sigue', async () => {
  const w = worker({ full: (f) => f === 'c' });
  await assert.rejects(w.install());
  assert.equal(w.told.at(-1).trouble, 'espacio');
  await worker({ stores: w.stores }).install();
  assert.equal(w.stores.get('carioca-1').size, 3);
});

test('si a la versión en uso le falta un archivo, se completa sola', async () => {
  const w = worker({});
  await w.install();
  w.stores.get('carioca-1').delete('https://juego.cl/a');
  const awake = worker({ stores: w.stores, active: {} });
  await awake.ask();
  assert.deepEqual(awake.asked, ['a']);
  assert.deepEqual({ ...awake.told.at(-1) }, { done: 10, total: 10, trouble: null, update: false });
});

test('la barra dice la verdad sobre lo que falta para jugar sin conexión', () => {
  const part = (done, total, trouble = null) => ({ done: done * 1e6, total: total * 1e6, trouble });
  const G = part(20, 20), M = part(40, 40);
  assert.equal(installStatus({ game: null, songs: M }), null);
  assert.deepEqual([installStatus({ game: G, songs: M }, false).title, installStatus({ game: G, songs: M }).ready], ['Listo sin conexión', true]);
  const game = installStatus({ game: part(6, 20), songs: part(0, 40) });
  assert.deepEqual([game.percent, game.title, game.note], [10, 'Bajando el juego', 'Puedes jugar mientras tanto']);
  const music = installStatus({ game: G, songs: part(39.99, 40) });
  assert.deepEqual([music.percent, music.title, music.note], [99, 'Bajando la música', 'Ya puedes jugar sin conexión']);
  assert.match(installStatus({ game: G, songs: part(30, 40) }, false).title, /no hay internet/);
  for (const trouble of ['red', 'espacio']) assert.equal(installStatus({ game: part(6, 20, trouble), songs: M }).retry, true);
  assert.match(installStatus({ game: G, songs: part(30, 40, 'espacio') }).title, /espacio/);
});

test('una actualización que no se puede bajar no molesta: lo instalado sigue listo', () => {
  const full = { done: 5e6, total: 5e6, trouble: null }, half = { done: 2e6, total: 5e6, trouble: null };
  assert.equal(installStatus({ game: full, songs: full, update: half }).title, 'Bajando la versión nueva');
  assert.equal(installStatus({ game: full, songs: full, update: half }, false).ready, true);
  assert.equal(installStatus({ game: full, songs: full, update: { ...half, trouble: 'red' } }).ready, true);
});
