// Los minieventos de la semana (js/week): cuándo se pueden jugar, que sea una sola vez, qué se guarda y las reglas propias de cada uno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cpu } from '../js/ai/cpu.js';
import { totals } from '../js/engine/scoring.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';
import { EVENTS as EVENTS_KEY, gameKey, PARTS, STAR_KEYS } from '../js/save/parts.js';
import { INDIVIDUAL } from '../js/engine/names.js';
import { cleanKept } from '../js/rewards/kept.js';
import { cleanStars } from '../js/rewards/stars.js';
import { pickCast } from '../js/week/cast.js';
import { cleanEvents, Events, joinEvents } from '../js/week/events.js';
import { behind, LEFT, newComeback, tableOn } from '../js/week/remontada/rules.js';
import { newWheel, SLICES, spent, spinner, TURNS } from '../js/week/ruleta/rules.js';

const chile = (day, hour = 12) => Date.UTC(2027, 0, day, hour + 3); // el 4 de enero de 2027 es lunes
/** Un equipo, con su reloj y lo suyo guardado. */
function player({ tessa = null } = {}) {
  const x = { saved: null, game: {}, ms: chile(4) };
  x.events = new Events({ load: () => x.saved, save: (v) => { x.saved = JSON.parse(JSON.stringify(v)); }, going: (id) => x.game[id], others: { llamada: () => tessa, visita: () => tessa }, now: () => x.ms });
  x.now = () => { const { id, status, next } = x.events.now; return [id, status, next.id]; };
  x.play = (id) => { x.events.cast(id, () => ['daisy', 'grace']); x.events.begin(id); x.game[id] = x.events.row(id).day; };
  x.end = (id) => { x.events.ended(id); delete x.game[id]; };
  return x;
}

test('un minievento se juega una sola vez en su día, y vuelve la semana siguiente', () => {
  const p = player({ tessa: 'play' });
  assert.deepEqual(p.now(), ['ruleta', 'play', 'llamada']);
  p.events.cast('ruleta', () => ['daisy', 'grace']);
  assert.equal(p.now()[1], 'play', 'mirar la puerta no lo gasta');
  p.play('ruleta');
  assert.equal(p.now()[1], 'back', 'si se cierra el juego, se sigue');
  p.end('ruleta');
  assert.deepEqual(p.now(), ['ruleta', 'over', 'llamada']);
  p.ms = chile(5, 3);
  assert.equal(p.now()[1], 'over', 'de madrugada sigue siendo el mismo día');
  p.ms = chile(11);
  assert.equal(p.now()[1], 'play');
});

test('la partida a medias se puede terminar al día siguiente, y no tapa el evento de ese día', () => {
  const p = player({ tessa: 'play' });
  p.play('ruleta');
  p.ms = chile(5);
  assert.deepEqual(p.now(), ['ruleta', 'back', 'llamada']);
  p.ms = chile(6);
  assert.deepEqual(p.now(), ['llamada', 'play', 'remontada']);
  p.ms = chile(11);
  assert.deepEqual(p.now(), ['ruleta', 'play', 'llamada'], 'una semana después empieza otra');
});

test('sin conocer a Tessa, sus días no se anuncian', () => {
  const p = player();
  assert.deepEqual(p.now(), ['ruleta', 'play', 'remontada']);
  p.ms = chile(6);
  assert.deepEqual(p.now(), [null, null, 'remontada']);
  p.ms = chile(7);
  assert.deepEqual(p.now(), ['remontada', 'play', 'ruleta']);
});

test('quiénes tocan se sortean una vez al día', () => {
  const p = player(), pick = (() => { let n = 0; return (last) => [`${n++}`, `antes ${last}`]; })();
  assert.deepEqual(p.events.cast('ruleta', pick), ['0', 'antes ']);
  assert.deepEqual(p.events.cast('ruleta', pick), ['0', 'antes ']);
  p.ms = chile(11);
  assert.deepEqual(p.events.cast('ruleta', pick), ['1', 'antes 0,antes ']);
  const none = Object.fromEntries(Object.values(STAR_KEYS).map((id) => [id, cleanStars(undefined, id)])), won = { stars: none, kept: cleanKept(null, none, 0) }, first = pickCast(3, won);
  assert.equal(new Set(first).size, 3);
  assert.equal(pickCast(3, won, first).filter((id) => first.includes(id)).length, 0, 'la vez siguiente, otros');
});

