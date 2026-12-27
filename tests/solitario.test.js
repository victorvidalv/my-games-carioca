// El Solitario: las reglas, que cada reparto se pueda ganar, las pistas, los límites, los retos, los logros y lo que se guarda.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRng } from '../js/engine/rng.js';
import { cardKey, createDeck } from '../js/engine/cards.js';
import { cleanProgress, describeProgress, hasPlayed } from '../js/save/progress.js';
import { mergeProgress, sumsOf } from '../js/save/merge.js';
import { addDeed, readDeeds } from '../js/rewards/deeds.js';
import { easeOf } from '../js/modes/solitario/casual.js';
import { addDay, bestRun, cleanDays, dateOf, dayOf, dealOf, hasDay, joinDays, runAt } from '../js/modes/solitario/daily.js';
import { DAILY } from '../js/modes/solitario/deals-day.js';
import { DEALS } from '../js/modes/solitario/deals.js';
import { dareText, pickDare } from '../js/modes/solitario/dares.js';
import { countSolo, listSolo, soloGains, TOTAL } from '../js/modes/solitario/feats.js';
import { Game, openGame } from '../js/modes/solitario/game.js';
import { Guide } from '../js/modes/solitario/guide.js';
import { LEVELS, limitOf, MODES } from '../js/modes/solitario/levels.js';
import { apply, copyState, deal, finish, isLegal, isRed, isWon, listMoves, readMove } from '../js/modes/solitario/rules.js';
import { addLeft, addWon, beaten, cleanSolo, joinSolo, nextDeal, readSolo } from '../js/modes/solitario/save.js';
import { solve } from '../js/modes/solitario/solver.js';
import { bestFor } from '../js/modes/solitario/tap.js';
import { linesOf, OCCASIONS } from '../js/modes/solitario/voice.js';
import { clock } from '../js/modes/solitario/words.js';
import { fanOf, layoutFor } from '../js/modes/solitario/ui/layout.js';

const levels = Object.keys(LEVELS), parse = (level) => DEALS[level].split(' ').map((x) => x.split('.').map((n) => parseInt(n, 36)));
const cardsIn = (s) => [...s.stock, ...s.waste, ...s.cols.flatMap(({ down, up }) => [...down, ...up]), ...s.homes.flatMap((n, suit) => Array.from({ length: n }, (_, r) => suit * 13 + r))];
const empty = () => ({ stock: [], waste: [], homes: [0, 0, 0, 0], cols: Array.from({ length: 7 }, () => ({ down: [], up: [] })), laps: 0 });
const C = (rank, suit) => suit * 13 + rank - 1; // pintas: 0 picas, 1 corazones, 2 tréboles, 3 diamantes
const make = (mode, level, first = 0) => { const { seed, facts, turn } = nextDeal(null, level, first); return new Game({ mode, level, seed, par: facts.par, dare: pickDare(facts, { mode, level, turn }) }); };
const playOut = (game) => { for (const m of solve(game.state, game.take).moves) if (!game.finish()) assert.ok(game.play(m)); for (const m of game.finish()) assert.ok(game.play(m, true)); };

test('las cartas son las del juego: el mismo número, y el rojo donde corresponde', () => {
  for (const c of createDeck(1, 0)) { assert.equal(cardKey(c), C(c.rank, c.suit)); assert.equal(isRed(C(c.rank, c.suit)), c.suit % 2 === 1); }
});

test('un reparto: 52 cartas distintas, siete columnas de una a siete con la última a la vista, y la misma semilla da siempre lo mismo', () => {
  for (const seed of [1, 77, 300001]) {
    const s = deal(seed);
    assert.equal(new Set(cardsIn(s)).size, 52);
    assert.deepEqual(s.cols.map(({ down, up }) => [down.length, up.length]), [0, 1, 2, 3, 4, 5, 6].map((n) => [n, 1]));
    assert.equal(s.stock.length, 24);
    assert.deepEqual(deal(seed), s);
  }
});

