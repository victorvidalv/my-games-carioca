// Las cartas de Tessa: cuándo llega cada una, qué recuerda, qué contesta y que nada se pierda al juntar dos equipos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { answer, cleanLetters, joinLetters, mailbox, mend, openNext, recallOf } from '../js/letters/engine.js';
import { compose, named } from '../js/letters/compose.js';
import { Letters } from '../js/letters/index.js';
import { LETTERS, RECALL } from '../js/letters/story.js';
import { CITIES } from '../js/tessa/cities.js';
import { openSave } from '../js/save/saves.js';
import { GAME_KEYS } from '../js/save/parts.js';
import { MODE as LEAGUE, tripOf } from '../js/modes/tour/save.js';
import { MAIL, POST } from '../js/week/calendar.js';

// Enero de 2027, con la hora de Chile: el 1 es viernes, el 5 martes, el 8 viernes. DAYS: los días de correo que siguen.
const DAYS = Array.from({ length: 200 }, (_, i) => i + 1).filter((d) => MAIL.includes((d + 4) % 7));
const at = (day, hour = 12) => Date.UTC(2027, 0, day, hour + 3), total = LETTERS.length, cityOf = (id) => CITIES.find((c) => c.id === id)?.name ?? '';
const none = { read: [] }, mail = (letters, day, hour, started = true) => mailbox(letters, { started, total, now: at(day, hour), came: POST.came });
const cities = CITIES.map((c) => c.id), trip = (...form) => ({ id: 'a', form, cities, place: null });

test('la primera llega al terminar la primera ciudad, y cada una de las otras, el martes o el viernes después de abrir la anterior', () => {
  assert.deepEqual([MAIL, DAYS.slice(0, 4)], [[2, 5], [1, 5, 8, 12]]);
  assert.deepEqual(mail(none, 1, 12, false), { read: 0, waiting: 0 });
  assert.deepEqual(mail(none, 1), { read: 0, waiting: 1 });
  const one = openNext(none, null, at(1, 23));
  assert.deepEqual([1, 2, 3, 4, 5].map((d) => mail(one, d, d < 5 ? 23 : 0).waiting), [0, 0, 0, 0, 1], 'temprano el martes, aunque la otra se abriera el viernes de noche');
  // El día en que se abrió una y el día en que llega la otra: nunca el mismo, y siempre un martes o un viernes.
  for (const [opened, next] of [[2, 5], [4, 5], [5, 8], [6, 8], [7, 8], [8, 12]]) {
    const box = openNext(none, null, at(opened, 23));
    assert.deepEqual([mail(box, next - 1, 23).waiting, mail(box, next, 0).waiting], [0, 1], `la del ${opened}`);
  }
  assert.equal(mail(one, 5, 12, false).waiting, 1, 'empezar un tour nuevo no corta la correspondencia');
});

test('si no se abre, no llega otra: un mes sin jugar no junta varias ni pierde ninguna', () => {
  assert.equal(mail(none, 40).waiting, 1);
  const one = openNext(none, null, at(1));
  assert.equal(mail(one, 40).waiting, 1);
  assert.deepEqual(mail(openNext(one, null, at(40)), 42), { read: 2, waiting: 0 });
});

test('leídas todas el buzón queda en cero; si después se escriben más, llegan', () => {
  let all = none;
  for (let i = 0; i < total; i++) { assert.deepEqual(mail(all, DAYS[i]), { read: i, waiting: 1 }); all = openNext(all, null, at(DAYS[i])); }
  assert.deepEqual(mail(all, 200), { read: total, waiting: 0 });
  assert.equal(mailbox(all, { started: true, total: total + 1, now: at(200), came: POST.came }).waiting, 1);
});

test('quien ya había leído las primeras quince recibe la dieciséis, y Tessa reacciona a lo que le contestó', () => {
  let box = { read: Array.from({ length: 15 }, (_, i) => ({ at: at(1 + i * 3), reply: LETTERS[i].replies[2].id })) }, now = at(43); // leídas cada tres días, como llegaban antes
  const before = JSON.stringify(box), letters = new Letters({ load: () => box, save: (x) => { box = JSON.parse(JSON.stringify(x)); }, name: () => 'Ana', started: () => true, trip: () => null, cityOf, post: POST, now: () => now });
  assert.equal(letters.open(), null, 'la última se abrió el 43, un viernes');
  now = at(46); assert.equal(letters.open(), null, 'al tercer día ya no: es lunes');
  now = at(47);
  assert.equal(letters.open(), 15);
  assert.equal(JSON.stringify({ read: box.read.slice(0, 15) }), before, 'lo contestado queda igual');
  assert.equal(letters.read(15).back, named(LETTERS[14].replies[2].back, 'Ana'));
});