test('lo jugado en un equipo ya está jugado en el otro, y da lo mismo en qué orden se junten', () => {
  const row = (day, step, cast = ['daisy']) => ({ ruleta: { day, step, cast } });
  for (const [a, b, want] of [[row(9, 2), row(9, 1), row(9, 2)], [row(9, 2), row(16, 0), row(16, 0)], [{}, row(9, 1), row(9, 1)], [row(9, 0, ['b']), row(9, 0, ['a']), row(9, 0, ['a'])]]) {
    assert.deepEqual(joinEvents(a, b), want);
    assert.deepEqual(joinEvents(b, a), want);
  }
  const { pick } = PARTS[gameKey(`${INDIVIDUAL}-ruleta`)], old = { event: 9, state: { roundIndex: 4 } }, fresh = { event: 16, state: { roundIndex: 0 } };
  assert.equal(pick(old, fresh), fresh, 'manda la partida de la semana más nueva');
  assert.equal(pick(fresh, old), fresh);
});

test('lo guardado que venga dañado no estorba', () => {
  for (const bad of [null, 'x', [], { ruleta: 3 }, { ruleta: { day: -1, step: 0 } }, { ruleta: { day: 5, step: 9 } }, { otro: { day: 5, step: 1 } }]) assert.deepEqual(cleanEvents(bad), {});
  assert.deepEqual(cleanEvents({ ruleta: { day: 5, step: 1, cast: [1, 'daisy'] } }), { ruleta: { day: 5, step: 1, cast: ['daisy'] } });
  assert.equal(PARTS[EVENTS_KEY].clean('x'), undefined);
  assert.equal(PARTS[gameKey(`${INDIVIDUAL}-ruleta`)].clean({ state: {} }), undefined, 'una partida sin su día no se sabe de cuándo es');
});

/** La juegan entera las CPU. each(estado): en cada paso. */
function playOut(game, each = () => {}) {
  const rng = createRng(5), cpus = game.state.players.map(() => new Cpu('normal', rng));
  while (game.state.phase !== 'gameEnd') {
    const s = game.state;
    each(s);
    game.dispatch(s.turn, s.phase === 'roundEnd' ? { type: 'nextRound' } : cpus[s.turn].next(game.view(s.turn)));
  }
  return game.state;
}
const me = { name: 'Ana', character: 'lentes' };

test('la ruleta: cinco rondas de las de siempre, sin repetir, sorteadas al empezar', () => {
  assert.deepEqual([...SLICES].sort(), [...GAME_ROUNDS].sort());
  const make = (seed) => newWheel({ me, cast: ['daisy', 'grace'], level: 'normal', seed }), seen = new Set();
  for (let seed = 1; seed < 200; seed++) {
    const { rounds } = make(seed).state;
    assert.equal(new Set(rounds).size, TURNS);
    assert.deepEqual(make(seed).state.rounds, rounds, 'cerrar el juego no cambia lo que sale');
    seen.add(rounds[0]);
  }
  assert.equal(seen.size, SLICES.length, 'cualquiera puede salir primero');
  const end = playOut(make(3), (s) => {
    const by = spinner(s), last = s.scores.at(-1);
    assert.ok(by === 0 || last[by] === 0, 'gira quien cerró');
    assert.equal(Object.keys(spent(s)).length, s.scores.length);
  });
  assert.equal(end.scores.length, TURNS);
});

test('la remontada: se parte último, a una distancia que se alcanza, y quedan tres rondas', () => {
  for (let week = 0; week < 60; week++) {
    const table = tableOn(week * 7 + 4), [mine, ...others] = totals(table, 3);
    assert.ok(others.every((x) => x < mine), 'va al final');
    assert.ok(behind(table) >= 35 && behind(table) <= 65);
    assert.notDeepEqual(tableOn(week * 7 + 11), table, 'la otra semana es distinta');
  }
  const table = tableOn(11), game = newComeback({ me, cast: ['oliver', 'vivian'], level: 'normal', table, seed: 4 });
  assert.equal(game.state.rounds.length - game.state.roundIndex, LEFT);
  const end = playOut(game);
  assert.deepEqual(end.scores.slice(0, table.length), table);
  assert.equal(end.scores.length, end.rounds.length);
});