test('las reglas: en las columnas se baja alternando color, la vacía sólo recibe un rey y las casas suben de a una', () => {
  const s = empty();
  s.cols[0].up = [C(8, 0)]; s.cols[1].up = [C(7, 1), C(6, 0)]; s.cols[2].up = [C(7, 2)]; s.cols[3].up = [C(13, 1)]; s.waste = [C(1, 3)];
  for (const [move, ok] of [['102', true], ['10', false], ['20', false], ['34', true], ['24', false], ['wh', true], ['w0', false], ['3h', false], ['00', false], ['19', false], ['d', true]]) assert.equal(isLegal(s, move), ok, move);
  apply(s, 'wh', 1);
  assert.equal(s.homes[3], 1);
  apply(s, '102', 1);
  assert.deepEqual(s.cols[0].up, [C(8, 0), C(7, 1), C(6, 0)]);
  assert.equal(isLegal(s, 'd'), false, 'sin mazo ni pozo no hay qué sacar');
});

test('el mazo: de a una o de a tres, y al darlo vuelta queda en el mismo orden', () => {
  for (const take of [1, 3]) {
    const s = deal(5), first = [...s.stock], n = Math.ceil(24 / take);
    const { cards } = apply(s, 'd', take);
    assert.deepEqual(cards, first.slice(-take).reverse());
    for (let i = 1; i < n; i++) apply(s, 'd', take);
    assert.equal(s.stock.length, 0);
    assert.ok(apply(s, 'd', take).recycled);
    assert.deepEqual([s.stock, s.waste, s.laps], [first, [], 1]);
  }
});

test('jugando al azar nunca se pierde ni se repite una carta, y todo lo que se ofrece se puede', () => {
  const rng = createRng(9);
  for (let seed = 1; seed < 25; seed++) {
    const s = deal(seed);
    for (let i = 0; i < 150; i++) {
      const moves = [...listMoves(s), 'd'].filter((m) => isLegal(s, m));
      if (!moves.length) break;
      apply(s, moves[Math.floor(rng() * moves.length)], seed % 2 ? 1 : 3);
      assert.equal(new Set(cardsIn(s)).size, 52);
      for (const { down, up } of s.cols) { assert.ok(up.length || !down.length); for (let k = 1; k < up.length; k++) assert.ok(isRed(up[k]) !== isRed(up[k - 1]) && up[k] % 13 === up[k - 1] % 13 - 1); }
    }
  }
});

test('hay cientos de repartos por nivel, todos distintos', () => {
  const seeds = levels.flatMap((l) => parse(l).map((x) => x[0]));
  for (const l of levels) assert.ok(parse(l).length >= 400, l);
  assert.equal(new Set(seeds).size, seeds.length);
});

test('todos los repartos se pueden ganar: se resuelve uno de cada cuatro, jugada por jugada', () => {
  for (const level of levels) for (const [i, [seed, par]] of parse(level).entries()) {
    if (i % 4) continue;
    const start = deal(seed), s = copyState(start), { take } = LEVELS[level], { moves } = solve(start, take, { hurry: 3, most: 4000 });
    assert.ok(moves, `${level} ${seed}: sin solución`);
    for (const m of moves) { assert.ok(isLegal(s, m), `${level} ${seed}: ${m}`); apply(s, m, take); }
    for (const m of finish(s, take)) { assert.ok(isLegal(s, m)); apply(s, m, take); }
    assert.ok(isWon(s), `${level} ${seed}`);
    assert.ok(par > 25 && par < 160, String(par));
  }
});

test('la dificultad sube de verdad: quien juega sin pensar mucho gana cada vez menos', () => {
  const ease = levels.map((level) => { const some = parse(level).filter((_, i) => i % 20 === 0); return some.reduce((n, [seed]) => n + easeOf(deal(seed), LEVELS[level].take, createRng(seed + 7), 20).ease, 0) / some.length; });
  assert.ok(ease[0] > .85 && ease[1] < .75 && ease[1] > .35 && ease[2] < .55 && ease[2] > .12 && ease[3] < .06, ease.map((x) => x.toFixed(2)).join(' '));
  assert.ok(ease.every((x, i) => !i || x < ease[i - 1]));
});

test('no se repite ningún reparto hasta recorrerlos todos', () => {
  let solo = null;
  const seen = new Set(), n = parse('normal').length;
  for (let i = 0; i < n; i++) { const next = nextDeal(solo, 'normal', 123); assert.ok(!seen.has(next.seed)); seen.add(next.seed); solo = next.solo; }
  assert.equal(seen.size, n);
  assert.ok(seen.has(nextDeal(solo, 'normal', 5).seed));
  assert.notEqual(nextDeal(null, 'facil', 1).seed, nextDeal(null, 'facil', 2).seed);
});

