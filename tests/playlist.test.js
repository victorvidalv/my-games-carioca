import test from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, STYLES, getTheme } from '../js/audio/songs.js';
import { back, choose, cleanMusic, forward, openMore } from '../js/audio/playlist.js';
import { createRng } from '../js/engine/rng.js';

const ALL = THEMES.map((t) => t.id);
const styleOf = (id) => getTheme(id).style;
const open = (saved, random) => { const s = { music: null, queue: 'todos', ...structuredClone(saved) }; cleanMusic(s, random); return s; };
const go = (s, patch) => { assert.ok(patch); return Object.assign(s, structuredClone(patch)); };
/** Los temas que suenan, contando el actual. */
const listen = (s, count, random) => Array.from({ length: count }, (_, i) => (i ? go(s, forward(s, { random })) : s).music);
const seeds = (fn) => { for (let seed = 1; seed <= 60; seed++) fn(createRng(seed), seed); };

test('suenan los 64 antes de repetir, vuelta tras vuelta, y lo recién oído no abre la siguiente', () => seeds((random) => {
  const heard = listen(open({}, random), 4 * ALL.length, random);
  for (let i = 0; i < heard.length; i += ALL.length) {
    const cycle = heard.slice(i, i + ALL.length);
    if (i) assert.notDeepEqual(cycle, heard.slice(i - ALL.length, i));
    assert.deepEqual(cycle.sort(), [...ALL].sort());
  }
  heard.forEach((id, i) => assert.ok(!heard.slice(Math.max(0, i - 8), i).includes(id), `${id} volvió demasiado pronto`));
}));

test('es al azar: cambian el primer tema y el orden', () => {
  const firsts = new Set(), orders = new Set();
  seeds((random) => { const heard = listen(open({}, random), ALL.length, random); firsts.add(heard[0]); orders.add(heard.join()); });
  assert.ok(firsts.size > 15);
  assert.equal(orders.size, 60);
});

test('cada estilo se escucha entero antes de repetir, incluso el de diez temas', () => seeds((random) => {
  for (const style of Object.keys(STYLES)) {
    const ids = ALL.filter(id => styleOf(id) === style), n = ids.length;
    const s = open({ music: ids[0], queue: 'estilo', round: { left: {}, past: [] } }, random);
    const heard = listen(s, 4 * n, random);
    for (let i = 0; i < heard.length; i += n) assert.deepEqual(heard.slice(i, i + n).sort(), [...ids].sort());
    heard.forEach((id, i) => assert.notEqual(id, heard[i - 1]));
  }
}));

test('oír un estilo un rato no reinicia la vuelta de todos', () => seeds((random) => {
  const s = open({}, random), heard = listen(s, 8, random);
  s.queue = 'estilo';
  const inStyle = listen(s, 3, random).slice(1);
  assert.ok(inStyle.every((id) => styleOf(id) === styleOf(heard[7])));
  s.queue = 'todos';
  const known = new Set([...heard, ...inStyle]);
  const rest = listen(s, 1 + ALL.length - known.size, random).slice(1);
  assert.deepEqual([...known, ...rest].sort(), [...ALL].sort());
}));

test('elegir un tema a mano no hace perder ni repetir los que faltaban', () => seeds((random, seed) => {
  const s = open({}, random), heard = listen(s, 10, random), pending = ALL.filter((id) => !heard.includes(id));
  go(s, choose(s, pending[seed % pending.length], random));
  assert.deepEqual(listen(s, pending.length, random).sort(), pending.sort());
}));

test('atrás vuelve a lo que sonó y adelante retoma la fila; sin nada antes, no hay a dónde ir', () => seeds((random) => {
  const s = open({}, random);
  s.round.past = [];
  assert.equal(back(s, random), null);
  const heard = listen(s, ALL.length - 1, random);
  for (let i = heard.length - 2; i >= heard.length - 9; i--) assert.equal(go(s, back(s, random)).music, heard[i]);
  assert.deepEqual(listen(s, 9, random), heard.slice(-9));
  assert.deepEqual([...heard, go(s, forward(s, { random })).music].sort(), [...ALL].sort());
}));

test('al cerrar y abrir la app la vuelta sigue', () => seeds((random) => {
  let s = open({}, random);
  const heard = [s.music];
  while (heard.length < ALL.length) { s = open(JSON.parse(JSON.stringify(s)), random); heard.push(go(s, forward(s, { random })).music); }
  assert.deepEqual(heard.sort(), [...ALL].sort());
}));

test('sin internet tocan los guardados, y los demás siguen pendientes', () => seeds((random) => {
  const s = open({}, random), saved = ['brisa', 'humo', 'farol', 'semilla'], can = (id) => saved.includes(id), first = s.music;
  for (let i = 0; i < 12; i++) { const before = s.music; go(s, forward(s, { can, random })); assert.ok(can(s.music)); assert.notEqual(s.music, before); }
  const rest = ALL.filter((id) => !saved.includes(id) && id !== first);
  assert.deepEqual(listen(s, rest.length + 1, random).slice(1).sort(), rest.sort());
  assert.equal(forward(s, { can: () => false, random }), null);
}));

