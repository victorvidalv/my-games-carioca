// El tour: calendario, puntos, tabla, historial de los rivales, guardado, logros y lo que dicen antes de cada fecha.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DATES, ME, POINTS, SEATS, createLeague, dateOf, isOver, placeOf, restoreLeague, rivalsOf, settle, standings, tablesOf, tierOf } from '../js/engine/league.js';
import { Game } from '../js/engine/game.js';
import { FULL_GAME, GAME_ROUNDS } from '../js/engine/rules.js';
import { createRng } from '../js/engine/rng.js';
import { LEVELS } from '../js/ai/levels.js';
import { rosterOf } from '../js/people/characters.js';
import { MODE, describe, newLeague, readSaved } from '../js/modes/tour/save.js';
import { addDate, cleanFeats, countLeague, featStars, leagueGains, listLeague } from '../js/rewards/feats.js';
import { CITIES } from '../js/tessa/cities.js';
import { PREVIEWS, facts, remarks } from '../js/talk/preview.js';
import { leagueEndLines, leagueRoundLines, tourEndLines, travelLines } from '../js/audio/voice.js';

const LEVEL_IDS = Object.keys(LEVELS), ids = rosterOf(MODE), copy = (x) => JSON.parse(JSON.stringify(x));
const ORDERS = [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]];
const start = (seed = 1, level = 'normal', tally) => createLeague({ ids, level, seed, tally });
/** Juega fechas con lo que diga pick(fecha) para la persona y sus rivales. */
function run(l, dates, pick) { while (dates-- && !isOver(l)) l = settle(l, { places: pick(dateOf(l)), marks: [1, 0, -1] }); return l; }
const lucky = (seed) => { const rng = createRng(seed); return () => ORDERS[Math.floor(rng() * 6)]; };
const always = () => [1, 2, 3];

test('quince fechas contra quince parejas distintas, y ningún par de jugadores se repite en todo el tour', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const l = run(start(seed), DATES, lucky(seed)), met = new Set(), pairs = new Set();
    for (let d = 0; d < DATES; d++) {
      const tables = tablesOf(l, d);
      assert.equal(new Set(tables.flat().map((x) => x.id)).size, SEATS, 'en cada fecha juegan todos una vez');
      assert.deepEqual(tables[0].map((x) => x.id).sort(), [ME, ...rivalsOf(l, d)].sort(), 'la mesa de la persona va primero');
      for (const id of rivalsOf(l, d)) met.add(id);
      for (const t of tables) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) pairs.add([t[a].id, t[b].id].sort().join());
    }
    assert.equal(met.size, 2 * DATES);
    assert.equal(pairs.size, DATES * SEATS);
  }
});

test('siempre son ocho rondas, de la más fácil a la más difícil', () => {
  assert.deepEqual(GAME_ROUNDS, ['2t', '1t1e', '2e', '3t', '2t1e', '1t2e', '4t', 'sucia']);
});

test('la tabla suma 3, 1 y 0, y desempata por fechas ganadas y después por puntos de copa', () => {
  const l = run(start(3), DATES, lucky(3));
  for (const n of [0, 1, 7, DATES]) {
    const table = standings(l, n), sum = new Map(l.seats.map((id) => [id, 0]));
    for (let d = 0; d < n; d++) for (const x of tablesOf(l, d).flat()) sum.set(x.id, sum.get(x.id) + POINTS[x.place - 1]);
    assert.equal(table.length, SEATS);
    table.forEach((r, i) => {
      assert.equal(r.points, sum.get(r.id));
      assert.equal(r.points, 3 * r.wins + r.seconds);
      assert.equal(r.form.length, n);
      const above = table[i - 1];
      if (above) assert.ok(above.points > r.points || above.points === r.points && (above.wins > r.wins || above.wins === r.wins && above.mark >= r.mark));
      if (above) assert.ok(above.place <= r.place);
    });
    assert.equal(table.reduce((a, r) => a + r.points, 0), n * 11 * 4);
  }
});