test('tocar: primero a su casa; si no, a donde calza; de nuevo, a otro lugar; un rey solo no salta entre columnas vacías', () => {
  const s = empty();
  s.cols[0].up = [C(8, 0)]; s.cols[1].up = [C(8, 2)]; s.cols[2] = { down: [C(9, 1)], up: [C(7, 1)] }; s.cols[3].up = [C(13, 0)]; s.waste = [C(1, 0)];
  assert.equal(bestFor(s, { from: 'waste', count: 1 }), 'h');
  assert.equal(bestFor(s, { from: 'col', at: 2, count: 1 }), 0);
  assert.equal(bestFor(s, { from: 'col', at: 2, count: 1 }, new Set([0])), 1);
  assert.equal(bestFor(s, { from: 'col', at: 3, count: 1 }), null);
  s.cols[3].down = [C(2, 3)];
  assert.equal(bestFor(s, { from: 'col', at: 3, count: 1 }), 4);
});

test('una partida se gana, se deshace entera y, guardada a medias, sigue igual', () => {
  for (const level of levels) {
    const game = make('libre', level, 3), start = copyState(game.state);
    const { moves } = solve(game.state, game.take);
    for (const m of moves.slice(0, 20)) game.play(m);
    game.time = 61234; game.hints = 2;
    const again = openGame(JSON.parse(JSON.stringify(game)));
    assert.deepEqual(again.state, game.state);
    assert.deepEqual([again.made, again.time, again.hints, again.limit, again.marks], [20, 61234, 2, null, game.marks]);
    while (again.undo());
    assert.deepEqual(again.state, start);
    assert.equal(again.made, 20, 'deshacer no devuelve los movimientos');
    playOut(game);
    assert.ok(game.won);
    assert.equal(openGame(JSON.parse(JSON.stringify(game))), null, 'una ganada ya no se sigue');
  }
});

test('una partida guardada que no calza se descarta sin error', () => {
  const good = JSON.parse(JSON.stringify(make('medido', 'normal')));
  assert.ok(openGame(good));
  for (const bad of [null, {}, { ...good, v: 2 }, { ...good, mode: 'x' }, { ...good, level: 'toString' }, { ...good, seed: 1.5 }, { ...good, par: 0 }, { ...good, log: 'd zz' }, { ...good, log: '0h 0h 0h 0h' }, { ...good, log: 5 }, { ...good, made: -1 }, { ...good, dare: null }, { ...good, dare: { id: 'constructor', n: 1 } }, { ...good, marks: undefined }]) assert.equal(openGame(bad), null, JSON.stringify(bad));
});

test('los límites alcanzan siempre para la solución conocida, y se van cerrando con el nivel', () => {
  for (const level of levels) for (const [, par] of parse(level)) { assert.ok(limitOf('medido', level, par) >= par * 1.4); assert.ok(limitOf('reloj', level, par) >= par * 5000); assert.equal(limitOf('libre', level, par), null); }
  const slack = levels.map((l) => LEVELS[l].slack);
  assert.deepEqual(slack, slack.toSorted((a, b) => b - a));
});

test('sin movimientos o sin tiempo se acaba, y se puede seguir sin límite', () => {
  const game = make('medido', 'facil');
  while (!game.out) assert.ok(game.play('d') );
  assert.equal(game.made, game.limit);
  game.unlimit();
  assert.deepEqual([game.mode, game.left, game.out], ['libre', null, false]);
  assert.equal(openGame(JSON.parse(JSON.stringify(game))).mode, 'libre');
  const timed = make('reloj', 'experto');
  timed.time = timed.limit - 1;
  assert.equal(timed.out, false);
  timed.time += 5;
  assert.deepEqual([timed.left, timed.out], [0, true]);
});

