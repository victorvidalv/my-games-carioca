// Lo que se le dice a la persona de cómo jugó, comparada sólo consigo misma, y cuántas veces ha jugado con cada rival: cierto, bueno y sin perder nada al juntar dos equipos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/engine/rng.js';
import { CLASSIC, INDIVIDUAL, MODERN, PAIRS } from '../js/engine/names.js';
import { addEncounter, cleanEncounters, joinEncounters } from '../js/rewards/encounters.js';
import { addMark, cleanMarks, joinMarks } from '../js/rewards/marks.js';

const GAME = { mode: INDIVIDUAL, tally: CLASSIC, size: 4, points: 300, closed: 1, down: 4, place: 3, level: 'normal' };
/** Juega esas partidas una tras otra; cada una dice en qué se sale de lo de siempre. */
const play = (games, marks = null) => games.reduce((all, game, i) => { const { marks: next, said } = addMark(all.marks, { ...GAME, at: 1000 + i, ...game }); return { marks: next, said: said && said.big + said.rest }; }, { marks, said: null });
const after = (game, before = Array(12).fill({})) => play([...before, game]).said;

test('con pocas partidas no se dice nada: todavía no se sabe qué es lo de costumbre', () => {
  const great = { points: 50, closed: 6, down: 8, place: 1 };
  assert.equal(after(great, Array(8).fill({})), null);
  assert.equal(after(great, Array(9).fill({})), 'Tu mejor puntaje en 10 partidas como esta');
  assert.equal(after(great, Array(39).fill({})), 'Tu mejor puntaje en 20 partidas como esta', 'se compara con las últimas');
});

test('al perder, lo bueno que haya; si no hay, nada, y nunca que jugó peor', () => {
  assert.equal(after({ closed: 3, points: 300 }), 'Cerraste 3 rondas. Sueles cerrar 1');
  assert.equal(after({ closed: 1, points: 300 }, Array(12).fill({ closed: 0 })), 'Cerraste 1 ronda, más que de costumbre');
  assert.equal(after({ down: 6 }), 'Te bajaste en 6 rondas. Sueles bajarte en 4');
  assert.equal(after({ points: 255 }, [{ points: 200 }, ...Array(12).fill({})]), 'Mejor que de costumbre: 37 puntos menos');
  for (const same of [{}, { points: 299, closed: 0 }, { points: 700, closed: 0, down: 0, place: 4 }, { down: null }]) assert.equal(after(same, [{ points: 200 }, ...Array(12).fill({})]), null);
});

test('quien gana ya tiene su celebración: ahí se dice sólo lo que se sale de lo común', () => {
  const before = [{ points: 100 }, ...Array(12).fill({})];
  assert.equal(after({ closed: 2, down: 6, points: 200, place: 1 }, before), null);
  assert.equal(after({ closed: 3, points: 200, place: 1 }, before), 'Cerraste 3 rondas. Sueles cerrar 1');
  assert.equal(after({ points: 90, place: 1 }, before), 'Tu mejor puntaje en 14 partidas como esta');
});

test('en Moderna mandan sus puntos, y cada tipo de partida se compara con las suyas', () => {
  const modern = { tally: MODERN, cup: 0 };
  assert.equal(after({ ...modern, cup: 4 }, Array(12).fill(modern)), 'Tu mejor puntaje en 13 partidas como esta');
  assert.equal(after({ ...modern, cup: 2 }, [{ ...modern, cup: 5 }, ...Array(12).fill(modern)]), null);
  assert.equal(after({ ...modern, cup: 3 }, [{ ...modern, cup: 5 }, ...Array(12).fill(modern)]), 'Mejor que de costumbre: 2 puntos más');
  for (const other of [{ tally: MODERN, cup: 9 }, { size: 3 }, { mode: PAIRS }]) assert.equal(after({ points: 5, closed: 8, ...other }), null);
});