test('un tour clásico: el mismo tour, con las otras mesas en puntos de cartas y a igual puntaje y victorias, antes quien juntó menos', () => {
  const copa = run(start(3), DATES, lucky(3)), l = run(start(3, 'normal', 'clasico'), DATES, lucky(3));
  assert.deepEqual([copa.tally, l.tally], ['copa', 'clasico']);
  const places = (x) => x.dates.map((d) => d.map((t) => t.map(([place]) => place)));
  assert.deepEqual([l.seats, l.tiers, l.order, places(l)], [copa.seats, copa.tiers, copa.order, places(copa)], 'cambia la cuenta, no los rivales ni quién gana');
  for (let d = 0; d < DATES; d++) for (const [a, b, c] of tablesOf(l, d).slice(1)) assert.ok(0 < a.mark && a.mark <= b.mark && b.mark <= c.mark && c.mark < 800, 'gana quien junta menos');
  for (let d = 0; d < DATES; d++) for (const [a, b, c] of tablesOf(copa, d).slice(1)) assert.ok(a.mark >= b.mark && b.mark >= c.mark);
  const table = standings(l);
  let ties = 0;
  table.forEach((r, i) => { const up = table[i - 1]; if (up && up.points === r.points && up.wins === r.wins) { ties++; assert.ok(up.mark <= r.mark); } });
  assert.ok(ties > 0);
});

test('los tours empezados antes de poder elegir el puntaje siguen de copa, igual que siempre', () => {
  const old = copy(run(start(7), 6, lucky(7)));
  delete old.tally; // así se guardaban
  const back = restoreLeague(old, ids, LEVEL_IDS), now = run(start(7), 6, lucky(7));
  assert.ok(back);
  assert.deepEqual(standings(back), standings(now));
  assert.deepEqual(run(back, 9, lucky(8)).dates, run(now, 9, lucky(8)).dates);
  assert.equal(restoreLeague({ ...old, tally: 'otro' }, ids, LEVEL_IDS), null);
});

test('lo que la persona hace en la mesa queda tal cual en la tabla, también si empatan', () => {
  let l = start(5);
  const [a, b] = rivalsOf(l);
  l = settle(l, { places: [2, 3, 1], marks: [1, -2, 4] });
  assert.deepEqual(tablesOf(l, 0)[0], [{ id: b, place: 1, mark: 4, points: 3 }, { id: ME, place: 2, mark: 1, points: 1 }, { id: a, place: 3, mark: -2, points: 0 }]);
  l = settle(l, { places: [1, 1, 3], marks: [2, 2, 0] });
  assert.deepEqual(standings(l).find((r) => r.id === ME).form, [2, 1]);
  assert.equal(standings(l).find((r) => r.id === ME).points, 4);
});

test('los rivales juegan su propio tour: la fuerza se sortea al empezar y no depende de cómo le vaya a la persona', () => {
  for (const level of LEVEL_IDS) {
    const a = run(start(9, level), DATES, always), b = run(start(9, level), DATES, () => [3, 1, 2]);
    assert.deepEqual([a.tiers, a.order], [b.tiers, b.order]);
    for (let d = 0; d < DATES; d++) assert.deepEqual(tablesOf(a, d).slice(1), tablesOf(b, d).slice(1), 'las otras diez mesas salen igual');
  }
  const l = start(9);
  assert.deepEqual([4, 10], ['favorito', 'debil'].map((t) => ids.filter((id) => tierOf(l, id) === t).length));
});

test('los favoritos se enfrentan repartidos, y el más fuerte en la última fecha', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const l = start(seed), when = l.order.map((id) => Array.from({ length: DATES }, (_, d) => d).find((d) => rivalsOf(l, d).includes(id)));
    assert.equal(when[0], DATES - 1);
    assert.ok(when.every((d) => d > 0));
    assert.equal(new Set(when).size, 4);
  }
});

test('el ritmo de los de arriba: en Fácil, cerca de 13, 11 y 10 fechas ganadas, y menos en los niveles en que ganar cuesta más', () => {
  const pace = Object.fromEntries(LEVEL_IDS.map((level) => {
    const N = 250, sum = [0, 0, 0];
    for (let seed = 1; seed <= N; seed++) { const rng = createRng(seed + 77), l = run(start(seed, level), DATES, () => (rng() < .5 ? [1, 2, 3] : rng() < .5 ? [2, 1, 3] : [3, 1, 2])); standings(l).filter((r) => r.id !== ME).slice(0, 3).forEach((r, i) => { sum[i] += r.wins / N; }); }
    return [level, sum];
  }));
  [13, 11, 10].forEach((n, i) => assert.ok(Math.abs(pace.facil[i] - n) < .9, `${i + 1}º: ${pace.facil[i].toFixed(1)}`));
  LEVEL_IDS.slice(1).forEach((level, i) => assert.ok(pace[level][0] < pace[LEVEL_IDS[i]][0], level));
});