test('los retos: cada vez otro, siempre se entienden y con la solución conocida se cumplen', () => {
  for (const mode of Object.keys(MODES)) for (const level of levels) {
    let last = '';
    const seen = new Set();
    for (const [i, [, par, laps, hole, aces]] of parse(level).entries()) {
      const dare = pickDare({ par, laps, empty: hole, aces }, { mode, level, turn: i, last });
      assert.notEqual(dare.id, last);
      assert.ok(!(mode === 'medido' && dare.id === 'corto'));
      if (dare.id === 'corto') assert.ok(dare.n >= par); if (dare.id === 'hueco') assert.ok(dare.n >= hole); if (dare.id === 'ases') assert.ok(dare.n >= aces); if (dare.id === 'vueltas') assert.ok(dare.n > laps);
      assert.ok(dareText(dare).length < 62, dareText(dare));
      seen.add(last = dare.id);
    }
    assert.ok(seen.size >= 5);
  }
  const game = make('libre', 'facil');
  game.dare = { id: 'firme', n: 0 };
  assert.equal(game.dareState, null);
  game.play('d'); game.undo();
  assert.equal(game.dareState, false);
  const clean = make('libre', 'facil');
  clean.dare = { id: 'solo', n: 0 };
  playOut(clean);
  assert.equal(clean.dareState, true);
});

test('las pistas llevan a ganar, de principio a fin y también después de equivocarse', async () => {
  for (const level of ['facil', 'dificil']) {
    const game = make('libre', level, 11), guide = new Guide(game), rng = createRng(4);
    for (let i = 0; !game.finish(); i++) {
      assert.ok(i < 400);
      const { move } = await guide.hint();
      const legal = listMoves(game.state).filter((m) => readMove(m).from !== 'home'), wrong = i === 6 && legal.length ? legal[Math.floor(rng() * legal.length)] : move;
      assert.ok(game.play(wrong), wrong);
      guide.moved(wrong);
    }
  }
});

test('si ya no hay salida se nota, y se puede volver hasta donde sí la había', async () => {
  let found = 0;
  for (let i = 0; i < 40 && found < 2; i++) {
    const game = make('libre', 'experto', i), guide = new Guide(game), rng = createRng(i);
    for (let k = 0; k < 160 && !game.finish(); k++) { const list = listMoves(game.state).filter((m) => readMove(m).from !== 'home' && readMove(m).to === 'home').concat(listMoves(game.state).filter((m) => readMove(m).from === 'waste'), 'd'); game.play(list[Math.floor(rng() * Math.min(2, list.length))]); }
    guide.forget();
    if (!await guide.isStuck()) continue;
    found++;
    assert.deepEqual((await guide.hint()).lost, true);
    const back = await guide.wayBack();
    assert.ok(back.steps > 0);
    game.undo(back.steps);
    assert.ok(solve(game.state, game.take).moves);
  }
  assert.ok(found > 0);
});

const won = (saved, id, more) => addWon(saved, id, { mode: 'libre', level: 'facil', time: 300000, made: 100, clean: false, dareState: false, ...more });

test('récords, seguidillas y cuentas', () => {
  let s = won(null, 'a');
  assert.deepEqual(beaten(s, { mode: 'libre', level: 'facil', time: 200000, made: 120 }), { time: true, moves: false });
  assert.deepEqual(beaten(s, { mode: 'reloj', level: 'facil', time: 1, made: 1 }), { time: false, moves: false }, 'la primera vez no bate nada');
  s = won(s, 'a', { time: 200000, made: 120, clean: true, dareState: true });
  s = addLeft(s, 'a');
  s = won(s, 'a');
  const r = readSolo(s);
  assert.deepEqual([r.games, r.won, r.clean, r.dares, r.run, r.streak, r.fast], [4, 3, 1, 1, 1, 2, 200000]);
  assert.deepEqual(r.best['libre.facil'], { time: 200000, moves: 100 });
});

test('los diez logros se completan jugando, y cada avance se anuncia una vez', () => {
  let s = null;
  assert.equal(countSolo(null), 0);
  for (let round = 0; round < 3; round++) for (const mode of Object.keys(MODES)) for (const level of levels) {
    const before = s;
    s = won(s, 'a', { mode, level, clean: true, dareState: true, time: 200000 });
    for (const g of soloGains(before, s)) { const now = listSolo(s).find((x) => x.id === g.id), old = listSolo(before).find((x) => x.id === g.id); assert.equal(g.lit.length, now.have - old.have); assert.ok(g.lit.every((k) => k < now.goal)); }
  }
  assert.equal(countSolo(s), TOTAL - 1, 'faltan solitarios en Experto');
  s = won(s, 'a', { level: 'experto' });
  assert.deepEqual([countSolo(s), TOTAL, listSolo(s).length], [10, 10, 10]);
});