test('cambiar la fecha del equipo no deja la próxima carta esperando años', () => {
  const ahead = openNext(none, null, at(300));
  assert.deepEqual([7, 8].map((d) => mail(mend(ahead, at(5)), d).waiting), [0, 1]);
  const later = openNext(none, null, at(300, 2));
  assert.equal(mend(later, at(300, 1)), later, 'el mismo día no se toca');
  assert.equal(mend(none, at(1)), none);
});

test('el recuerdo es de lo jugado desde la carta anterior, y sólo si se jugó', () => {
  const before = (n, id = 'a') => ({ id, n });
  assert.deepEqual(recallOf(trip(2), undefined), { kind: 'segunda', city: cities[0] });
  assert.equal(recallOf(trip(2, 1), before(2)), null);
  assert.equal(recallOf(null, before(2)), null);
  assert.equal(recallOf(trip(), undefined), null);
  assert.deepEqual(recallOf(trip(1, 3, 1), before(1)), { kind: 'gano', city: cities[2] });
  assert.deepEqual(recallOf(trip(1, 1, 3, 1), before(1)), { kind: 'varias', n: 2 });
  assert.deepEqual(recallOf(trip(2, 1, 1), before(1)), { kind: 'varias', n: 2 });
  assert.deepEqual(recallOf(trip(3, 1), before(5)), { kind: 'gano', city: cities[1] }, 'lo guardado va más adelante que el tour: se cuenta desde el principio');
  assert.deepEqual(recallOf(trip(3), before(5, 'b')), { kind: 'tercera', city: cities[0] }, 'es otro tour');
  assert.deepEqual([1, 3, 4].map((place) => recallOf({ ...trip(1, 1), place }, before(1)).kind), ['campeona', 'podio', 'final']);
  assert.equal(recallOf({ ...trip(1, 1), place: 1 }, undefined), null, 'un tour que terminó antes de las cartas no es noticia');
});

test('se contesta sólo la última, se puede cambiar de idea y Tessa reacciona en la siguiente', () => {
  let box = null, now = at(1);
  const letters = new Letters({ load: () => box, save: (x) => { box = JSON.parse(JSON.stringify(x)); }, name: () => 'Ana', started: () => true, trip: () => trip(1), cityOf, post: POST, now: () => now });
  assert.equal(letters.begun, true);
  assert.equal(letters.open(), 0);
  assert.equal(letters.open(), null, 'no hay otra ese día');
  assert.equal(letters.read(0).hello, 'Querida Ana:');
  assert.ok(letters.read(0).recall.includes('París'));
  letters.answer('sobre'); letters.answer('mano');
  assert.equal(letters.read(0).reply.id, 'mano');
  assert.match(letters.read(0).story.at(-1), /El martes/, 'la abrió un viernes');
  now = at(5);
  assert.equal(letters.open(), 1);
  assert.match(letters.read(0).story.at(-1), /El martes/, 'y eso no cambia al releerla');
  assert.match(letters.read(1).story.at(-1), /el viernes/i);
  assert.equal(letters.read(0).replies, null);
  assert.equal(letters.read(1).back, LETTERS[0].replies[2].back);
  assert.equal(letters.read(1).recall, '', 'no se jugó nada nuevo');
  assert.deepEqual(answer(box, 'gusto').read[1].reply, 'gusto');
  assert.ok(!('reply' in answer(answer(box, 'gusto'), null).read[1]));
  now = at(8); letters.open();
  assert.equal(letters.read(2).back, LETTERS[1].silence);
});

test('al juntar dos equipos, una carta leída no vuelve a ser nueva, en cualquier orden', () => {
  const start = openNext(none, trip(1), at(1)), a = answer(openNext(start, trip(1, 2), at(4)), 'gusto'), b = answer(start, 'mano'), c = openNext(start, trip(1), at(6));
  for (const [x, y] of [[a, b], [a, c], [b, c], [a, none], [a, a]]) assert.deepEqual(joinLetters(x, y), joinLetters(y, x));
  assert.equal(joinLetters(a, b).read.length, 2);
  assert.equal(joinLetters(a, b).read[0].reply, 'mano');
  assert.deepEqual([joinLetters(a, c).read[1].at, joinLetters(a, c).read[1].reply], [at(4), 'gusto']);
  assert.deepEqual(joinLetters(joinLetters(a, b), c), joinLetters(a, joinLetters(b, c)));
});

