// El álbum de Tessa: que recuerde cada tour, que nada se pierda al empezar otro, al cambiar de versión ni al juntar dos equipos, y que nunca cuente algo que no pasó.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DATES, ME, dateOf, idOf, isOver, placeOf, rivalsOf, settle, tablesOf } from '../js/engine/league.js';
import { createRng } from '../js/engine/rng.js';
import { MODE, newLeague } from '../js/modes/tour/save.js';
import { addMark, marksOf } from '../js/rewards/marks.js';
import { mergeProgress, sumsOf } from '../js/save/merge.js';
import { cleanProgress } from '../js/save/progress.js';
import { cleanAlbum, joinAlbums, recall } from '../js/tessa/album.js';
import { STORIES } from '../js/tessa/stories/index.js';
import { FIRST_ROUTE, isRoute, stopsOf } from '../js/tessa/routes.js';

const GAME = `carioca.partida.${MODE}`, MARKS = 'carioca.marcas', ALBUM = 'carioca.album', DAY = 864e5, copy = (x) => JSON.parse(JSON.stringify(x));
const ROUNDS = 8;

/** Alguien que juega: su tour y lo que cada versión va anotando. album: si la versión ya lo lleva. */
class Player {
  constructor({ album = true, tally = 'clasico', seed = 1 } = {}) { Object.assign(this, { album: album ? [] : null, marks: null, l: null, at: Date.UTC(2026, 11, 1), tally, seed, rng: createRng(seed * 13) }); }
  begin(level = 'normal') {
    const { route, story, past, ...l } = newLeague({ level, tally: this.tally }, this.l, this.seed++, 'Ana', undefined, this.album ?? []);
    this.l = this.album && route ? { ...l, route, story, past } : l; // las versiones sin álbum iban siempre por la primera ruta
    return this;
  }
  play(dates = 1) {
    for (let i = 0; i < dates; i++) {
      const rounds = Array.from({ length: ROUNDS }, () => { const winner = Math.floor(this.rng() * 3); return [0, 1, 2].map((p) => (p === winner ? 0 : 5 + Math.floor(this.rng() * 90))); });
      const total = [0, 1, 2].map((p) => rounds.reduce((n, r) => n + r[p], 0)), places = total.map((x) => 1 + total.filter((y) => y < x).length), cups = this.tally === 'copa' ? total.map((_, p) => 2 - places[p]) : null;
      this.l = settle(this.l, { places, marks: cups ?? total });
      this.at += DAY;
      this.marks = addMark(this.marks, { mode: MODE, tally: this.tally, size: 3, at: this.at, points: total[0], cup: cups?.[0], closed: rounds.filter((r) => r[0] === 0).length, down: 6, place: places[0], level: this.l.level }).marks;
      if (this.album) this.album = recall(this.album, this.l, marksOf(this.marks, MODE, 3), rounds);
    }
    return this;
  }
  /** Abre el juego con una versión que ya lleva el álbum. */
  open() { this.album = recall(this.album, this.l, marksOf(this.marks, MODE, 3)); return this; }
  get saved() { return cleanProgress(copy({ [GAME]: { league: this.l, step: 'next' }, [MARKS]: this.marks, ...(this.album?.length && { [ALBUM]: this.album }) })); }
}
/** Lo que dice el álbum de un tour es justo lo que pasó en él. */
function agrees(t, l) {
  assert.equal(t.dates.length, dateOf(l));
  t.dates.forEach((x, d) => {
    const table = tablesOf(l, d)[0], me = table.find((y) => y.id === ME);
    assert.deepEqual([x.city, x.place, x.mark], [stopsOf(l)[d].id, me.place, me.mark]);
    if (x.with) { assert.deepEqual(x.with.map(([id]) => id), rivalsOf(l, d)); for (const [id, place, mark] of x.with) assert.deepEqual([place, mark], (({ place, mark }) => [place, mark])(table.find((y) => y.id === id))); }
    if (x.table) assert.equal(x.table, placeOf(l, ME, d + 1));
    if (x.rounds) { assert.equal(x.rounds.length, ROUNDS); assert.deepEqual([0, 1, 2].map((p) => x.rounds.reduce((n, r) => n + r[p], 0)), l.tally === 'clasico' ? [x.mark, ...x.with.map((y) => y[2])] : [x.points, ...[1, 2].map((p) => x.rounds.reduce((n, r) => n + r[p], 0))]); }
  });
}