test('lo que se dice es siempre cierto, en miles de partidas al azar', () => {
  const rng = createRng(5), int = (n) => Math.floor(rng() * n), seen = new Set();
  let marks = null, past = [];
  for (let at = 1; at < 6000; at++) {
    const modern = at > 3000, closed = int(5), points = 100 + int(400), game = { ...GAME, tally: modern ? MODERN : CLASSIC, at, points, closed, cup: modern ? closed - Math.floor(points / 100) : null, down: closed + int(4), place: 1 + int(4) };
    if (at === 3001) past = [];
    const { marks: next, said } = addMark(marks, game), near = past.slice(-19), all = (k) => near.map((x) => x[k]), text = said && said.big + said.rest;
    marks = next; past.push(game);
    if (!said) continue;
    const mean = (k) => all(k).reduce((a, b) => a + b, 0) / near.length, n = text.match(/\d+/g).map(Number);
    if (/mejor puntaje/.test(text)) { assert.ok(modern ? all('cup').every((x) => x < game.cup) : all('points').every((x) => x > points)); assert.equal(n[0], near.length + 1); }
    else if (/^Cerraste/.test(text)) { assert.equal(n[0], closed); assert.ok(closed > mean('closed') && !(n[1] >= closed)); }
    else if (/^Te bajaste/.test(text)) { assert.equal(n[0], game.down); assert.ok(game.down > mean('down') && n[1] < game.down); }
    else assert.ok(modern ? game.cup - mean('cup') >= n[0] : mean('points') - points >= n[0], text);
    seen.add(text.replace(/\d+/g, 'N'));
  }
  assert.ok(seen.size >= 5, [...seen].join(' · '));
  assert.ok(Object.values(marks).every((rows) => rows.length === 40), 'no crece sin fin');
  assert.ok(JSON.stringify(marks).length < 6000);
});

test('al juntar dos equipos, cada partida cuenta una vez y no se pierde ninguna reciente', () => {
  const both = play(Array(5).fill({})).marks, group = Object.keys(both)[0];
  const a = play([{ at: 2000 }, { at: 2002 }], both).marks, b = play([{ at: 2001 }], both).marks;
  for (const [x, y] of [[a, b], [b, a]]) assert.deepEqual(joinMarks(x, y)[group].map((row) => row[0]), [1000, 1001, 1002, 1003, 1004, 2000, 2001, 2002]);
  assert.deepEqual(joinMarks(a, a), a);
  assert.deepEqual(joinMarks(null, a), a);
});

test('con quién se ha jugado: cada equipo suma lo suyo, y la pareja va aparte', () => {
  const once = (saved, device, won) => addEncounter(saved, device, PAIRS, { rivals: ['ruby', 'arthur'], mate: 'grace', won });
  const shared = once(null, 'uno', true), one = once(shared, 'uno', false), two = once(shared, 'dos', true);
  for (const out of [joinEncounters(one, two), joinEncounters(two, one)]) assert.deepEqual(out.by, { uno: { [PAIRS]: { ruby: [2, 1], arthur: [2, 1], '+grace': [2, 1] } }, dos: { [PAIRS]: { ruby: [1, 1], arthur: [1, 1], '+grace': [1, 1] } } });
  assert.deepEqual(cleanEncounters(JSON.parse(JSON.stringify(one))), one);
});

test('lo dañado se descarta y lo demás queda', () => {
  const good = play([{}]).marks, [group] = Object.keys(good), [row] = good[group];
  for (const junk of [null, 5, [], 'x', { [group]: 5 }, { [group]: [null, [], [1, 2], row.with(1, '<b>'), row.with(6, 'dios')] }, { otro: [row] }]) assert.deepEqual(cleanMarks(junk), {});
  assert.deepEqual(cleanMarks({ [group]: [row, null] }), good);
  for (const junk of [null, 5, { by: 3 }, { by: { uno: null } }, { by: { uno: { torneo: { ruby: [1, 2] } } } }, { by: { uno: { torneo: { ruby: 'x' } } } }]) assert.deepEqual(cleanEncounters(junk), { by: {} });
});
