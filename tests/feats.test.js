// Los logros del torneo: qué los completa, qué se conserva de antes y qué estrellas dan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addReach, addWin, atStake, cleanFeats, cleanReach, countFeats, featStars, gains, listFeats, readFinal, TOTAL_FEATS, WON } from '../js/rewards/feats.js';

const none = cleanFeats(null, cleanReach(null));
/** plays: [nivel, con la final sin comodines, 3–0] por torneo ganado. */
const after = (plays, from = none) => plays.reduce((f, [level, pure = false, sweep = false]) => addWin(f, level, { pure, sweep }), from);
const shown = (f) => Object.fromEntries(listFeats(f).map((x) => [x.id, `${x.have}/${x.goal}`]));

test('el mejor avance de cada nivel nunca baja, y uno dañado se descarta', () => {
  let r = cleanReach(null);
  assert.deepEqual(r, { facil: 0, normal: 0, dificil: 0, experto: 0 });
  r = addReach(addReach(r, 'normal', 4), 'normal', 2);
  assert.equal(r.normal, 4);
  assert.equal(addReach(addReach(r, 'normal', WON), 'normal', 1).normal, WON);
  for (const bad of [7, 'x', [], { normal: 'mucho', facil: 99, dificil: -1, experto: 1.5, otro: 3 }]) assert.deepEqual(cleanReach(bad), cleanReach(null));
});

test('cinco logros, y cada uno se completa sólo con lo que dice', () => {
  assert.equal(TOTAL_FEATS, 5);
  assert.deepEqual(shown(none), { cinco: '0/5', niveles: '0/4', experto: '0/3', comodines: '0/4', invicto: '0/4' });
  const done = (plays) => listFeats(after(plays)).filter((x) => x.done).map((x) => x.id);
  assert.deepEqual(done(Array(4).fill(['facil'])), []);
  assert.deepEqual(done(Array(5).fill(['facil'])), ['cinco']);
  assert.deepEqual(done([['facil'], ['normal'], ['dificil'], ['experto']]), ['niveles']);
  assert.deepEqual(done(Array(3).fill(['experto'])), ['experto']);
  assert.deepEqual(done([['facil', true], ['facil', true], ['normal', true], ['dificil', true]]), []);
  assert.deepEqual(done([['facil', true], ['normal', true], ['dificil', true], ['experto', true]]), ['niveles', 'comodines']);
  assert.deepEqual(done([['facil', false, true], ['facil', false, true], ['normal', false, true], ['dificil', false, true]]), []);
  assert.deepEqual(done([['facil', false, true], ['normal', false, true], ['dificil', false, true], ['experto', false, true]]), ['niveles', 'invicto']);
  assert.deepEqual(done([['facil', true, true], ['normal', true, true], ['dificil', true, true], ...Array(3).fill(['experto', true, true])]).length, 5);
  assert.deepEqual(shown(after(Array(9).fill(['experto', true, true]))), { cinco: '5/5', niveles: '1/4', experto: '3/3', comodines: '1/4', invicto: '1/4' });
});

test('se avisa cada logro una sola vez, justo al completarlo', () => {
  let f = none;
  const said = [];
  for (const [level, pure, sweep] of [['facil', true, true], ['normal', true, true], ['dificil', true, true], ['experto', true], ['experto'], ['experto', false, true], ['facil', true, true]]) {
    const next = after([[level, pure, sweep]], f);
    said.push(gains(f, next).filter((x) => x.done).map((x) => x.id).join('+'));
    f = next;
  }
  assert.deepEqual(said, ['', '', '', 'niveles+comodines', 'cinco', 'experto+invicto', '']);
});

test('se prende justo el punto que se ganó', () => {
  const lit = (from, play) => Object.fromEntries(gains(from, after([play], from)).map((x) => [x.id, x.lit]));
  assert.deepEqual(lit(none, ['dificil', true]), { cinco: [0], niveles: [2], comodines: [2] });
  assert.deepEqual(lit(after([['experto'], ['experto']]), ['experto', false, true]), { cinco: [2], experto: [2], invicto: [3] });
  assert.deepEqual(lit(after(Array(5).fill(['facil', true, true])), ['facil', true, true]), {});
});

