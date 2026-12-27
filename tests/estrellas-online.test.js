// Lo que se gana en Online: las estrellas de sus rivales, sus logros, y que la sala cuide a quien tiene una versión anterior.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { starredIn } from '../js/people/characters.js';
import { addOnline, cleanFeats, cleanReach, countOnline, featStars, listOnline, onlineGains } from '../js/rewards/feats.js';
import { mergeProgress } from '../js/save/merge.js';
import { describeProgress } from '../js/save/progress.js';
import { addStars, cleanStars, countStars, newStars, TOTAL_STARS, totalStars } from '../js/rewards/stars.js';
import { STAR_KEYS } from '../js/save/parts.js';
import { LEVELS } from '../js/ai/levels.js';
import { FIRST, LATER, MODE, RIVALS } from '../js/modes/online/cast.js';
import { placesOf } from '../js/pairs/teams.js';
import { finish, table } from './sala-sin-red.js';

const NEW = { can: ['teams', 'ask', 'later'] }, OLD = { can: ['teams', 'ask'] }, none = cleanStars(null, MODE), feats0 = cleanFeats(null, cleanReach(null));
const load = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url)));

test('en Online hay 18 rivales y 72 estrellas, como en los demás modos', () => {
  assert.equal(RIVALS.length, 18);
  assert.deepEqual(starredIn(MODE), RIVALS);
  let stars = none;
  for (const character of RIVALS) for (const level of Object.keys(LEVELS)) stars = addStars(stars, newStars(stars, { players: [{}, {}, { character, level, cpu: true }] }, [1, 3, 2], MODE));
  assert.deepEqual([countStars(stars), TOTAL_STARS], [72, 72]);
  assert.deepEqual(cleanStars(JSON.parse(JSON.stringify(stars)), MODE), stars);
  assert.equal(totalStars({ calle: stars }, feats0), 72);
  for (const bad of [null, 7, 'x', [], { howard: 'experto' }, { ruby: ['facil'], graham: ['nada'] }]) assert.equal(countStars(cleanStars(bad, MODE)), 0);
});

test('la estrella es de la CPU que quedó atrás: ni de las personas ni, de a dos, de la compañera', () => {
  const cpu = (character) => ({ character, level: 'normal', cpu: true }), ana = { character: 'rubia', cpu: false }, ids = (players, places) => newStars(none, { players }, places, MODE).map((x) => `${x.id} ${x.name}`);
  assert.deepEqual(ids([ana, cpu('graham'), ana, cpu('harriet')], [1, 2, 3, 4]), ['graham Graham', 'harriet Harriet']);
  assert.deepEqual(ids([ana, cpu('graham'), ana], [2, 3, 1]), [], 'ganó la otra persona');
  const scores = [[0, 40, 60, 90]], players = [ana, cpu('graham'), cpu('howard'), ana];
  assert.deepEqual(placesOf({ scores, players, scoring: 'clasica' }), [1, 2, 1, 2]);
  assert.deepEqual(ids(players, placesOf({ scores, players, scoring: 'clasica' })), ['graham Graham']);
});

test('los tres logros de Online se completan con lo que dicen, una sola vez, y suman a los mazos', () => {
  const play = (f, won, pairs, tally) => addOnline(f, { won, pairs, tally }), shown = (f) => Object.fromEntries(listOnline(f).map((x) => [x.id, `${x.have}/${x.goal}`]));
  assert.deepEqual(shown(feats0), { cuadra: '0/5', dupla: '0/3', formatos: '0/2' });
  let f = feats0;
  const said = [];
  for (const how of [[false, true, 'copa'], [true, false, 'clasico'], [true, true, 'clasico'], [true, true, 'clasico'], [true, true, 'copa'], [true, true, 'copa']]) {
    const next = play(f, ...how);
    said.push(onlineGains(f, next).filter((x) => x.done).map((x) => x.id).join('+'));
    f = next;
  }
  assert.deepEqual(said, ['', '', '', '', 'cuadra+dupla+formatos', '']);
  assert.deepEqual([countOnline(f), featStars(f) - featStars(feats0)], [3, 3]);
  assert.deepEqual(cleanFeats(JSON.parse(JSON.stringify(f)), cleanReach(null)).online, f.online);
  for (const online of [null, 5, [], { games: -3, pairs: 'x', copa: 1.5 }]) assert.equal(countOnline(cleanFeats({ online }, cleanReach(null))), 0);
});

test('al juntar dos equipos no se pierde nada de Online, y quien viene de la 1.75 o antes conserva lo suyo', () => {
  assert.equal(STAR_KEYS['carioca.estrellas.calle'], MODE);
  const a = { 'carioca.estrellas.calle': { howard: ['facil'] }, 'carioca.logros': { online: { games: 4, pairs: 1 } } }, b = { 'carioca.estrellas.calle': { howard: ['normal'], graham: ['facil'] }, 'carioca.logros': { online: { games: 2, copa: 1 } } };
  for (const [x, y] of [[a, b], [b, a]]) {
    const out = mergeProgress(x, y, null);
    assert.equal(countStars(cleanStars(out['carioca.estrellas.calle'], MODE)), 3);
    assert.deepEqual(out['carioca.logros'].online, { games: 4, pairs: 1, clasico: 0, copa: 1 });
  }
  for (const version of ['1.59', '1.72', '1.75']) {
    const old = load(`avances/${version}.json`);
    for (const out of [mergeProgress(old, a, null), mergeProgress(a, old, null)]) {
      assert.equal(describeProgress(out).stars, describeProgress(old).stars + 1, version);
      for (const [key, mode] of Object.entries(STAR_KEYS)) if (old[key] && mode !== 'eliminatoria') assert.deepEqual(cleanStars(out[key], mode), cleanStars(old[key], mode), `${version} ${key}`);
    }
  }
});

