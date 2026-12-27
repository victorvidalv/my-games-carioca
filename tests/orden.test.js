// El orden del código: lo que nadie nota al jugar y se paga después, cuando se agrega algo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { PARTS } from '../js/save/parts.js';

const all = (dir, end) => readdirSync(dir, { recursive: true }).map((f) => `${dir}/${f}`).filter((f) => f.endsWith(end) && !f.includes('node_modules'));
const code = Object.fromEntries(['js', 'server', 'tools', 'tests'].flatMap((dir) => all(dir, '.js')).map((f) => [f, readFileSync(f, 'utf8')]));
const inGame = Object.keys(code).filter((f) => f.startsWith('js/'));

test('dos animaciones no se llaman igual: la última le ganaría a la otra, aunque estén en archivos distintos', () => {
  const css = all('css', '.css').map((f) => [f, readFileSync(f, 'utf8')]), where = {};
  for (const [f, text] of css) for (const [, name] of text.matchAll(/@keyframes ([\w-]+)/g)) (where[name] ??= []).push(f);
  assert.ok(Object.keys(where).length > 40);
  assert.deepEqual(Object.entries(where).filter(([, files]) => files.length > 1), []);
  const used = [...css.map(([, text]) => text.replace(/@keyframes [\w-]+/g, '')), ...inGame.map((f) => code[f])].join('\n');
  assert.deepEqual(Object.keys(where).filter((name) => !new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(used)), [], 'y ninguna sobra');
});

test('nada se ofrece a otros archivos si ninguno lo usa', () => {
  const words = Object.fromEntries(Object.entries(code).map(([f, text]) => [f, new Set(text.match(/[\w$]+/g))])), spare = [];
  for (const f of inGame) {
    const names = [...code[f].matchAll(/^export (?:async )?(?:const|let|function\*?|class) (\w+)/gm)].map((m) => m[1]);
    for (const name of names) if (!Object.keys(code).some((other) => other !== f && words[other].has(name))) spare.push(`${f}: ${name}`);
  }
  assert.deepEqual(spare, []);
});

test('cada cosa que viaja con la persona dice cómo se revisa y cómo se junta: sin eso, al unir dos equipos uno perdería lo suyo sin aviso', () => {
  for (const [key, part] of Object.entries(PARTS)) {
    assert.equal(typeof part.clean, 'function', `${key}: falta clean`);
    assert.deepEqual([typeof part.join, typeof part.pick].sort(), ['function', 'undefined'], `${key}: lleva join o pick, una de las dos`);
    assert.deepEqual(Object.keys(part).filter((k) => !['clean', 'join', 'pick', 'alone', 'played'].includes(k)), [], key);
  }
});

test('los modos y los formatos se nombran con las constantes de engine/names.js: sus claves dicen lo que fueron, no lo que son', () => {
  // Lo que se llama igual y es otra cosa: el mazo Clásico, lo que cuentan los logros de Online y la palabra «torneo» en un texto.
  const OTHER = { 'js/ui/deck.js': ['clasico'], 'js/app/app.js': ['clasico'], 'js/rewards/decks.js': ['clasico'], 'js/rewards/claims.js': ['clasico'], 'js/rewards/feats.js': ['clasico', 'copa'], 'js/rewards/guests.js': ['torneo'] };
  const loose = Object.entries(code).filter(([f]) => /^(js|server)\//.test(f) && f !== 'js/engine/names.js').flatMap(([f, text]) => text.split('\n').flatMap((line, i) =>
    [...line.replace(/(^|\s)(\/\/|\/?\*).*$/, '').matchAll(/'(clasica|torneo|eliminatoria|invertido|calle|clasico|copa)'/g)].filter((m) => !OTHER[f]?.includes(m[1])).map((m) => `${f}:${i + 1} ${m[1]}`)));
  assert.deepEqual(loose, []);
});

test('los archivos que nombran las guías existen', () => {
  const lost = ['README.md', 'AGREGAR.md', 'server/README.md'].flatMap((guide) => [...readFileSync(guide, 'utf8').matchAll(/`((?:js|css|img|voice|music|server|tests|tools)\/[\w./-]*)`/g)].map((m) => m[1]).filter((path) => !existsSync(path)).map((path) => `${guide}: ${path}`));
  assert.deepEqual(lost, []);
});