test('sin comodines y 3–0 se leen de la final jugada; de una partida antigua no se supone nada', () => {
  assert.deepEqual(readFinal({ goal: 3, jokers: [0, 4] }, [3, 0]), { pure: true, sweep: true });
  assert.deepEqual(readFinal({ goal: 3, jokers: [1, 0] }, [3, 1]), { pure: false, sweep: false });
  assert.deepEqual(readFinal({ goal: 2 }, [2, 0]), { pure: false, sweep: false });
  assert.deepEqual(readFinal({}, [2, 0]), { pure: false, sweep: false });
});

test('antes de la final se dice sólo lo que falta en ese nivel', () => {
  assert.equal(atStake(none, 'facil').length, 2);
  const f = after([['facil', true, true]]);
  assert.deepEqual(atStake(f, 'facil'), []);
  assert.deepEqual(atStake(f, 'normal'), ['sin comodines', '3–0']);
});

test('lo ganado antes de los logros cuenta, y a nadie le bajan las estrellas', () => {
  for (const levels of [[], ['facil'], ['facil', 'normal'], ['facil', 'normal', 'dificil'], ['facil', 'normal', 'dificil', 'experto']]) {
    const reach = cleanReach(Object.fromEntries(levels.map((l) => [l, WON]))), f = cleanFeats(null, reach);
    assert.deepEqual([f.before, featStars(f)], [levels.length, levels.length]);
    assert.equal(listFeats(f)[1].have, levels.length);
    assert.deepEqual(cleanFeats(JSON.parse(JSON.stringify(f)), reach), f); // guardar y volver a abrir no cambia nada
    let now = f, stars = featStars(f);
    for (const play of [['facil', true, true], ['experto'], ['normal', true, true], ['experto', true], ['dificil', true, true], ['experto', false, true]]) { now = after([play], now); assert.ok(featStars(now) >= stars); stars = featStars(now); }
    assert.equal(countFeats(now), 5);
    assert.equal(featStars(now), 5);
  }
});

test('una final 3–0 de cuando bastaba con una conserva su avance y su estrella', () => {
  const old = (wins, sweeps, more) => cleanFeats({ wins, pure: {}, sweeps, before: 0, ...more }, cleanReach(null)), on = (f) => listFeats(f)[4].levels;
  assert.deepEqual([on(old({ normal: 1 }, 1)), featStars(old({ normal: 1 }, 1))], [['normal'], 1]);
  assert.deepEqual(on(old({ facil: 2, experto: 1 }, 1)), ['experto']);
  assert.deepEqual(on(old({ facil: 2, experto: 1 }, 7)), ['facil', 'experto']);
  assert.deepEqual([on(old({ normal: 1 }, 0)), featStars(old({ normal: 1 }, 0))], [[], 0]);
  // Con los otros cuatro completos eran cinco estrellas, y siguen siéndolo
  const all = { facil: 1, normal: 1, dificil: 1, experto: 3 }, f = old(all, 1, { pure: all });
  assert.deepEqual([countFeats(f), featStars(f)], [4, 5]);
  assert.deepEqual(cleanFeats(JSON.parse(JSON.stringify(f)), cleanReach(null)), f);
  assert.equal(featStars(after([['facil', false, true]], f)), 5);
});

test('unos logros dañados no rompen nada', () => {
  for (const bad of [7, 'x', [], { wins: 'muchos' }, { wins: { facil: -3, normal: 1.5, otro: 9 }, pure: 7, sweeps: 'x', before: 80 }]) {
    const f = cleanFeats(bad, cleanReach(null));
    assert.equal(countFeats(f), 0);
    assert.ok(featStars(f) <= 5);
  }
});