test('la sala parte con CPU que todos tienen abiertas', () => {
  for (let g = 0; g < 60; g++) { const ana = table(g).person('a', 'Ana', NEW); ana.enter(); assert.ok(FIRST.includes(ana.room.setup.rival) && FIRST.includes(ana.room.setup.second)); }
});

test('quien tiene una versión anterior no se topa con un personaje que su juego no conoce', () => {
  const t = table(3), ana = t.person('a', 'Ana', NEW), leo = t.person('b', 'Leo', OLD);
  ana.enter();
  assert.equal(ana.server.setup('a', { table: 4, rival: LATER[0], second: LATER[1] }), null);
  assert.deepEqual([ana.room.setup.rival, ana.room.setup.second], LATER);
  leo.enter(); // al llegar, se cambian por otros
  const { rival, second } = leo.room.setup;
  assert.ok(![rival, second].some((id) => LATER.includes(id)) && rival !== second);
  assert.equal(leo.room.setup.table, 4);
  assert.match(ana.server.setup('a', { rival: LATER[0] }), /Leo tiene que cerrar el juego/);
  assert.equal(leo.room.setup.rival, rival);
  assert.equal(ana.server.setup('a', { rival: 'gloria' }), null);
  t.person('b', 'Leo', NEW).enter(); // actualizó y volvió
  assert.equal(ana.server.setup('a', { second: LATER[0] }), null);
  assert.equal(ana.server.start('a'), null);
  assert.ok(ana.s.players.some((p) => p.name === 'Harriet'));
});

test('si la partida termina con la CPU jugando por alguien, se le dice a esa persona y a nadie más', () => {
  const start = (seed) => { const t = table(seed), people = ['Ana', 'Leo'].map((x, i) => t.person('ab'[i], x, NEW)); for (const p of people) p.enter(); people[0].server.start('a'); return { t, people, room: people[0].server }; };
  const rounds = (t, people, room, n) => { for (let i = 0; i < 9000 && room.s.roundIndex < n; i++) if (!people.some((p) => p.turn())) t.clock.run(500); };
  const one = start(5), [ana, leo] = one.people;
  rounds(one.t, one.people, one.room, 2);
  one.room.away('b');
  finish(one.t, [ana], one.room);
  assert.equal(leo.enter(), null); // vuelve y mira cómo terminó
  assert.deepEqual([ana.play.piloted, leo.play.piloted, leo.s.phase], [undefined, true, 'gameEnd']);
  leo.enter();
  assert.equal(leo.play.piloted, true, 'volver de nuevo no lo cambia');
  // Y sigue igual si el servidor se reinicia.
  one.t.clock.run(3000);
  const again = table(5, one.t.disk.room), back = again.person('b', 'Leo', NEW);
  back.enter();
  assert.equal(back.play.piloted, true);
  // Quien se cortó pero volvió a terminarla, la terminó.
  const two = start(6);
  rounds(two.t, two.people, two.room, 2);
  two.room.away('b');
  rounds(two.t, [two.people[0]], two.room, 4);
  assert.ok(two.people[0].room.seats[1].pilot && two.room.data.seats[1].auto);
  two.people[1].enter();
  finish(two.t, two.people, two.room);
  assert.deepEqual(two.people.map((p) => p.play.piloted), [undefined, undefined]);
});

test('las salas que dejó guardadas la 1.75 siguen donde iban', () => {
  const open = (file, can = NEW) => { const saved = load(`salas/1.75/${file}.json`), t = table(4, structuredClone(saved)), people = saved.seats.map((x) => t.person(x.id, x.name, can)); for (const p of people) assert.equal(p.enter(), null); return { saved, t, people, room: people[0].server }; };
  for (const can of [NEW, OLD]) {
    const { saved, t, people, room } = open('de-a-dos', can);
    assert.deepEqual([room.s.scores, room.s.turnCount, people[0].s.hands[0]], [saved.game.scores, saved.game.turnCount, saved.game.hands[0]]);
    assert.ok(people[0].play.teams);
    finish(t, people, room);
    assert.deepEqual(people.map((p) => p.play.piloted), [undefined, undefined]);
  }
  const end = open('mirando-el-final');
  for (const p of end.people) assert.deepEqual([p.s.phase, p.play.piloted], ['gameEnd', undefined]);
  const { people: [ana], saved } = open('sin-empezar');
  assert.deepEqual([ana.room.setup.rival, ana.room.setup.second], [saved.setup.rival, saved.setup.second]);
});