test('quien ganó el tour anterior parte el siguiente como favorito', () => {
  const l = run(start(2), DATES, () => [3, 1, 2]), champion = standings(l)[0].id;
  assert.notEqual(champion, ME);
  for (let seed = 1; seed < 30; seed++) assert.equal(tierOf(newLeague({ level: 'facil' }, l, seed), champion), 'favorito');
  assert.equal(newLeague({ level: 'facil' }, run(start(2), 3, always), 5).level, 'facil'); // una a medias no tiene campeón
});

test('se guarda y se sigue en cualquier fecha, y continúa igual que si no se hubiera cerrado', () => {
  let a = start(12), b = start(12);
  const pick = lucky(4), again = lucky(4);
  for (let d = 0; d < DATES; d++) {
    a = run(a, 1, pick);
    b = run(restoreLeague(copy(b), ids, LEVEL_IDS), 1, again);
    assert.deepEqual(copy(a), copy(b));
  }
  assert.ok(isOver(a));
  assert.throws(() => settle(a, { places: [1, 2, 3], marks: [0, 0, 0] }));
  assert.ok(JSON.stringify(a).length < 12000, 'cabe holgada en el equipo');
});

test('un tour guardado dañado no se abre a medias', () => {
  const good = copy(run(start(6), 4, lucky(6)));
  assert.ok(restoreLeague(good, ids, LEVEL_IDS));
  const broken = [null, 7, 'x', [], {}, { ...good, version: 9 }, { ...good, level: 'otro' }, { ...good, rng: null }, { ...good, seats: good.seats.slice(1) }, { ...good, seats: good.seats.map(() => ME) }, { ...good, seats: good.seats.map((id, i) => (i ? id : 'nadie')) },
    { ...good, tiers: null }, { ...good, order: [] }, { ...good, dates: null }, { ...good, dates: [[]] }, { ...good, dates: good.dates.map((d) => d.map(() => [[4, 0], [1, 0], [2, 0]])) }, { ...good, dates: Array(16).fill(good.dates[0]) }];
  for (const bad of broken) { assert.equal(restoreLeague(bad, ids, LEVEL_IDS), null); assert.equal(readSaved({ league: bad }), null); }
});

/** Una partida de la fecha que toca, a medio jugar. */
const match = (l, more = {}) => Game.create({ players: [{ name: 'Ana', character: 'risa' }, ...rivalsOf(l).map((character) => ({ name: character, character, cpu: true, level: 'normal' }))], rounds: [...GAME_ROUNDS], scoring: MODE, seed: 4, ...more });

test('al volver se sigue la partida de la fecha; si la guardada no corresponde, la fecha parte de nuevo y el tour no se pierde', () => {
  const l = run(start(8), 5, lucky(8)), game = match(l), saved = readSaved(copy({ league: l, state: game.state, ui: { sort: 1 } }));
  assert.equal(saved.game.state.players.length, 3);
  assert.deepEqual(saved.ui, { sort: 1 });
  const d = describe(saved);
  assert.deepEqual([d.where, d.round, d.played, d.over], ['Fecha 6 de 15, El Cairo', 1, 5, false]);
  assert.deepEqual(d.rivals.map((r) => r.character), rivalsOf(l));
  for (const state of [undefined, null, {}, match(start(8)).state]) {
    const back = readSaved({ league: l, state, ui: {} });
    assert.equal(back.game, null);
    assert.equal(back.ui, undefined);
    assert.equal(describe(back).where, 'Fecha 6 de 15, El Cairo');
  }
  const over = readSaved({ league: run(start(8), DATES, lucky(8)) });
  assert.equal(over.game, null);
  assert.deepEqual([describe(over).where, describe(over).over, describe(over).rivals], ['Tour terminado', true, []]);
});

const INVERTED = ['sucia', '4t', '3e', '1t2e', '2t1e']; // las rondas de la copa invertida, que se jugó hasta la 1.52
test('una copa invertida o una partida de 9 o 10 rondas guardada antes se termina con las rondas que tenía', () => {
  const seat = (character) => ({ name: character, character, cpu: true, level: 'facil' });
  for (const [scoring, rounds] of [['invertido', INVERTED], ['clasica', FULL_GAME.filter((id) => id !== 'real')], ['clasica', FULL_GAME], ['torneo', FULL_GAME]]) {
    const game = Game.restore(copy(Game.create({ players: [{ name: 'Ana' }, seat('ruby')], rounds: [...rounds], scoring, seed: 3 }).state));
    assert.deepEqual(game.state.rounds, rounds);
  }
  assert.equal(readSaved({ state: Game.create({ players: [{ name: 'Ana' }, seat('ruby')], rounds: [...INVERTED], scoring: MODE, seed: 3 }).state }), null, 'no es un tour: la abre la mesa de siempre');
});