test('entre dos equipos se suma lo de cada uno, sin contar dos veces ni perder un récord, en cualquier orden', () => {
  const base = won(won(null, 'a'), 'b'), one = won(base, 'a', { made: 80 }), two = nextDeal(won(base, 'b', { time: 100000, mode: 'reloj' }), 'normal', 9).solo;
  for (const both of [joinSolo(one, two), joinSolo(two, one)]) {
    assert.deepEqual([readSolo(both).won, readSolo(both).fast, both.best['libre.facil'].moves, both.at.normal], [4, 100000, 80, two.at.normal]);
    assert.deepEqual(joinSolo(both, both), both);
  }
  const mine = { 'carioca.solitario': one }, theirs = { 'carioca.solitario': two }, sums = sumsOf({ 'carioca.solitario': base });
  assert.equal(readSolo(mergeProgress(mine, theirs, sums)['carioca.solitario']).won, 4);
  assert.equal(readSolo(mergeProgress(mine, {}, sums)['carioca.solitario']).won, 3, 'un equipo sin actualizar no lo borra');
});

test('lo dañado no entra, y lo bueno viaja con el avance', () => {
  for (const bad of [null, [], 'x', { by: { a: null, '../b': { n: 1 } }, best: { 'libre.facil': { time: -1, moves: 2 }, otro: { time: 1, moves: 1 } }, at: { normal: 'x' }, choice: { mode: 'toString', level: 3 } }]) assert.deepEqual(cleanSolo(bad), { by: {}, best: {}, at: {}, choice: { mode: 'libre', level: 'facil' }, dare: '', days: [] });
  const game = JSON.parse(JSON.stringify(make('reloj', 'dificil'))), solo = won(null, 'abc');
  const all = cleanProgress({ 'carioca.solitario': solo, 'carioca.partida.solitario': game });
  assert.deepEqual(all, { 'carioca.solitario': solo, 'carioca.partida.solitario': game });
  assert.deepEqual(cleanProgress({ 'carioca.partida.solitario': { ...game, log: 'zz' } }), {});
  assert.ok(hasPlayed({ 'carioca.solitario': solo }));
  assert.ok(!hasPlayed({ 'carioca.solitario': cleanSolo(null) }));
  assert.ok(describeProgress({ 'carioca.solitario': solo }).lines.includes('Solitario: 1 ganado'));
  const far = { ...game, log: 'd', made: 1 };
  assert.deepEqual(mergeProgress({ 'carioca.partida.solitario': game }, { 'carioca.partida.solitario': far }, sumsOf({ 'carioca.partida.solitario': { ...game, time: 9 } }))['carioca.partida.solitario'], far, 'de una partida que cambió en los dos lados queda la que va más adelante');
});

test('para las canciones un solitario no corta la racha de partidas ganadas', () => {
  const deeds = addDeed(addDeed(addDeed(null, 'a', 'clasica', true), 'a', 'solitario', null), 'a', 'clasica', true);
  assert.deepEqual([readDeeds(deeds).games, readDeeds(deeds).best, readDeeds(deeds).won], [3, 2, 2]);
});

test('en cualquier pantalla las cartas caben, no se enciman entre columnas y se leen', () => {
  for (const [W, H] of [[1140, 680], [1140, 606], [984, 628], [1326, 884], [790, 1040], [740, 890], [376, 720], [361, 543], [306, 440], [820, 300], [640, 230], [1400, 760], [1900, 940]]) {
    const at = layoutFor(W, H), { cw, ch } = at, where = `${W}×${H}`;
    assert.ok(cw >= 40, `${where}: ${cw}`);
    for (const { x, y } of [at.stock, at.waste, ...at.homes, ...at.cols]) assert.ok(x >= -.01 && x + cw <= W + .01 && y >= 0 && y + ch <= H + .01, where);
    for (let i = 1; i < 7; i++) assert.ok(at.cols[i].x - at.cols[i - 1].x > cw, where);
    const end = at.waste.x + at.waste.dx * 2 + cw; // el pozo abierto no llega a lo que sigue
    assert.ok(end < (at.rails ? at.cols[0].x : at.homes[0].x), where);
    for (const [down, up] of [[6, 1], [6, 13], [0, 13], [3, 9]]) { const ys = fanOf(at, at.cols[0].y, down, up); assert.ok(ys.at(-1) + ch <= H + .6, `${where}: ${down} y ${up} llega a ${ys.at(-1) + ch}`); assert.ok(up < 2 || ys.at(-1) - ys.at(-2) > ch * (up > 9 ? .11 : .18), `${where}: ${down} y ${up}`); }
  }
});

