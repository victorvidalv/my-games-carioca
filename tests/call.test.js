// La llamada de Tessa: que se turnen las ciudades, que nada se repita antes de tiempo y que toda partida termine con una despedida, y con una sola.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PAIRS } from '../js/engine/names.js';
import { VOICES } from '../js/people/voices/index.js';
import { isVisitor } from '../js/people/characters.js';
import { cleanStars } from '../js/rewards/stars.js';
import { ROAD } from '../js/rewards/unlocks.js';
import { PARTS } from '../js/save/parts.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { Call, CALL_LINES, cleanCall, isCalling, joinCalls, nextTrip, REST, STEPS } from '../js/tessa/call.js';
import { CALL_DAY, CITIES, ENDS, ROUTE, SPOKEN, TRIPS } from '../js/tessa/trips.js';
import { BEST, CALL_CAST, callScenes, LEVEL, newCall, pickFoes } from '../js/modes/parejas/far.js';
import { pairTalk } from '../js/modes/parejas/talk/index.js';

const HOUR = 36e5, CALLS = Date.UTC(2027, 0, 3) / 864e5 + CALL_DAY; // en enero, Chile va tres horas atrás
const at = (days, hour, minute = 0) => (CALLS + days) * 24 * HOUR + (hour + 3) * HOUR + minute * 6e4;

/** Un equipo con su reloj, su guardado y su partida a medias. */
function phone(clock = at(0, 10), { since = CALLS - 60, started = true } = {}) {
  const box = { ms: clock, saved: null, game: null, visiting: false };
  const open = () => new Call({ load: () => box.saved, save: (x) => { box.saved = JSON.parse(JSON.stringify(x)); }, now: () => box.ms, started: () => started, since: () => since, busy: () => box.visiting, game: () => box.game });
  const it = { box, call: open(), reopen: () => { it.call = open(); } };
  it.accept = () => { it.call.ask(); it.call.begin(['ruby', 'grace']); box.game = { call: it.call.trip.day }; };
  it.finish = () => { it.call.ended(); box.game = null; };
  /** Lo que pasa en el inicio hasta que no queda nada que decir: cuáles avisos salieron. */
  it.home = () => { const out = []; for (let what; (what = it.call.notice) && out.length < 5;) { out.push(what); if (what === 'ask') it.call.ask(); it.call.told(what); } return out; };
  return it;
}