test('de lo guardado se salva lo que se entiende', () => {
  for (const bad of [null, undefined, 7, 'x', [], {}, { read: 4 }, { read: [null] }, { read: [{ at: 'ayer' }] }]) assert.deepEqual(cleanLetters(bad), none);
  assert.deepEqual(cleanLetters({ read: [{ at: 5, reply: '<b>', trip: { id: 'a' }, recall: { kind: 'gano', city: 'paris', n: -1 } }, { at: 0 }, { at: 9 }] }), { read: [{ at: 5, recall: { kind: 'gano', city: 'paris' } }] });
  assert.equal(compose(0, [{ at: 5, recall: { kind: 'constructor' } }], 'Ana', cityOf, 'martes').recall, '');
  assert.equal(compose(0, [{ at: 5, recall: { kind: 'gano', city: 'atlantida' } }], 'Ana', cityOf, 'martes').recall, '', 'una ciudad que ya no existe');
});

test('quien ya venía avanzado en el Tour también recibe la primera, con cualquier avance anterior', () => {
  const key = Object.keys(GAME_KEYS).find((k) => GAME_KEYS[k] === LEAGUE);
  let seen = 0;
  for (const f of readdirSync('tests/avances')) {
    const got = tripOf(openSave(LEAGUE, JSON.parse(readFileSync(`tests/avances/${f}`, 'utf8'))[key] ?? null));
    if (!got) continue;
    seen++;
    assert.ok(got.form.every((p) => p >= 1 && p <= 4) && /^[\w-]{1,30}$/.test(got.id), f);
    assert.deepEqual(cleanLetters(openNext(none, got, at(1))), openNext(none, got, at(1)), f);
  }
  assert.ok(seen >= 5, String(seen));
});

test('los textos: cada carta completa y breve, con nombre o sin él', () => {
  assert.ok(total >= 15);
  assert.equal(new Set(LETTERS.map((x) => x.id)).size, total);
  for (const x of LETTERS) {
    assert.ok(existsSync(`img/letters/${x.id}.webp`), `falta la postal de ${x.id}`);
    assert.equal(x.replies.length, 3); assert.equal(x.replies[0].id, 'gusto'); assert.equal(new Set(x.replies.map((r) => r.id)).size, 3);
    assert.ok(x.replies.every((r) => r.say.length <= 32 && r.back), x.id);
    assert.ok(x.silence && x.place && x.country, x.id);
    const words = x.text.join(' ').split(/\s+/).length;
    assert.ok(words >= 60 && words <= 135, `${x.id}: ${words}`);
  }
  const lines = [...LETTERS.flatMap((x) => [...x.text, x.silence, ...x.replies.map((r) => r.back)]), ...Object.values(RECALL).flat()].filter(Boolean);
  assert.equal(new Set(lines).size, lines.length, 'ninguna frase se repite');
  for (const line of lines) for (const name of ['Ana María', '']) {
    const out = named(line, name).replace('{dia}', 'martes');
    assert.ok(!/\{tu\}|undefined|\s[,.;:]|,[.!?]|^\s|\s$| {2}|—/.test(out), out);
    assert.match(out, /^[«¿¡A-ZÁÉÍÓÚÑ{]/, out);
  }
});

test('ninguna carta dice que es la última, y la que va al final no promete un día', () => {
  const all = [...LETTERS.flatMap((x) => [...x.text, x.silence, ...x.replies.flatMap((r) => [r.say, r.back])]), ...Object.values(RECALL).flat()];
  assert.deepEqual(all.filter((x) => /última carta|esta es la última|el fin(al)? de|(^|[.!?»] )fin\.|despid[eo]|adiós|hasta siempre/i.test(x)), []);
  for (const [i, x] of LETTERS.entries()) assert.equal(x.text.at(-1).includes('{dia}'), i < total - 1, x.id);
  assert.deepEqual(all.filter((x) => /(en|cada) (dos|tres|cuatro) días/i.test(x)), [], 'el día lo pone quien arma la carta: entre un martes y un viernes no siempre hay lo mismo');
});

test('la pantalla y el buzón no dicen cuántas cartas son ni cuándo llega la próxima', () => {
  for (const f of ['screen', 'button']) assert.ok(!/próxima carta|La próxima|escribe de nuevo|LETTERS|\btotal\b|getDay|faltan/.test(readFileSync(`js/letters/ui/${f}.js`, 'utf8')), f);
});