test('un tour a medias de la 1.101, en la ciudad 11: lo ya jugado queda anotado, y lo que sigue, completo', () => {
  for (const tally of ['clasico', 'copa']) for (let seed = 1; seed <= 6; seed++) {
    const p = new Player({ album: false, tally, seed }).begin().play(10), was = copy(p.l);
    p.open();
    assert.deepEqual(p.l, was, 'el tour no se toca');
    assert.deepEqual(p.album.map((t) => [t.n, t.place, t.dates.length]), [[1, null, 10]]);
    agrees(p.album[0], p.l);
    assert.ok(p.album[0].dates.every((d) => d.at && d.points >= 0 && d.closed >= 0 && d.down === 6 && !d.rounds));
    p.play(5);
    agrees(p.album[0], p.l);
    assert.deepEqual([p.album[0].place, p.album[0].final.length, p.album[0].dates.filter((d) => d.rounds).length], [placeOf(p.l), 33, 5]);
    // Empieza otro: el primero sigue entero, aunque el guardado ya no lo tenga.
    const first = copy(p.album[0]), l = p.l;
    p.begin().play(3);
    assert.deepEqual(p.album.map((t) => [t.n, t.dates.length]), [[1, DATES], [2, 3]]);
    assert.deepEqual(p.album[0], first);
    agrees(p.album[0], l); agrees(p.album[1], p.l);
  }
});

test('abrir el juego mil veces no cambia nada, y revisar lo guardado tampoco', () => {
  const p = new Player({ album: false }).begin().play(15).begin().play(4).open(), album = copy(p.album);
  p.open().open();
  assert.deepEqual(p.album, album);
  assert.deepEqual(cleanAlbum(copy(album)), album);
  assert.deepEqual(recall(album, null), album);
  assert.deepEqual(recall(null, null), []);
});

test('si otro equipo con la versión anterior terminó el tour y empezó el siguiente, el primero se arma con lo que quedó anotado', () => {
  let built = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const p = new Player({ album: false, seed, tally: seed % 2 ? 'clasico' : 'copa' }).begin().play(15), l = p.l;
    p.begin().play(2).open();
    if (p.album.length < 2) continue; // varios empates: no se puede asegurar que cuadre
    built++;
    const [t] = p.album;
    assert.deepEqual([t.n, t.dates.length, t.place, t.final], [1, DATES, null, []]);
    agrees(t, l);
    assert.deepEqual(t.met, p.l.before);
  }
  assert.ok(built >= 10, String(built));
});

test('lo que no cuadra no se cuenta: ni con otras partidas de por medio, ni con un tour dejado a medias', () => {
  const p = new Player({ album: false }).begin().play(7).begin().play(2).open(); // dejó el primero en la fecha 7
  assert.deepEqual(p.album.map((t) => [t.n, t.dates.length]), [[1, 2]]);
  const q = new Player({ album: false }).begin().play(15).begin().play(2), [group] = Object.keys(q.marks);
  q.marks[group].splice(5, 1); // falta una
  assert.deepEqual(q.open().album.map((t) => t.n), [2]);
  const r = new Player({ album: false }).begin().play(5), rows = Object.values(r.marks)[0];
  rows[2][1] += 1; // una marca que no calza: las de antes de ella tampoco se usan
  assert.deepEqual(r.open().album[0].dates.map((d) => !!d.at), [false, false, false, true, true]);
});

test('un tour dejado en cualquier fecha nunca se cuenta como terminado', () => {
  for (let seed = 1; seed <= 60; seed++) for (const left of [12, 13, 14]) {
    const p = new Player({ album: false, seed }).begin().play(15).begin().play(left).begin().play(1).open();
    assert.deepEqual(p.album.map((t) => t.dates.length), [1], `${seed}, ${left}`);
  }
});