test('cada llamada tiene todo, no se repite y se puede grabar: sin nombres, sin suponer quién juega ni culpar a su conexión', () => {
  assert.equal(new Set(TRIPS.map((t) => t.id)).size, TRIPS.length);
  assert.deepEqual(Object.values(Object.groupBy(TRIPS, (t) => t.city)).map((x) => x.length), ROUTE.map(() => TRIPS.length / ROUTE.length), 'todas las ciudades, por igual');
  for (const t of TRIPS) for (const part of ['invite', ...SPOKEN]) {
    assert.ok(t[part]?.length > 5, `${t.id}: ${part}`);
    assert.ok(t[part].length <= (part === 'invite' ? 120 : 75), `${t.id}, ${part}: ${t[part].length}`);
  }
  const all = [...TRIPS.map((t) => t.invite), ...CALL_LINES.map((x) => x.text)];
  assert.equal(new Set(all).size, all.length);
  assert.equal(new Set(CALL_LINES.map((x) => x.file)).size, CALL_LINES.length);
  for (const text of all) {
    assert.ok(!/\{(?!dia)|juntas|juntos|tranquil[ao]|compañer[ao]|\bl[ao]s dos\b(?! rivales|, por si acaso)|nosotr[ao]s|preparad[ao]|list[ao] para ti/i.test(text), text);
    assert.ok(!/se corta|se cortó|tu (señal|internet|conexión|equipo no)|no te (oigo|escucho)|reconect|fall[aó]/i.test(text), text);
    assert.ok(!/buenos días|buenas (tardes|noches)|hoy cené|nieve|navidad|verano|invierno/i.test(text), text);
  }
  for (const t of TRIPS) { assert.match(t.bye, /(El|próximo) \{dia\}|el \{dia\} te escribo/); assert.match(t.bye, /div[ie]+rt|entreten|reí|bien (que )?lo pasé|lo pasé( muy)? bien|buenísimo/i); }
});

test('las ciudades se turnan y ninguna llamada vuelve antes de tres meses', () => {
  const it = phone(), when = {}, cities = [];
  for (let week = 0; week < 40; week++) {
    it.box.ms = at(week * 7, 12);
    assert.deepEqual(it.home(), ['ask']);
    const { id, city } = it.call.trip;
    if (when[id] !== undefined) assert.ok((week - when[id]) * 7 >= REST, `${id} volvió a las ${week - when[id]} semanas`);
    when[id] = week;
    cities.push(city);
  }
  assert.deepEqual(cities.slice(0, 8), [...ROUTE, ...ROUTE]);
  assert.equal(Object.keys(when).length, TRIPS.length);
  assert.ok(ROUTE.every((c) => { new Intl.DateTimeFormat('es', { timeZone: CITIES[c].zone }); return true; }));
});

test('un grito del final no vuelve antes de tres meses; si no queda ninguno, null, y habla Luisa', () => {
  const it = phone(), heard = {};
  let quiet = 0;
  for (let week = 0; week < 60; week++) for (const how of ['lose', 'lose']) {
    it.box.ms = at(week * 7, 12);
    if (it.call.notice === 'ask') it.accept();
    const line = it.call.shout(how);
    if (!line) { quiet++; continue; }
    if (heard[line.id] !== undefined) assert.ok((week - heard[line.id]) * 7 >= REST, line.id);
    heard[line.id] = week;
  }
  assert.equal(Object.keys(heard).length, Object.keys(ENDS.lose).length);
  assert.ok(quiet > 0);
});

test('invita un día a la semana, de 8:00 a 23:00 de Chile, una vez, sólo a quien ya la conocía y si no está de visita', () => {
  assert.deepEqual([at(0, 7, 59), at(0, 8), at(0, 22, 59), at(0, 23), at(1, 12), at(-1, 12)].map(isCalling), [false, true, true, false, false, false]);
  assert.equal(phone(at(0, 7)).call.notice, null);
  assert.equal(phone(at(0, 10), { started: false }).call.notice, null);
  assert.equal(phone(at(0, 10), { since: CALLS }).call.notice, null, 'recién hoy se la conoció');
  const it = phone();
  assert.equal(it.call.open, null);
  assert.deepEqual(it.home(), ['ask']);
  it.reopen();
  assert.deepEqual([it.home(), it.call.open], [[], 'ask'], 'dijo que no: no insiste, pero está ahí');
  it.box.ms = at(0, 23);
  assert.deepEqual([it.home(), it.call.open], [[], null]);
});

test('todos los caminos terminan con una despedida, y con una sola', () => {
  const walks = {
    'juega y no quiere revancha': (it) => it.finish(),
    'juega la revancha': (it) => { it.finish(); assert.ok(it.call.rematch); it.call.again(); it.box.game = { call: CALLS }; it.finish(); assert.ok(!it.call.rematch, 'una sola'); },
    'se sale de la primera': (it) => { it.call.hangUp(); it.box.game = null; },
    'se sale de la revancha': (it) => { it.finish(); it.call.again(); it.box.game = { call: CALLS }; it.call.hangUp(); it.box.game = null; },
    'se cierra el juego con el podio a la vista': (it) => { it.finish(); it.reopen(); },
    'termina pasadas las 23:00': (it) => { it.box.ms = at(0, 23, 40); it.finish(); },
    'dan las 23:00 con el podio a la vista': (it) => { it.finish(); it.box.ms = at(0, 23); assert.ok(!it.call.rematch); it.call.hangUp(); },
    'quedó a medias y dieron las 23:00 en el inicio': (it) => { it.box.ms = at(0, 23); assert.equal(it.call.open, null); },
    'quedó a medias y se vuelve al otro día': (it) => { it.box.ms = at(1, 9); it.reopen(); assert.ok(it.call.late && !it.call.open); it.call.close(); it.box.game = null; assert.ok(!it.call.late); },
    'la partida guardada se dañó': (it) => { it.box.game = null; it.reopen(); },
  };
  for (const [name, walk] of Object.entries(walks)) {
    const it = phone();
    assert.deepEqual(it.home(), ['ask']);
    it.call.begin(['ruby', 'grace']);
    it.box.game = { call: CALLS };
    assert.deepEqual(it.home(), [], name);
    walk(it);
    assert.deepEqual(it.home(), ['over'], name);
    it.reopen();
    assert.deepEqual([it.home(), it.call.open], [[], null], `${name}: ya no hay más hasta la otra semana`);
    it.box.ms = at(7, 9);
    assert.deepEqual(it.home(), ['ask'], name);
  }
});

test('lo que quedó a medias se puede seguir ese día; después se acaba, y la despedida espera si Tessa está de visita', () => {
  const it = phone();
  it.accept();
  it.box.ms = at(0, 22, 59); it.reopen();
  assert.deepEqual([it.home(), it.call.open, it.call.late], [['back'], 'back', false]);
  it.box.ms = at(4, 12); it.box.visiting = true; it.reopen();
  assert.deepEqual([it.home(), it.call.open], [[], null]);
  it.call.close(); it.box.game = null;
  it.box.ms = at(5, 12); it.box.visiting = false;
  assert.deepEqual(it.home(), ['over']);
  it.box.ms = at(7, 12); it.reopen();
  assert.deepEqual(it.home(), ['ask']);
  assert.equal(it.call.open, 'ask', 'la vieja ya no se ofrece');
});

test('lo guardado se revisa y se junta: manda lo más nuevo, y nadie oye dos veces lo mismo', () => {
  for (const junk of [null, 7, [], { day: 'x' }, { day: 5, step: 9, id: 'cafe' }, { day: 5, step: 1, id: 'nada' }]) assert.equal(cleanCall(junk).day, 0);
  const a = { day: CALLS, step: STEPS.FIRST, id: 'cafe', said: ['hello'], foes: [], seen: { cafe: CALLS }, ends: {} }, b = { ...a, step: STEPS.DONE, said: ['tale'], seen: { tranvia: CALLS - 7 }, ends: { 'gana-mar': CALLS } };
  const both = joinCalls(a, b);
  assert.deepEqual(both, joinCalls(b, a).said.length === 2 ? both : null);
  assert.deepEqual([both.step, both.said.toSorted(), both.seen, both.ends], [STEPS.DONE, ['hello', 'tale'], { cafe: CALLS, tranvia: CALLS - 7 }, { 'gana-mar': CALLS }]);
  assert.equal(joinCalls({ ...a, day: CALLS + 7, id: 'bus' }, b).id, 'bus');
  assert.ok(PARTS['carioca.llamada'] && PARTS['carioca.partida.torneo-llamada']);
});

test('la mesa: Tessa enfrente y con todo, dos rivales conocidos en Difícil, distintos de los de la semana pasada', () => {
  const none = cleanStars({}, PAIRS), foes = pickFoes(none, {}, []), next = pickFoes(none, {}, foes), { players } = newCall({ me: { name: 'Ana', character: 'risa' }, foes, tally: 'clasico' }).state;
  assert.deepEqual(players.map((p) => p.level), [undefined, LEVEL, BEST.level, LEVEL]);
  assert.ok(isVisitor(players[2].character, PAIRS));
  assert.equal(new Set([...foes, ...next]).size, 4);
  for (let i = 0; i < 50; i++) for (const id of pickFoes(none, {}, foes)) assert.ok(ROAD[PAIRS].slice(0, 6).includes(id), `${id} todavía no se abre`);
});

test('en la mesa cuenta lo suyo en orden y una vez, también si se cierra el juego entremedio; y nada de lo que dice supone que está ahí', () => {
  const own = CALL_CAST.parejas.cast.tessa, texts = Object.values(own.lines).flat();
  assert.ok(texts.length > 30);
  for (const t of texts) assert.ok(!/abrazo(?! de tréboles)|dame la mano|(mira|toma|aquí está) (la|mi) libreta|sábado/i.test(t), t);
  assert.ok(VOICES.parejas.cast.tessa.lines.daySaturday, 'los sábados, las de siempre');
  const it = phone();
  it.accept();
  const state = (round) => ({ ...newCall({ me: { name: 'Tú', character: 'risa' }, foes: ['ruby', 'grace'], tally: 'clasico' }).state, roundIndex: round, scores: Array.from({ length: round }, () => [0, 20, 10, 30]) });
  const heard = [];
  const table = () => new Dialogue({ ...pairTalk({ more: callScenes(it.call), voices: CALL_CAST }), rng: () => .5, spoken: () => 3000 });
  let talk = table();
  for (let round = 0; round < 8; round++) {
    if (round === 3) { it.reopen(); talk = table(); }
    const s = state(round), t = round * 3e5;
    for (const x of [...talk.on({ type: 'deal' }, s, t), ...talk.on({ type: 'start' }, s, t + 500), ...talk.tick(t + 3000), ...talk.tick(t + 9000), ...talk.tick(t + 15000)]) {
      const part = Object.entries(it.call.lines).find(([, l]) => l.text === x.text)?.[0];
      if (part) { heard.push([part, round + 1]); it.call.say(part); }
    }
  }
  assert.deepEqual(heard, [['hello', 1], ['tale', 2], ['side', 3], ['later', 5], ['wish', 6]]);
  it.finish(); it.call.again();
  assert.deepEqual(Object.keys(it.call.lines), ['again']);
});

test('si al abrir la ronda no alcanzó a saludar, porque Luisa seguía hablando y ya le tocaba a la persona, saluda en el turno siguiente', () => {
  const it = phone();
  it.accept();
  const { state } = newCall({ me: { name: 'Tú', character: 'risa' }, foes: ['ruby', 'grace'], tally: 'clasico' }), s = { ...state, turn: 0 };
  const talk = new Dialogue({ ...pairTalk({ more: callScenes(it.call), voices: CALL_CAST }), rng: () => .5, spoken: () => 3000 }), said = [], hear = (list) => { for (const x of list) { said.push(x.text); if (x.text === it.call.lines.hello?.text) it.call.say('hello'); } };
  const { hello } = it.call.lines;
  for (const [t, e] of [[0, { type: 'deal' }], [10, { type: 'luisa', until: 3700 }], [900, { type: 'start' }], [1000, { type: 'turn', player: 0 }]]) hear(talk.on(e, s, t));
  hear(talk.tick(9000));
  assert.deepEqual(said, []);
  for (const [t, player] of [[12000, 1], [20000, 2], [28000, 3]]) { hear(talk.on({ type: 'turn', player }, { ...s, turn: player, turnCount: player }, t)); hear(talk.tick(t + 3000)); }
  assert.equal(said.filter((x) => x === hello.text).length, 1);
  assert.equal(said[0], hello.text);
});