const none = cleanFeats(null, {});
const done = (f) => listLeague(f).filter((x) => x.done).map((x) => x.id);

test('los logros cuentan lo que de verdad pasó, no bajan nunca y cada uno da una estrella', () => {
  assert.deepEqual(listLeague(none).map((x) => [x.id, x.have, x.goal]), [['termina', 0, 15], ['podio', 0, 1], ['racha', 0, 5], ['campeon', 0, 1], ['coronas', 0, 4]]);
  let f = addDate(none, 'facil', [1, 1, 1, 1]);
  assert.deepEqual([f.league.streak, f.league.dates, done(f)], [4, 4, []]);
  f = addDate(f, 'facil', [1, 1, 1, 1, 2]);
  assert.equal(f.league.streak, 4);
  f = addDate(f, 'facil', [2]); // otro tour: lo que ya se llevaba no baja
  assert.deepEqual([f.league.streak, f.league.dates], [4, 5]);
  assert.deepEqual(done(addDate(f, 'facil', [2, 1, 1, 1, 1, 1])), ['racha']);
  const form = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3];
  assert.deepEqual(done(addDate(none, 'facil', form, 4)), ['termina']);
  assert.deepEqual(done(addDate(none, 'facil', form, 3)), ['termina', 'podio']);
  let all = none;
  LEVEL_IDS.forEach((l, i) => { const before = all; all = addDate(all, l, form, 1); assert.deepEqual(leagueGains(before, all).find((x) => x.id === 'coronas').lit, [i]); });
  assert.deepEqual(done(all), ['termina', 'podio', 'campeon', 'coronas']);
  all = addDate(addDate(all, 'facil', form, 20), 'facil', [1, 1, 1, 1, 1]);
  assert.equal(countLeague(all), 5);
  assert.equal(featStars(all), 5);
});

test('lo ganado en el Torneo antes del tour se conserva, y lo guardado que no sirve parte de cero', () => {
  const old = { wins: { facil: 5 }, pure: {}, sweeps: 1, before: 0 }, f = cleanFeats(old, {});
  assert.equal(featStars(f), 2);
  assert.deepEqual(f.league, none.league);
  assert.deepEqual(cleanFeats(copy(f), {}), f);
  for (const league of [null, 7, { dates: -1, streak: 'x', best: null }, { dates: 99 }]) assert.ok(cleanFeats({ ...old, league }, {}).league.dates <= DATES);
});