// ── El solitario del día ─────────────────────────────────────────────────

const daily = (day) => { const { level, seed, facts } = dealOf(day); return new Game({ mode: 'libre', level, seed, par: facts.par, dare: pickDare(facts, { mode: 'libre', level, turn: day }), day }); };
const TODAY = 20814; // 27 de diciembre de 2026
const DAY_KEY = 'carioca.partida.solitario-dia';

test('el del día: uno por fecha, siempre el mismo, un día Fácil y otro Normal, sin repetirse en más de un año', () => {
  assert.deepEqual([dateOf(TODAY), dateOf(TODAY, 'week'), dateOf(TODAY, 'short')], ['domingo 27 de diciembre', 'domingo 27', '27 dic']);
  // Escritos aquí a propósito: si cambian, dos equipos con versiones distintas verían otro reparto en la misma fecha
  assert.deepEqual([TODAY, TODAY + 1, TODAY + 200].map((d) => [dealOf(d).level, dealOf(d).seed]), [['facil', 400029], ['normal', 500071], ['facil', 400504]]);
  const year = Array.from({ length: 400 }, (_, i) => dealOf(TODAY + i));
  assert.equal(new Set(year.map((x) => x.seed)).size, 400);
  year.forEach((x, i) => assert.equal(x.level, i % 2 ? 'normal' : 'facil'));
  const usual = new Set(['facil', 'normal'].flatMap((level) => parse(level).map(([seed]) => seed)));
  assert.ok(year.every((x) => !usual.has(x.seed)), 'no es uno de los de siempre');
});

test('todos los del día tienen solución', () => {
  for (const level of Object.keys(DAILY)) assert.equal(DAILY[level].split(' ').length, 200);
  for (let i = 0; i < 400; i += 8) for (const k of [0, 1]) { const game = daily(TODAY + i + k); playOut(game); assert.ok(isWon(game.state), `${TODAY + i + k}`); }
});

test('el día es el que marca el equipo: a cualquier hora, en cualquier lugar y con cambio de hora', () => {
  const old = process.env.TZ;
  try {
    for (const zone of ['America/Santiago', 'Pacific/Auckland', 'UTC', 'Pacific/Honolulu', 'Europe/Madrid']) {
      process.env.TZ = zone;
      for (const [y, m, d] of [[2026, 11, 27], [2027, 3, 3], [2027, 3, 4], [2027, 8, 4], [2027, 8, 5], [2027, 2, 28], [2027, 9, 31], [2028, 1, 29]]) {
        const day = dayOf(new Date(y, m, d, 12));
        for (const [h, min] of [[1, 30], [3, 0], [23, 59]]) assert.equal(dayOf(new Date(y, m, d, h, min)), day, `${zone} ${d}/${m + 1} ${h}:${min}`);
        assert.equal(dayOf(new Date(y, m, d + 1, 12)), day + 1, `${zone}: el siguiente es uno más`);
      }
      assert.equal(dayOf(new Date(2026, 11, 27, 9)), TODAY);
    }
  } finally { if (old === undefined) delete process.env.TZ; else process.env.TZ = old; }
});

test('los días seguidos: hoy puede faltar todavía, y faltar un día no baja la mejor racha', () => {
  let days = [];
  assert.deepEqual([runAt(days, TODAY), bestRun(days)], [0, 0]);
  for (const d of [1, 2, 3]) days = addDay(days, TODAY + d);
  assert.deepEqual(days, [[TODAY + 1, 3]]);
  assert.deepEqual([3, 4, 5].map((d) => runAt(days, TODAY + d)), [3, 3, 0]);
  assert.equal(runAt(days, TODAY + 2), 2, 'a la fecha de ese día');
  days = addDay(addDay(days, TODAY + 5), TODAY + 5);
  assert.deepEqual([runAt(days, TODAY + 5), bestRun(days)], [1, 3]);
  assert.deepEqual(addDay(days, TODAY + 4), [[TODAY + 1, 5]], 'terminar el de ayer une los dos tramos');
  assert.ok(hasDay(days, TODAY + 1) && !hasDay(days, TODAY + 4) && !hasDay(days, TODAY));
});