test('los ajustes de antes pasan a todos al azar; repetir el tema se respeta', () => seeds((random) => {
  const s = open({ music: 'brisa', queue: 'estilo' }, random);
  assert.equal(s.queue, 'todos');
  assert.notEqual(s.music, 'brisa');
  assert.deepEqual((({ music, queue }) => [music, queue])(open({ music: 'neon', queue: 'tema' }, random)), ['neon', 'tema']);
  for (const music of ['off', 'inexistente', undefined]) assert.ok(getTheme(open({ music }, random).music));
  const odd = open({ music: 'neon', queue: 'x', at: 'y', known: ALL, round: { left: { todos: ['nada', 'luna', 'luna'], otro: ['luna'], jazz: ['luna'], blues: 3 }, past: 'z' } }, random);
  assert.deepEqual(odd, { music: 'neon', queue: 'todos', at: 0, known: ALL, round: { left: { todos: ['luna'] }, past: [] } });
}));

test('los temas nuevos entran a la vuelta que ya iba, sin repetir lo que ya sonó', () => seeds((random, seed) => {
  const added = ['patio', 'velero', 'seda', 'tinta', 'suerte', 'puente', 'trebol', 'girasol', 'guayaba', 'balcon'], old = ALL.filter((id) => !added.includes(id));
  const at = seed % old.length, past = old.slice(0, at), left = old.slice(at + 1);
  if (!left.length) return; // justo al terminar la vuelta se baraja de nuevo
  for (const known of [undefined, old]) {
    const s = open({ music: old[at], known, round: { left: { todos: left }, past } }, random);
    assert.deepEqual(listen(s, 1 + left.length + added.length, random).slice(1).sort(), [...left, ...added].sort());
  }
}));

test('lo que ya sonó no vuelve a la vuelta al reabrir, aunque haya salido del historial', () => seeds((random) => {
  const s = open({ music: 'neon', known: ALL, round: { left: { todos: ['luna', 'cafe'] }, past: [] } }, random);
  assert.deepEqual(s.round.left.todos, ['luna', 'cafe']);
}));

test('cada estilo existe como grupo', () => assert.deepEqual([...new Set(THEMES.map((t) => t.style))], Object.keys(STYLES)));

test('una balada retirada pasa a acústica sin perder la selección por estilo', () => {
  const s = open({ music: 'nieve', at: 80, queue: 'estilo', known: ['nieve', 'cafe'],
    round: { left: { todos: ['cafe'], balada: ['carta'] }, past: ['orilla'] } }, createRng(1));
  assert.equal(s.at, 0);
  assert.equal(styleOf(s.music), 'acustica');
  assert.ok(!s.round.left.todos.includes(s.music));
  assert.equal(styleOf(forward(s).music), 'acustica');
});

test('las dos novedades por estilo se incorporan a las listas en curso de la versión 1.68', () => {
  const groups = Object.keys(STYLES).map(style => ALL.filter(id => styleOf(id) === style));
  const known = groups.flatMap(ids => ids.slice(0, -2));
  assert.equal(known.length, 50);
  for (const ids of groups) {
    const style = styleOf(ids[0]);
    const left = { todos: [ids[1]], [style]: [ids[1]] };
    const s = open({ music: ids[0], known, queue: 'estilo', round: { left, past: [] } }, createRng(17));
    assert.deepEqual(s.round.left[style].sort(), [ids[1], ...ids.slice(-2)].sort());
    assert.deepEqual(s.round.left.todos.sort(), [ids[1], ...groups.flatMap(g => g.slice(-2))].sort());
  }
});

test('con solo parte de la música descargada, se agota cada vuelta sin repetir', () => seeds(random => {
  const saved = ALL.slice(0, 6), can = id => saved.includes(id);
  let s = open({ music: saved[0], known: ALL }, random);
  for (let i = 0; i < 4; i++) {
    const cycle = [s.music];
    for (let k = 1; k < saved.length; k++) {
      go(s, forward(s, { can, random }));
      cycle.push(s.music);
      s = open(s, random);
    }
    assert.deepEqual(cycle.sort(), [...saved].sort());
    go(s, forward(s, { can, random }));
  }
  assert.ok(!can(forward(s, { random }).music));
}));

test('suenan sólo las canciones abiertas, y una recién abierta entra en la vuelta que va', () => seeds((random) => {
  const five = ALL.slice(0, 5), s = open({ open: five }, random), first = listen(s, 3, random);
  assert.ok(first.every((id) => five.includes(id)));
  go(s, openMore(s, [...five, ALL[20]], random));
  const rest = listen(s, 4, random).slice(1); // faltaban dos de las cinco, y la nueva
  assert.deepEqual(rest.sort(), [...five.filter((id) => !first.includes(id)), ALL[20]].sort());
}));

test('con los ajustes de cuando estaban todas, la que sonaba cede a una de las abiertas y la vuelta no se traba', () => seeds((random) => {
  const five = ALL.slice(0, 5), old = open({}, random);
  listen(old, 9, random);
  const s = open({ ...old, open: five }, random);
  assert.ok(five.includes(s.music));
  const heard = listen(s, 20, random);
  assert.ok(heard.every((id, i) => five.includes(id) && id !== heard[i - 1]));
}));
