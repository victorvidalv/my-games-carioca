// El diario de lo que se juega: cómo se anota en el equipo (js/save/journal.js y record.js), cómo llega al servicio y qué se puede leer después (server/progress/journal.js y study.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { addNote, cleanJournal, kitOf, leaveGames, logGame, MOST, pending, sent, tableFacts } from '../js/save/journal.js';
import { legOf, openSave } from '../js/save/saves.js';
import { GAME_KEYS, KEYS } from '../js/save/parts.js';
import { HERE, loadJournal, saveJournal, saveSettings } from '../js/save/storage.js';
import { openDatabase } from '../server/database.js';
import { Owners } from '../server/progress/owners.js';
import { Journal } from '../server/progress/journal.js';
import { readGames, readNotes, study, studyAll } from '../server/progress/study.js';
import { readFileSync } from 'node:fs';

const MIN = 60000, H = 60 * MIN, T = Date.UTC(2026, 11, 20, 23, 0); // domingo 20, las 20:00 en Chile
const game = (id, mode = 'clasica', more) => ({ id, mode, v: '1.91', kit: 'iPad', tz: -180, ...more });
const facts = (round, more) => ({ tally: 'clasico', level: 'normal', round, rounds: 8, with: ['ruby'], points: Array.from({ length: round - 1 }, () => [0, 25]), ...more });

test('una partida es una sola fila, con sus ratos: se sigue, se termina y no se vuelve a abrir', () => {
  let j = logGame(null, game('AAAA0001'), facts(1), T, 5 * MIN);
  j = logGame(j, game('AAAA0001'), facts(2), T + 6 * MIN, 5 * MIN);
  j = logGame(j, game('AAAA0001'), facts(4), T + 26 * H, 10 * MIN);
  assert.equal(j.games.length, 1);
  assert.deepEqual(j.games[0].spells, [[(T - 5 * MIN) / 1000, (T + 6 * MIN) / 1000, 10 * MIN], [(T + 26 * H - 10 * MIN) / 1000, (T + 26 * H) / 1000, 10 * MIN]]);
  j = logGame(j, game('AAAA0001'), { ...facts(8), end: 'won', place: 1 }, T + 27 * H, MIN);
  assert.deepEqual([j.games[0].end, j.games[0].place, j.games[0].round], ['won', 1, 8]);
  assert.deepEqual(logGame(j, game('AAAA0001'), facts(8), T + 28 * H, MIN), j);
  // Otra en el mismo modo deja atrás la que estaba a medias, y no toca las demás.
  j = logGame(logGame(j, game('AAAA0002'), facts(3), T, MIN), game('BBBB0001', 'torneo'), facts(1), T, MIN);
  assert.deepEqual(leaveGames(j, 'clasica', 'CCCC').games.map((x) => x.end), ['won', 'left', undefined]);
  j = logGame(j, game('DIA', 'clasica', { slot: 'dia' }), facts(1), T, MIN);
  assert.deepEqual([leaveGames(j, 'clasica').games.at(-1).end, leaveGames(j, 'clasica', null, 'dia').games.map((x) => x.end)], [undefined, ['won', undefined, undefined, 'left']], 'un modo puede guardar dos a la vez');
  j.games.pop();
  assert.deepEqual(leaveGames(j, 'clasica', 'AAAA0002').games.map((x) => x.end), ['won', undefined, undefined]);
});

test('lo enviado se borra del equipo, salvo lo que se puede seguir y lo que cambió mientras viajaba', () => {
  let j = logGame(logGame(null, game('A'), { ...facts(8), end: 'lost' }, T, MIN), game('B', 'torneo'), facts(2), T, MIN);
  j = addNote(j, { kind: 'letter', what: 'lisboa', tz: -180 }, T);
  const batch = pending(j), later = logGame(j, game('B', 'torneo'), facts(3), T + MIN, MIN), now = sent(later, batch);
  assert.deepEqual([now.games.map((x) => [x.id, x.ok]), now.notes], [[['B', undefined]], []]);
  const done = sent(now, pending(now));
  assert.deepEqual([done.games[0].ok, pending(done)], [true, null]);
  assert.equal(pending(logGame(done, game('B', 'torneo'), facts(3), T + 2 * MIN, MIN)).games[0].ok, undefined);
  assert.deepEqual(cleanJournal({ games: [null, 3, { n: 1 }], notes: 'x', n: -4 }), { n: 0, games: [], notes: [] });
});

test('meses sin conexión no llenan el equipo: hay un tope, se va lo más antiguo y queda dicho cuánto fue', () => {
  let j = logGame(null, game('MEDIAS', 'invertido'), facts(2), T, MIN);
  const points = Array.from({ length: 8 }, () => [0, 105, 87, 120]);
  for (let i = 0; i < 1000; i++) j = logGame(j, game(`A${i}`), { ...facts(8, { points, with: ['ruby', 'charlie', 'grace'] }), end: 'won', place: 1 }, T + i * 8 * H, 25 * MIN);
  assert.ok(JSON.stringify(j).length <= MOST + 300, String(JSON.stringify(j).length));
  assert.ok(j.games.length > 250, `caben ${j.games.length}`);
  assert.deepEqual([j.games[0].id, j.games.at(-1).id], ['MEDIAS', 'A999']);
  assert.equal(Number(j.notes.find((x) => x.kind === 'lost').what), 1001 - j.games.length);
});