test('entre dos equipos los días se juntan sin contarse dos veces, y lo dañado no entra', () => {
  const a = [[TODAY, 2], [TODAY + 6, 1]], b = [[TODAY + 1, 3], [TODAY + 5, 1]];
  for (const both of [joinDays(a, b), joinDays(b, a)]) assert.deepEqual(both, [[TODAY, 4], [TODAY + 5, 2]]);
  assert.deepEqual(joinDays(a, a), a);
  assert.deepEqual(cleanDays([[TODAY, 1], null, [3, 4], ['x', 1], [TODAY, 0], [TODAY, 1e9], [TODAY + 1, 1.5], {}]), [[TODAY, 1]]);
  for (const bad of [null, 'x', 5, {}]) assert.deepEqual(cleanDays(bad), []);
});

test('ganarlo suma el día una vez, cuenta como uno más, y los avances de antes siguen igual', () => {
  const before = cleanSolo(won(null, 'a'));
  delete before.days; // como lo guardaba la 1.90
  let s = won(before, 'a', { day: TODAY });
  assert.deepEqual([s.days, readSolo(s).won], [[[TODAY, 1]], 2]);
  s = won(won(s, 'b', { day: TODAY }), 'a');
  assert.deepEqual(s.days, [[TODAY, 1]]);
  const lost = { ...s }; delete lost.days;
  for (const both of [joinSolo(s, lost), joinSolo(lost, s)]) assert.deepEqual(both.days, s.days, 'un equipo sin actualizar no los borra');
  assert.deepEqual(cleanSolo(JSON.parse(JSON.stringify(s))), s);
});

test('el del día es de cada persona: los demás no ven si lo resolvió', () => {
  const lines = (solo) => describeProgress({ 'carioca.solitario': solo }).lines, other = won(null, 'a');
  assert.deepEqual(lines(won(null, 'a', { day: TODAY })), lines(null));
  assert.deepEqual(lines(won(won(other, 'a', { day: TODAY }), 'a', { day: TODAY + 1 })), lines(other));
});

test('la partida del día se guarda con su fecha, y entre dos equipos queda la del día más nuevo', () => {
  const save = (day, made) => { const g = daily(day), { moves } = solve(g.state, g.take); for (const m of moves.slice(0, made)) g.play(m); return JSON.parse(JSON.stringify(g)); };
  const old = save(TODAY - 1, 9), now = save(TODAY, 2), more = save(TODAY, 5), usual = JSON.parse(JSON.stringify(make('libre', 'facil')));
  assert.deepEqual([openGame(now).day, openGame(now).made, openGame({ ...now, day: 'x' })?.day ?? null, 'day' in usual], [TODAY, 2, null, false]);
  assert.deepEqual(cleanProgress({ [DAY_KEY]: now }), { [DAY_KEY]: now });
  assert.deepEqual(cleanProgress({ [DAY_KEY]: usual }), {}, 'sin fecha no es la del día');
  assert.ok(hasPlayed({ [DAY_KEY]: now }));
  const sums = sumsOf({ [DAY_KEY]: save(TODAY - 2, 1) }), join = (a, b) => mergeProgress({ [DAY_KEY]: a }, { [DAY_KEY]: b }, sums)[DAY_KEY];
  for (const [a, b, stays] of [[old, now, now], [now, old, now], [now, more, more], [more, now, more]]) assert.deepEqual(join(a, b), stays);
});

test('Luisa: frases cortas, distintas entre sí y de las demás voces, y todas grabadas', () => {
  const lines = OCCASIONS.flatMap(linesOf);
  assert.equal(new Set(lines.map((x) => x.text)).size, lines.length);
  assert.equal(new Set(lines.map((x) => x.file)).size, lines.length);
  for (const { text, file } of lines) { assert.ok(text.length <= 46, text); assert.ok(existsSync(file), file); }
  const others = ['js/audio/voice.js', 'js/modes/parejas/voice.js', 'js/modes/online/voice.js'].map((f) => readFileSync(f, 'utf8')).join();
  for (const { text } of lines) assert.ok(!others.includes(`'${text}'`), text);
  assert.deepEqual(['0:00', '1:05', '61:01'].map((_, i) => clock([0, 65000, 3661000][i])), ['0:00', '1:05', '1:01:01']);
});