test('lo que dicen antes de cada fecha es cierto, corto y no se repite en todo el tour', () => {
  const all = PREVIEWS.flatMap((x) => x.lines);
  assert.equal(new Set(all).size, all.length);
  for (const t of all) assert.ok(t.length <= 40, `${t}: ${t.length}`);
  const seen = new Set();
  for (let seed = 1; seed <= 120; seed++) {
    const l = run(start(seed, LEVEL_IDS[seed % 4]), DATES - 1, seed % 5 ? lucky(seed) : always), said = [];
    for (let d = 0; d < DATES; d++) {
      const at = { ...l, dates: l.dates.slice(0, d) }, now = remarks(at, seed % 2 ? 'Ana' : 'Tú');
      assert.deepEqual(now.map((x) => x.id), rivalsOf(l, d));
      assert.deepEqual(remarks(at, seed % 2 ? 'Ana' : 'Tú'), now, 'al volver dicen lo mismo');
      for (const { id, scene, line, text } of now) {
        assert.ok(text, `fecha ${d + 1}: sin nada que decir`);
        assert.ok(!/[{}]|undefined|null/.test(text), text);
        if (seed % 2 === 0) assert.ok(!line.includes('{tu}'));
        said.push(line); seen.add(scene);
        const f = facts(at, id), table = standings(at), r = table.find((x) => x.id === id), me = table.find((x) => x.id === ME), only = (re, ok) => { if (re.test(line)) assert.ok(ok, `${text} (fecha ${d + 1}, ${r.place}º con ${r.points}, tú ${me.place}º con ${me.points})`); };
        only(/última fecha|quince (fechas para llegar|ciudades)|el tour termin|hasta aquí para ganar|termina el tour|mi mejor partida|descansar|una más y el tour/i, d === DATES - 1);
        only(/voy en (la punta|primer lugar)|voy primero|quiero seguir primero|es mía$/i, r.place === 1);
        only(/vas primero|vas en (la punta|primer lugar)/i, me.place === 1);
        only(/mismos puntos|vamos iguales|empatados/i, r.points === me.points);
        only(/si gano hoy, te alcanzo/i, r.points + 3 >= me.points + 1 && r.points < me.points);
        only(/si ganas hoy, me alcanzas/i, me.points + 3 >= r.points + 1 && me.points < r.points);
        only(/llevo \{n\} seguidas|gané \{n\} seguidas/i, f.run >= 3 && r.form.slice(-f.run).every((p) => p === 1));
        only(/llevas \{n\} seguidas|ganaste \{n\}|tus \{n\}/i, f.meRun >= 3 && me.form.slice(-f.meRun).every((p) => p === 1));
        only(/sin ganar|no gano|no he ganado/i, f.dry >= 4 && r.form.slice(-f.dry).every((p) => p > 1));
        only(/vengo de ganar y|gané (la otra|una y)/i, r.form.at(-1) === 1);
        only(/qued(ar|é) al final|perdí la otra/i, r.form.at(-1) === 3);
        only(/desde aquí solo|voy (muy )?atrás|de los últimos/i, r.place > 20);
      }
    }
    assert.equal(new Set(said).size, said.length, 'ninguna se repite');
  }
  assert.ok(seen.size >= PREVIEWS.length - 1, `salieron ${seen.size} de ${PREVIEWS.length} situaciones`);
  const first = (seed) => remarks(start(seed), 'Ana').map((x) => x.line).join();
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map(first)).size > 2, 'cada tour parte distinto');
});

test('la voz no se equivoca de ronda en ninguna fecha, ni en una guardada con las rondas de la 1.53, ni ofrece revancha', () => {
  const words = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava'];
  for (let d = 0; d < DATES; d++) for (const order of [GAME_ROUNDS, GAME_ROUNDS.toReversed()]) order.forEach((id, i, all) => {
    const lines = leagueRoundLines(id, i + 1, all.length, d + 1);
    if (order === GAME_ROUNDS) assert.ok(lines.length, `fecha ${d + 1}, ${id}`);
    for (const { text } of lines) {
      const t = text.toLowerCase();
      words.forEach((w, k) => { if (t.includes(`${w} ronda`)) assert.equal(k, i, text); });
      if (/comenzamos|partimos|empezar/.test(t)) assert.equal(i, 0, text);
      if (/penúltima|casi terminamos/.test(t)) assert.equal(i, 6, text);
      if (/ronda final|la última y|copa/.test(t)) assert.fail(text);
      if (/última ronda/.test(t)) assert.equal(i, 7, text);
      if (/comienza el tour/.test(t)) assert.equal(d, 0, text);
      if (/nueva ciudad/.test(t)) assert.ok(d > 0, text);
      if (/última fecha/.test(t)) assert.equal(d, DATES - 1, text);
      assert.doesNotMatch(t, /al revés|invertida/);
      if (i === 0 || i === 7) assert.ok(t.includes(id === '2t' ? 'dos tríos' : 'escala sucia'), text);
      if (/mitad/.test(t)) assert.ok(i === 3 || i === 4, text);
    }
  });
  const all = [...[1, 2, 3].flatMap((p) => leagueEndLines(p)), ...leagueEndLines(1, true), ...[1, 2, 3, 4, 33].flatMap((p) => tourEndLines(p)), ...CITIES.flatMap((c) => [...travelLines(c.id, false), ...travelLines(c.id, true)])];
  for (const x of all) { assert.ok(x.text && existsSync(x.file), x.file); assert.doesNotMatch(x.text, /revancha|copa/i); }
  for (const { id, name } of CITIES) {
    assert.equal(travelLines(id, false)[0].text, `Próxima parada: ${name}.`);
    assert.match(travelLines(id, true)[0].text, id === 'rio-de-janeiro' ? /^Última parada: Río de Janeiro\.$/ : /^¡Última parada del tour!$/);
  }
});