test('si falta espacio, el diario se suelta para que quepa el avance; y no viaja con él', () => {
  const data = new Map(), size = () => [...data.values()].join('').length;
  globalThis.localStorage = { getItem: (k) => data.get(k) ?? null, removeItem: (k) => data.delete(k), setItem: (k, v) => { const old = data.get(k) ?? ''; if (size() - old.length + v.length > 5000) throw new Error('lleno'); data.set(k, v); } };
  saveJournal({ n: 1, games: [], notes: [{ n: 1, what: 'x'.repeat(4000) }] });
  saveSettings({ name: 'y'.repeat(3000) });
  assert.deepEqual([loadJournal(), data.get('carioca.ajustes').length > 3000], [null, true]);
  saveJournal({ n: 1, games: [], notes: [{ n: 1, what: 'x'.repeat(4000) }] });
  assert.equal(data.get('carioca.ajustes').length > 3000, true, 'el diario no le quita el lugar a nadie');
  assert.deepEqual([HERE.includes('carioca.diario'), KEYS.includes('carioca.diario')], [true, false]);
});

test('de cada partida guardada en versiones anteriores se sabe qué anotar', () => {
  let seen = 0;
  for (const v of ['1.49', '1.55', '1.72', '1.86']) {
    const all = JSON.parse(readFileSync(`tests/avances/${v}.json`, 'utf8'));
    for (const [key, mode] of Object.entries(GAME_KEYS)) {
      const save = all[key] && openSave(mode, all[key]);
      if (!save) continue;
      seen++;
      const { run, step } = legOf(save);
      if (save.league || save.tournament) { assert.match(run, /^\w{1,10}$/); assert.ok(step >= 1); } else assert.equal(run, undefined);
      if (save.game) { const x = tableFacts(save.game.state); assert.ok(x.round >= 1 && x.with.length && x.with.every((id) => typeof id === 'string'), v); }
    }
  }
  assert.ok(seen > 8, String(seen));
});

test('el equipo se reconoce a grandes rasgos', () => {
  assert.deepEqual([{ userAgent: 'Macintosh', maxTouchPoints: 5 }, { userAgent: 'Macintosh', maxTouchPoints: 0 }, { userAgent: 'iPhone OS' }, { userAgent: 'Linux; Android 14' }, {}].map(kitOf), ['iPad', 'Mac', 'iPhone', 'Android', 'otro']);
});

test('el servicio guarda ordenado, sin repetir, y pasa por alto lo que no se entiende', () => {
  const db = openDatabase(':memory:'), owners = new Owners(db), journal = new Journal(db, () => T + 100 * H), { id } = owners.add('AAAA1111');
  let ipad = logGame(null, game('A', 'invertido', { late: true }), facts(3, { run: 'x1', step: 4 }), T, 20 * MIN);
  journal.write(id, { device: 'IPAD', ...pending(ipad) });
  // La misma sigue en el teléfono, y ahí se gana. El iPad la da por dejada cuando empieza otra.
  const phone = logGame(null, game('A', 'invertido', { kit: 'iPhone' }), { ...facts(8, { run: 'x1', step: 4 }), end: 'won', place: 1 }, T + 2 * H, 10 * MIN);
  ipad = logGame(leaveGames(ipad, 'invertido'), game('B', 'invertido'), facts(2, { run: 'x1', step: 5 }), T + 5 * H, 5 * MIN);
  ipad = addNote(ipad, { kind: 'visit', what: 'play', tz: -180 }, T);
  for (let i = 0; i < 2; i++) { journal.write(id, { device: 'IPAD', ...pending(ipad) }); journal.write(id, { device: 'FONO', ...pending(phone) }); }
  for (const bad of [null, 7, { n: 9 }, { ...ipad.games[0], n: 9, spells: [[1, 0, 5]] }, { ...ipad.games[0], n: 9, mode: "x'; DROP" }]) assert.equal(journal.write(id, { device: 'IPAD', games: [bad], notes: [bad] }), true);
  assert.deepEqual([journal.write(id, { device: 'con espacio' }), db.prepare('SELECT count(*) n FROM games').get().n, db.prepare('SELECT count(*) n FROM spells').get().n], [false, 3, 3]);
  const games = readGames(db);
  assert.deepEqual(games.map((x) => [x.id, x.result, x.time / MIN, !!x.late]), [['A', 'won', 30, true], ['B', null, 5, false]]);

  const [x] = studyAll(db);
  assert.deepEqual([x.owner, x.games, x.won, x.left, x.open, x.time / MIN, x.typical], [id, 2, 1, 0, 1, 35, null]);
  assert.deepEqual([x.when.days, x.when.sittings, x.when.parts, x.when.week], [2, 3, { noche: 30 * MIN, madrugada: 5 * MIN }, { domingo: 30 * MIN, lunes: 5 * MIN }], 'con la hora de quien jugaba');
  assert.deepEqual([x.legs, x.notes.visits, Object.keys(x.levels)], [{ 'invertido 5': 1 }, { play: 1 }, ['invertido normal clasico']]);
  assert.deepEqual(x.rounds.slice(0, 2), [{ round: 1, played: 2, closed: 2, points: 0 }, { round: 2, played: 1, closed: 1, points: 0 }]);
  assert.deepEqual(study([], []).modes, {});
  journal.forget(id); owners.remove(id);
  assert.deepEqual([readGames(db), readNotes(db), db.prepare('SELECT count(*) n FROM spells').get().n], [[], [], 0]);
});
