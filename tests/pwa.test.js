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

test('nada se pide a otros servidores, salvo al servicio del juego, y su dirección está en un solo archivo', () => {
  const sw = readFileSync('sw.js', 'utf8'), HOUSE = 'js/save/server.js', urls = (f) => readFileSync(f, 'utf8').match(/https?:\/\/(?!www\.w3\.org)[^'"`\s)]+/g) ?? [];
  for (const f of filesOf(sw).filter((x) => /\.(js|css|html|webmanifest)$/.test(x) && x !== HOUSE)) assert.deepEqual(urls(f), [], f);
  assert.deepEqual(urls(HOUSE).filter((x) => x !== 'http://localhost:8080').map((x) => new URL(x).protocol), ['https:']);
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
function worker({ fail = () => false, files = V1, body = (f) => files[f], version = 'carioca-1', stores = new Map(), full = () => false, active = null, published = '' }) {
  const on = {}, asked = [], told = [], said = [];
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
    crypto: webcrypto, Response, URL, Uint8Array, AbortController, setTimeout, clearTimeout,
    location: { hostname: 'juego.cl', href: 'https://juego.cl/sw.js', origin: 'https://juego.cl' },
    self: { addEventListener: (t, f) => { on[t] = f; }, registration: { active }, clients: { matchAll: async () => [{ postMessage: (m) => (m.avance ? told : said).push(m.avance ?? m.busca) }] } },
    fetch: async (f) => { if (f === 'sw.js') return new Response(published); asked.push(f); if (fail(f)) throw new Error('sin red'); return new Response(body(f)); },
  });
  const run = async (type, more) => { let wait; on[type]({ ...more, waitUntil: (p) => { wait = p; } }); await wait; };
  const say = (data) => run('message', { data });
  return { stores, asked, told, said, install: () => run('install'), ask: () => say('avance'), look: () => say('buscar') };
}

const names = (store) => [...store.keys()].filter((k) => !k.endsWith('/completa')).map((k) => k.split('/').pop()).sort().join('');

test('la primera vez se instala de inmediato, y lo que se corta sigue donde iba', async () => {
  const cut = worker({ fail: (f) => f === 'b' });
  await cut.install();
  assert.deepEqual(cut.asked, []);
  await cut.ask();
  assert.deepEqual({ ...cut.told.at(-1) }, { done: 7, total: 10, trouble: 'red', update: false });
  const next = worker({ stores: cut.stores, active: {} });
  await next.ask();
  assert.deepEqual(next.asked, ['b']);
  assert.deepEqual({ ...next.told.at(-1) }, { done: 10, total: 10, trouble: null, update: false });
  assert.equal(names(next.stores.get('carioca-1')), 'abc');
});

test('una versión nueva la baja la que está en uso, sólo lo que cambió, y después se instala sin bajar nada', async () => {
  const old = worker({});
  await old.ask();
  const files = { ...V1, b: 'dos, mejor', 'index.html': 'nuevo' }, mark = (f) => `  '${f}': ['${sha(files[f])}', ${files[f].length}],`;
  const published = `const VERSION = 'carioca-2';\nconst FILES = {\n${Object.keys(files).map(mark).join('\n')}\n};`;
  const cut = worker({ stores: old.stores, active: {}, published, body: (f) => files[f], fail: (f) => f === 'b' });
  await cut.look();
  assert.deepEqual([cut.asked.sort(), cut.said], [['b', 'index.html'], ['falla']]);
  assert.deepEqual([cut.told.at(-1).update, cut.told.at(-1).trouble], [true, 'red']);
  const early = worker({ files, version: 'carioca-2', stores: old.stores, active: {} }); // Safari la instala por su cuenta, antes de tiempo
  await assert.rejects(early.install(), /no está bajada/);
  assert.deepEqual(early.asked, []);
  const again = worker({ stores: old.stores, active: {}, published, body: (f) => files[f] });
  await again.look();
  assert.deepEqual([again.asked, again.said], [['b'], ['lista']]);
  assert.deepEqual([...old.stores.get('carioca-1').values()].sort(), ['', 'dos', 'tres', 'uno']);
  const next = worker({ files, version: 'carioca-2', stores: old.stores, active: {} });
  await next.install();
  assert.deepEqual(next.asked, []);
});

test('la lista que lee la versión en uso es la que escribe npm run sellar', async () => {
  const w = worker({ active: {}, published: readFileSync('sw.js', 'utf8'), body: () => 'otra cosa' });
  await w.look();
  assert.equal(w.asked.length, filesOf(readFileSync('sw.js', 'utf8')).length);
});

test('una versión nueva que llega sin preparar no se instala incompleta', async () => {
  const w = worker({ active: {}, fail: (f) => f === 'c' });
  await assert.rejects(w.install());
});

test('un archivo que no es de esta versión no se guarda, y se pide de nuevo', async () => {
  const mixed = worker({ body: (f) => (f === 'c' ? 'archivo viejo' : V1[f]) });
  await mixed.ask();
  assert.equal(names(mixed.stores.get('carioca-1')), 'ab');
  const next = worker({ stores: mixed.stores });
  await next.ask();
  assert.deepEqual(next.asked, ['c']);
});

test('sin espacio lo dice, y con espacio sigue', async () => {
  const w = worker({ full: (f) => f === 'c' });
  await w.ask();
  assert.equal(w.told.at(-1).trouble, 'espacio');
  await worker({ stores: w.stores }).ask();
  assert.equal(names(w.stores.get('carioca-1')), 'abc');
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
