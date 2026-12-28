// Tessa como compañía: que lo que dice sea cierto, que no se repita, que se acuerde bien y que nunca reproche.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/engine/rng.js';
import { FAREWELL, TALKED, TALKS, WELCOME } from '../js/tessa/friend-lines.js';
import { cleanFriend, farewell, joinFriends, talkFor, tell, trustOf, welcome } from '../js/tessa/friend.js';
import { POSES } from '../js/tessa/poses.js';

const texts = [...WELCOME, ...FAREWELL].flatMap((s) => s.lines).concat(TALKED, TALKS.flatMap((t) => [t.text, ...t.replies.flatMap((r) => [r.back, r.later])]));
const quiet = { day: 100, hour: 'afternoon', away: 'near', trust: 1, letter: false, dog: false, days: 3, won: null, slump: false, streak: 0, beaten: 0, run: 0, trip: false };
const names = { tu: 'Ana', quien: 'Arthur', n: 'tres', rival: 'Vivian', veces: 'cuatro', dias: '3', ciudad: 'Praga', rondas: 'dos' };

test('los textos: ninguno repetido, cortos, con pose, y sin reproches', () => {
  assert.equal(new Set(texts).size, texts.length);
  for (const t of texts) { assert.ok(t.length <= 88, `${t.length}: ${t}`); assert.ok(!/abandon|olvidaste|extrañ|por qué no|hace \w+ días|cansad[oa]|solit[oa]\b/i.test(t), t); }
  for (const s of [...WELCOME, ...FAREWELL]) assert.ok(POSES.includes(s.pose), s.id);
  assert.equal(new Set(TALKS.map((t) => t.id)).size, TALKS.length);
});

test('sesenta días: siempre hay algo que decir, sin huecos por llenar y sin repetirse en dos semanas', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const rng = createRng(seed), said = [];
    let friend = null;
    for (let day = 100; day < 160; day++) {
      const f = { ...quiet, day, hour: ['morning', 'afternoon', 'night'][day % 3], days: day % 7, won: [true, false, null][Math.floor(rng() * 3)], slump: rng() < .15, streak: Math.floor(rng() * 5), beaten: day - 100, dog: day > 106, letter: day % 3 === 0, run: day % 5, trip: day % 2 === 0, trust: trustOf((day - 100) * 3) };
      const out = welcome(friend, f, seed % 2 ? names : { ...names, tu: null }, day * 864e5, rng);
      assert.ok(out.say.text && !/[{}]|undefined|null/.test(out.say.text), out.say.text);
      said.push(out.say.text);
      friend = JSON.parse(JSON.stringify(out.friend));
      const t = talkFor(friend, f);
      if (t && rng() < .5) { friend = tell(friend, t.id, t.replies[Math.floor(rng() * 3)].id, day); assert.equal(talkFor(friend, f), null, 'una por día'); }
    }
    said.forEach((t, i) => assert.ok(!said.slice(Math.max(0, i - 14), i).includes(t), `${seed}: «${t}»`));
    assert.ok(new Set(said).size >= 28, String(new Set(said).size));
  }
});

test('se acuerda de lo que se le contó, otro día y una sola vez', () => {
  const later = TALKS[0].replies[2].later, friend = tell({ heard: ['x'] }, 'dia', 'sueno', 100), rng = createRng(3);
  assert.notEqual(welcome(friend, quiet, names, 1, rng).say.text, later, 'no el mismo día');
  const next = welcome(friend, { ...quiet, day: 101 }, names, 1, rng);
  assert.equal(next.say.text, later);
  assert.notEqual(welcome(next.friend, { ...quiet, day: 102 }, names, 1, rng).say.text, later);
});

test('al terminar habla de lo que pasó', () => {
  const end = (f) => new Set(Array.from({ length: 40 }, (_, i) => farewell(null, { ...quiet, before: false, closed: 0, place: 4, ...f }, names, createRng(i)).say.text));
  const of = (id) => FAREWELL.find((s) => s.id === id).lines.map((t) => t.replace(/\{(\w+)\}/g, (_, k) => names[k])).map((t) => t.replace(/^([¡¿]*)(.)/, (_, a, b) => a + b.toUpperCase()));
  assert.ok([...end({ won: true, before: true })].every((t) => of('revancha').includes(t)));
  assert.ok([...end({ won: false, slump: true })].every((t) => of('dificil').includes(t)));
  assert.ok([...end({ won: false })].every((t) => of('pierde').includes(t)));
});

test('lo guardado se revisa, y al juntar dos equipos no se pierde lo conversado', () => {
  assert.deepEqual(cleanFriend('x'), { heard: [], told: {}, back: [], at: 0 });
  assert.deepEqual(cleanFriend({ heard: [1, 'a'], told: { dia: 3, tomar: { r: 'te', d: 5 } }, at: 'x' }), { heard: ['a'], told: { tomar: { r: 'te', d: 5 } }, back: [], at: 0 });
  const a = { heard: ['a'], told: { dia: { r: 'bien', d: 3 } }, back: ['dia'], at: 1 }, b = { heard: ['b'], told: { dia: { r: 'sueno', d: 5 }, tomar: { r: 'te', d: 2 } }, at: 2 }, both = joinFriends(a, b);
  assert.deepEqual(both, joinFriends(b, a));
  assert.deepEqual(both.told, { dia: { r: 'sueno', d: 5 }, tomar: { r: 'te', d: 2 } });
});