test('dos equipos: lo de cada uno se suma, en cualquier orden, y juntar de nuevo no cambia nada', () => {
  const both = (x, y) => { const one = mergeProgress(x, y, null), two = mergeProgress(y, x, null); assert.deepEqual(one[ALBUM], two[ALBUM]); assert.deepEqual(mergeProgress(one, y, sumsOf(y))[ALBUM], one[ALBUM]); return one[ALBUM]; };
  for (const album of [true, false]) { // album: si el segundo equipo ya se actualizó
    const here = new Player({ seed: 2 }).begin().play(11), there = Object.assign(new Player({ album }), copy({ l: here.l, marks: here.marks, seed: here.seed, at: here.at })), base = here.saved;
    if (album) there.album = copy(here.album);
    there.play(4); // allá lo termina
    let got = both(base, there.saved);
    agrees(got[0], there.l);
    assert.equal(got[0].dates.filter((d) => d.rounds).length, album ? 15 : 11);
    assert.equal(got[0].place, placeOf(there.l));
    const first = there.l;
    there.begin().play(1); // y empieza otro
    got = both(base, there.saved);
    assert.deepEqual(got.map((t) => t.dates.length), [15, 1], album ? 'actualizado' : 'versión anterior');
    agrees(got[0], first);
    assert.equal(got[0].dates.filter((d) => d.rounds).length, album ? 15 : 11, 'y lo que este equipo sabía, sigue');
  }
});

test('si se jugó sin conexión en los dos, queda el tour que va más adelante', () => {
  const a = new Player().begin().play(5), b = Object.assign(new Player(), copy({ l: a.l, marks: a.marks, album: a.album, seed: 9, at: a.at + 1000 }));
  b.rng = createRng(99);
  a.play(2); b.play(4);
  const [one] = joinAlbums(a.album, b.album);
  agrees(one, b.l);
  assert.deepEqual(joinAlbums(b.album, a.album), [one]);
});

test('lo dañado no entra, y no crece sin límite', () => {
  const p = new Player().begin().play(3), [t] = p.album;
  for (const bad of [null, 'x', 3, {}, [null, 1, {}], [{ ...t, dates: [] }], [{ ...t, dates: [{ place: 1 }] }], [{ ...t, n: 0 }], [{ ...t, id: '<b>' }], [{ ...t, tally: 'nada' }]]) assert.deepEqual(cleanAlbum(bad), []);
  assert.deepEqual(cleanAlbum([{ ...t, extra: 1, dates: t.dates.map((d) => ({ ...d, rounds: 'x', at: -4 })) }])[0].dates[0].rounds, undefined);
  for (let i = 0; i < 40; i++) { while (!isOver(p.l)) p.play(); p.begin().play(1); }
  const whole = p.album.filter((x) => x.dates[0].with), brief = p.album.filter((x) => !x.dates[0].with); // de los que ya no caben, sólo donde se contó cada historia (rutas.test.js)
  assert.deepEqual([whole.length, brief.length], [30, STORIES.length]);
  assert.equal(new Set(p.album.map((x) => x.id)).size, p.album.length);
  assert.deepEqual([whole[0].n, whole.at(-1).n, p.album.at(-1).id], [12, 41, idOf(p.l)]);
  assert.ok(JSON.stringify(brief).length < 12_000, String(JSON.stringify(brief).length));
  assert.equal(p.album.filter((x) => x.dates.some((d) => d.rounds)).length, 6);
  assert.ok(JSON.stringify(p.album).length < 125_000, String(JSON.stringify(p.album).length));
});

// tests/tours/1.101.json: lo que dejó guardado la 1.101, jugando de verdad, con un tour en la ciudad 11 y la partida empezada.
test('un tour de verdad de la 1.101, en la ciudad 11: sigue tal cual, y al ponerse al día cada fecha queda con lo suyo', () => {
  const old = JSON.parse(readFileSync('tests/tours/1.101.json', 'utf8')), clean = cleanProgress(copy(old)), { league, state } = clean[GAME];
  assert.deepEqual(clean[GAME], old[GAME]);
  assert.deepEqual([dateOf(league), state.roundIndex > 0], [10, true]);
  const album = recall(null, league, marksOf(clean[MARKS], MODE, 3));
  agrees(album[0], league);
  assert.deepEqual([album.length, album[0].n, album[0].place], [1, 1, null]);
  assert.ok(album[0].dates.every((d) => d.at && d.table && d.with && d.first && d.closed >= 0));
  // Y si el otro equipo todavía no la tiene, lo que trae no borra nada.
  const now = cleanProgress({ ...copy(old), [ALBUM]: album });
  for (const out of [mergeProgress(now, clean, sumsOf(clean)), mergeProgress(clean, now, null)]) assert.deepEqual([out[ALBUM], out[GAME]], [now[ALBUM], old[GAME]]);
});
