// Tessa los sábados: que cada uno sea distinto, que lo que dice sea cierto, que se acuerde bien y que nunca reproche.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/engine/rng.js';
import { FAREWELL, TALKED, WELCOME } from '../js/tessa/friend-lines.js';
import { cleanFriend, farewell, finished, joinFriends, noteFrom, storyOf, talk, tell, welcome } from '../js/tessa/friend.js';
import { NOTES } from '../js/tessa/notes.js';
import { MOODS, POSES, look, LOOKS, pose } from '../js/tessa/poses.js';
import { QUIET, quietLine } from '../js/tessa/quiet.js';
import { SATURDAYS } from '../js/tessa/saturdays.js';
import { existsSync } from 'node:fs';

const SAT = 20643; // un sábado cualquiera, en días corridos
const storyLines = (s) => [s.eve, s.notice, s.arrive, ...s.acts, s.ask.text, ...s.ask.replies.flatMap((r) => [r.back, r.later]), s.tale, s.next, s.bye, s.home];
const texts = [...WELCOME, ...FAREWELL, ...NOTES].flatMap((s) => s.lines).concat(TALKED, SATURDAYS.flatMap(storyLines), Object.values(QUIET).flatMap((x) => x.lines));
const quiet = { day: SAT, hour: 'afternoon', trust: 1, letter: false, dog: true, days: 0, won: null, slump: false, streak: 0, beaten: 0, run: 0, trip: false, seats: 4, place: 4, closed: 0, before: false };
const names = { tu: 'Ana', quien: 'Arthur', n: 'tres', rival: 'Vivian', veces: 'cuatro', dias: '3', faltan: 'tres', ciudad: 'Praga', rondas: 'dos' };
const copy = (x) => JSON.parse(JSON.stringify(x));

test('los textos: ninguno repetido, cortos, con su cara, sin reproches y sin suponer quién juega', () => {
  assert.equal(new Set(texts).size, texts.length);
  for (const t of texts) { assert.ok(t.length <= 104, `${t.length}: ${t}`); assert.ok(!/abandon|olvidaste|extrañ|por qué no|hace \w+ días|cansad[oa]|solit[oa]\b|juntas|las dos\b|amiga|campeona/i.test(t), t); }
  for (const s of [...WELCOME, ...FAREWELL, ...NOTES]) assert.ok(POSES.includes(s.pose), s.id);
});

test('cada sábado está completo, se puede grabar y tiene su ropa y sus caras', () => {
  assert.equal(new Set(SATURDAYS.map((s) => s.id)).size, SATURDAYS.length);
  for (const s of SATURDAYS) {
    assert.ok(LOOKS[s.wear], s.id);
    assert.equal(s.acts.length, 3, s.id); assert.equal(s.ask.replies.length, 3, s.id);
    for (const t of storyLines(s)) assert.ok(t && !/[{}]/.test(t), `${s.id}: ${t}`);
    for (const r of s.ask.replies) { assert.ok(MOODS.includes(r.mood), `${s.id}: ${r.mood}`); assert.ok(existsSync(look(r.mood, s.wear)), look(r.mood, s.wear)); }
    for (const mood of ['hola', 'pulgar', 'despedida', 'aplauso']) assert.ok(existsSync(look(mood, s.wear)));
    assert.ok(s.bye.length <= 72, `la despedida es corta: ${s.bye}`);
    assert.ok(/^Mañana voy a verte/.test(s.eve) && s.eve.length <= 100, s.eve);
  }
});

test('un año de sábados: en orden, sin repetir historia hasta contarlas todas, y cada uno parte acordándose del anterior', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const rng = createRng(seed), order = [];
    let friend = null, answer = null;
    for (let week = 0; week < 52; week++) {
      const f = { ...quiet, day: SAT + week * 7 }, story = storyOf(friend, f.day, f), first = welcome(friend, f, names, f.day * 864e5, rng), last = order.at(-1);
      order.push(story.id);
      if (!last) assert.equal(first.say.text, story.arrive);
      else { const before = SATURDAYS.find((s) => s.id === last); assert.equal(first.say.text, answer ? before.ask.replies.find((r) => r.id === answer).later : before.next); }
      friend = copy(first.friend);
      assert.equal(storyOf(friend, f.day, f).id, story.id, 'la historia no cambia en el día');
      // con cada partida terminada avanza una línea; sin terminar nada, no
      const told = [];
      for (let game = 0; game < 6; game++) { friend = copy(welcome(finished(friend, 1), f, names, 1, rng).friend); told.push(friend.step); }
      assert.equal(friend.step, last ? 5 : 4);
      answer = null;
      if (rng() < .6) {
        const t = talk(friend, f, rng); assert.equal(t.text, story.ask.text);
        answer = t.replies[Math.floor(rng() * 3)].id;
        friend = copy(tell(friend, t.id, answer, f.day, 1));
        const tale = talk(friend, f, rng); assert.equal(tale.text, story.tale);
        friend = copy(tale.friend);
        assert.ok(TALKED.includes(talk(friend, f, rng).text));
      }
    }
    order.forEach((id, i) => assert.ok(!order.slice(Math.max(0, i - SATURDAYS.length + 1), i).includes(id), `${id} en la semana ${i + 1}`));
  }
});

test('sin el perro todavía, su sábado espera; y abrir muchas veces el mismo día siempre tiene algo cierto que decir, o calla', () => {
  let friend = null;
  for (let week = 0; week < 3; week++) { const f = { ...quiet, dog: false, day: SAT + week * 7 }; assert.notEqual(storyOf(friend, f.day, f).id, 'perro'); friend = welcome(friend, f, names, 1).friend; }
  assert.equal(storyOf(friend, SAT + 21, { dog: true }).id, 'perro');
  const said = [], rng = createRng(5);
  friend = null;
  for (let i = 0; i < 30; i++) { const out = welcome(friend, { ...quiet, hour: 'morning' }, { ...names, tu: null }, 1, rng); friend = copy(out.friend); if (out.say.text) said.push(out.say.text); assert.ok(!/[{}]|undefined|null/.test(out.say.text)); }
  said.forEach((t, i) => assert.ok(!said.slice(Math.max(0, i - 10), i).includes(t), t));
});

test('al terminar habla de lo que pasó', () => {
  const end = (f) => new Set(Array.from({ length: 40 }, (_, i) => farewell(null, { ...quiet, ...f }, names, createRng(i)).say.text));
  const of = (id) => FAREWELL.find((s) => s.id === id).lines.map((t) => t.replace(/\{(\w+)\}/g, (_, k) => names[k])).map((t) => t.replace(/^([¡¿]*)(.)/, (_, a, b) => a + b.toUpperCase()));
  assert.ok([...end({ won: true, before: true })].every((t) => of('revancha').includes(t)));
  assert.ok([...end({ won: false, slump: true })].every((t) => of('dificil').includes(t)));
  assert.ok([...end({ won: false })].every((t) => of('pierde').includes(t)));
  assert.ok([...end({ won: false, place: 2, seats: 2 })].every((t) => of('pierde').includes(t)), 'de a dos, ser segundo no es salir cerca');
});

test('entre semana llega a lo más un mensaje al día, no todos los días, y cuenta bien lo que falta', () => {
  let friend = null, days = 0;
  const rng = createRng(8);
  for (let day = 0; day < 200; day++) {
    let got = 0;
    for (let game = 0; game < 4; game++) {
      const left = day % 5 + 1, out = noteFrom(friend, { ...quiet, day: SAT + day, days: left, won: rng() < .5 }, { ...names, faltan: `<${left}>` }, rng);
      friend = copy(out.friend);
      if (out.say) { got++; assert.ok(out.say.away); if (/ días /.test(out.say.text)) assert.ok(left > 1 && out.say.text.includes(`<${left}>`)); if (/mañana/i.test(out.say.text)) assert.equal(left, 1, out.say.text); }
    }
    assert.ok(got <= 1); days += got;
  }
  assert.ok(days > 90 && days < 175, String(days));
});

test('lo guardado se revisa, y al juntar dos equipos no se pierde lo conversado', () => {
  const empty = { heard: [], seen: {}, told: {}, day: 0, step: 0, due: false, tale: 0, note: 0, at: 0 };
  for (const bad of ['x', null, 5, [], { heard: 3, seen: [], told: 'a', day: -1, step: 'x', due: 1 }]) assert.deepEqual(cleanFriend(bad), empty);
  const a = { heard: ['a'], seen: { maleta: SAT }, told: { maleta: { r: 'bien', d: SAT } }, day: SAT, step: 3, at: 1 }, b = { heard: ['b'], seen: { maleta: SAT - 7, nieve: SAT }, told: { nieve: { r: 'te', d: SAT } }, day: SAT, step: 1, due: true, at: 2 }, both = joinFriends(a, b);
  assert.deepEqual(both, joinFriends(b, a));
  assert.deepEqual([both.step, both.seen, Object.keys(both.told).sort()], [3, { maleta: SAT, nieve: SAT }, ['maleta', 'nieve']]);
});

test('los días sin evento: una línea por semana, que se lee de una vez y no promete ni reprocha', () => {
  for (const [kind, { pose: face, lines }] of Object.entries(QUIET)) {
    assert.ok(existsSync(pose(face)), face);
    for (const t of lines) assert.ok(t.length <= 90 && !/[{}]|ayer|todavía no|hace días/.test(t), t);
    const weeks = lines.map((_, i) => quietLine(kind, SAT + i * 7).text);
    assert.equal(new Set(weeks).size, lines.length, 'no se repite hasta decirlas todas');
    assert.equal(quietLine(kind, SAT + lines.length * 7).text, weeks[0]);
  }
  for (const t of QUIET.carta.lines) assert.match(t, /carta/);
  for (const t of QUIET.tour.lines) assert.match(t, /Soy Tessa.*Tour/i);
});
