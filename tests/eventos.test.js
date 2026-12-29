// Los minieventos de la semana (js/week): cuándo se pueden jugar, que sean una partida y una revancha, qué se guarda y las reglas propias de cada uno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { GAME_ROUNDS } from '../js/engine/rules.js';
import { EVENTS as EVENTS_KEY, gameKey, PARTS, PAST as PAST_KEY, STAR_KEYS } from '../js/save/parts.js';
import { CLASSIC, INDIVIDUAL, TOURNAMENT } from '../js/engine/names.js';
import { roundsIn, STAGES } from '../js/engine/rules.js';
import { championOf, isOver, ME, reachOf, settle, stageOf } from '../js/engine/tournament.js';
import { poolOf } from '../js/rewards/guests.js';
import { cleanKept } from '../js/rewards/kept.js';
import { cleanStars } from '../js/rewards/stars.js';
import { pickCast } from '../js/week/cast.js';
import { cleanEvents, Events, joinEvents, modeOf } from '../js/week/events.js';
import { cleanPast, joinPast, Past } from '../js/week/history.js';
import { newGran } from '../js/week/gran/rules.js';
import { newTrios, STEPS } from '../js/week/trios/rules.js';
import { EVENT_LINES, introOf } from '../js/week/voice.js';
import { DAY_NAMES, WEEK } from '../js/week/calendar.js';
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

test('un minievento se juega en su día, y vuelve la semana siguiente', () => {
  const p = player({ tessa: 'play' });
  assert.deepEqual(p.now(), ['ruleta', 'play', 'llamada']);
  p.events.cast('ruleta', () => ['daisy', 'grace']);
  assert.equal(p.now()[1], 'play', 'mirar la puerta no lo gasta');
  p.play('ruleta');
  assert.equal(p.now()[1], 'back', 'si se cierra el juego, se sigue');
  p.end('ruleta');
  assert.deepEqual(p.now(), ['ruleta', 'over', 'llamada'], 'sin querer la revancha, en el inicio no insiste');
  p.ms = chile(11);
  assert.equal(p.now()[1], 'play');
});

test('una revancha, sólo si se quiere, y nada más', () => {
  const p = player({ tessa: 'play' });
  p.play('ruleta');
  assert.ok(!p.events.more('ruleta') && !p.events.isAgain('ruleta'));
  p.end('ruleta');
  assert.ok(p.events.more('ruleta'));
  p.events.again('ruleta');
  p.game.ruleta = p.events.row('ruleta').day;
  assert.ok(p.events.isAgain('ruleta') && !p.events.more('ruleta'));
  assert.equal(p.now()[1], 'back', 'cerrada a medias, también se sigue');
  p.end('ruleta');
  assert.ok(!p.events.more('ruleta') && !p.events.isAgain('ruleta'), 'una sola');
  assert.deepEqual(p.now(), ['ruleta', 'over', 'llamada']);
  p.ms = chile(7);
  p.play('trios');
  p.ms = chile(8);
  p.end('trios');
  assert.ok(!p.events.more('trios'), 'la revancha es de ese día');
});

test('antes de las 8:00 se anuncia y desde las 23:00 ya no se puede empezar, seguir ni pedir la revancha', () => {
  const p = player({ tessa: 'play' });
  p.ms = chile(4, 7);
  assert.deepEqual(p.now(), ['ruleta', 'soon', 'llamada']);
  p.ms = chile(4, 22);
  assert.equal(p.now()[1], 'play');
  p.play('ruleta');
  assert.deepEqual([p.now()[1], p.events.late('ruleta'), p.events.expired], ['back', false, []]);
  p.ms = chile(4, 23);
  assert.deepEqual([p.now()[1], p.events.late('ruleta'), p.events.expired], ['over', true, ['ruleta']]);
  p.end('ruleta');
  assert.ok(!p.events.more('ruleta'), 'terminada pasada la hora, no hay revancha');
  const q = player({ tessa: 'play' });
  q.play('ruleta');
  q.end('ruleta');
  q.ms = chile(4, 23);
  assert.ok(!q.events.more('ruleta'), 'ni con el final a la vista desde antes');
  assert.equal(q.now()[1], 'over');
});

test('lo que quedó a medias se acaba, se vuelva al rato, al otro día o a la semana', () => {
  for (const [day, hour] of [[4, 23], [5, 1], [5, 12], [11, 12]]) {
    const p = player({ tessa: 'play' });
    p.play('ruleta');
    p.ms = chile(day, hour);
    assert.deepEqual(p.events.expired, ['ruleta']);
    p.events.close('ruleta');
    delete p.game.ruleta;
    assert.deepEqual([p.events.row('ruleta').step, p.events.expired], [4, []]);
    assert.equal(p.now()[1], day === 11 ? 'play' : day === 4 ? 'over' : null);
  }
  const p = player({ tessa: 'play' });
  p.play('ruleta');
  p.game.ruleta -= 7; // en este equipo quedó la de la semana pasada, y en el otro ya se empezó la de hoy
  assert.deepEqual(p.events.expired, ['ruleta']);
  p.events.close('ruleta');
  assert.equal(p.events.row('ruleta').step, 1, 'acabar la vieja no toca la de hoy');
});

test('lo jugado la semana pasada no cuenta para ésta', () => {
  const p = player({ tessa: 'play' });
  p.play('ruleta');
  p.ms = chile(11);
  assert.deepEqual(p.now(), ['ruleta', 'play', 'llamada'], 'una semana después empieza otra');
});

test('sin conocer a Tessa, sus días no se anuncian', () => {
  const p = player();
  assert.deepEqual(p.now(), ['ruleta', 'play', 'trios']);
  p.ms = chile(6);
  assert.deepEqual(p.now(), [null, null, 'trios']);
  p.ms = chile(7);
  assert.deepEqual(p.now(), ['trios', 'play', 'gran']);
});

test('quiénes tocan se sortean una vez al día', () => {
  const p = player(), pick = (() => { let n = 0; return (last) => [`${n++}`, `antes ${last}`]; })();
  assert.deepEqual(p.events.cast('ruleta', pick), ['0', 'antes ']);
  assert.deepEqual(p.events.cast('ruleta', pick), ['0', 'antes ']);
  p.ms = chile(11);
  assert.deepEqual(p.events.cast('ruleta', pick), ['1', 'antes 0,antes ']);
  const none = Object.fromEntries(Object.values(STAR_KEYS).map((id) => [id, cleanStars(undefined, id)])), won = { stars: none, kept: cleanKept(null, none, 0) }, first = pickCast(won);
  assert.equal(new Set(first).size, 2);
  assert.equal(pickCast(won, first).filter((id) => first.includes(id)).length, 0, 'la vez siguiente, otros');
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
  const make = (seed) => newWheel({ me, cast: ['daisy', 'grace'], seed }), seen = new Set();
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

test('el torneo de tríos: dos, tres y cuatro, contra dos rivales', () => {
  const { players, rounds } = newTrios({ me, cast: ['oliver', 'vivian'], seed: 4 }).state;
  assert.deepEqual(rounds, STEPS);
  assert.equal(players.length, 3);
  assert.equal(playOut(newTrios({ me, cast: ['oliver', 'vivian'], seed: 4 })).scores.length, 3);
});

test('en los minieventos los rivales juegan siempre en Difícil', () => {
  for (const make of [newWheel, newTrios]) assert.deepEqual(make({ me, cast: ['daisy', 'grace'], seed: 1 }).state.players.slice(1).map((p) => p.level), ['dificil', 'dificil']);
});

test('en los minieventos se juega siempre en Clásica', () => {
  for (const make of [newWheel, newTrios]) assert.equal(make({ me, cast: ['daisy', 'grace'], seed: 1 }).state.tally, CLASSIC);
  assert.equal(newGran({ ids: poolOf(TOURNAMENT).ids, seed: 1 }).tally, CLASSIC);
});

test('el Gran Torneo: dieciséis, en Difícil, con las rondas del Torneo; y se guarda aparte del Torneo de siempre', () => {
  let t = newGran({ ids: poolOf(TOURNAMENT).ids, seed: 3 });
  assert.equal(t.slots[0].length, 16);
  assert.equal(t.level, 'dificil');
  assert.deepEqual(STAGES.map((s) => roundsIn(s, t.tally).length), [3, 3, 3, 5]);
  const key = gameKey(`${modeOf('gran')}-gran`), saved = { tournament: t, event: 9 };
  assert.notEqual(key, gameKey(TOURNAMENT));
  assert.deepEqual(PARTS[key].clean(saved), saved);
  assert.equal(PARTS[key].clean({ tournament: t }), undefined, 'sin su día no se sabe de cuándo es');
  const ahead = { tournament: settle(t, 5, 30), event: 9 };
  assert.equal(PARTS[key].pick(saved, ahead), ahead, 'de dos equipos, el que va más adelante');
  assert.equal(PARTS[key].pick(ahead, { ...saved, event: 16 }).event, 16, 'y manda el domingo más nuevo');
  while (!isOver(t)) t = settle(t, 5, 30);
  assert.equal(championOf(t), ME);
  assert.equal(stageOf(t) + 1 - reachOf(t), 0, 'no le faltó nada');
});

test('la historia del Gran Torneo cuenta las copas y, mientras no haya, hasta dónde se llegó', () => {
  let saved = null;
  const past = new Past({ load: () => saved, save: (x) => { saved = JSON.parse(JSON.stringify(x)); } }), said = (day, points, again = false) => { const s = past.add('gran', { day, again, won: points === 0, points }); return s && s.big + s.rest; };
  assert.equal(said(100, 4), null, 'cayó en el primer duelo: nada que contar');
  assert.equal(past.lines('gran').join(), '');
  assert.equal(said(100, 2, true), 'Lo más lejos que has llegado: la semifinal');
  assert.equal(past.lines('gran').join(), 'Tu mejor domingo: la semifinal');
  assert.equal(said(107, 3), 'Tu mejor domingo: la semifinal', 'llegar antes no se dice: se recuerda lo mejor');
  assert.equal(said(108, 4), 'Tu mejor domingo: la semifinal', 'tampoco caer en el primer duelo');
  assert.equal(said(109, 1), 'Lo más lejos que has llegado: la gran final');
  past.add('gran', { day: 109, won: false, points: 3 });
  assert.equal(past.lines('gran').join(), 'Tu mejor domingo: la gran final', 'de una misma partida, terminada en un equipo y a medias en otro, queda lo mejor');
  assert.equal(said(110, 0, true), 'Tu primera copa del Gran Torneo');
  assert.equal(past.wins('gran'), 1);
  assert.equal(past.lines('gran').join(), 'Ya ganaste una copa');
  assert.equal(said(114, 1), 'Ya ganaste una copa');
  assert.equal(said(121, 0), 'Has ganado 2 copas');
});

test('Luisa: cada semana lo presenta distinto, nombra bien el día y sólo habla de revancha si la hay', () => {
  for (const id of ['gran', 'ruleta', 'trios']) {
    const seen = new Set(Array.from({ length: 5 }, (_, w) => introOf(id, 20815 + w * 7).text));
    assert.equal(seen.size, 5, 'cinco semanas sin repetir');
    assert.deepEqual(introOf(id, 20815), introOf(id, 20815));
  }
  for (const { text, file } of EVENT_LINES) {
    if (!/-(again|win|lose)-\d/.test(file)) assert.doesNotMatch(text, /revancha/i);
    if (/-(again|win|lose)-\d/.test(file)) assert.doesNotMatch(text, /próximo|otro|domingo|jueves|lunes/i, 'todavía no se despide');
    const [, id] = file.match(/w-(\w+)-/), days = DAY_NAMES.filter((day) => new RegExp(day, 'i').test(text));
    assert.ok(days.every((day) => day === DAY_NAMES[WEEK[id]]), text);
  }
  assert.equal(new Set(EVENT_LINES.map((x) => x.text)).size, EVENT_LINES.length);
});

test('la historia: cuenta lo ganado, dice sólo cosas buenas y ciertas, y calla si no hay ninguna', () => {
  let saved = null;
  const past = new Past({ load: () => saved, save: (x) => { saved = JSON.parse(JSON.stringify(x)); } }), said = (...x) => { const s = past.add(...x); return s && s.big + s.rest; };
  assert.equal(past.lines('trios').join(), '');
  assert.equal(said('trios', { day: 100, again: false, won: false, points: 90 }), null, 'perdió la primera: nada que contar');
  assert.equal(past.lines('trios').join(), '');
  assert.equal(said('trios', { day: 100, again: true, won: false, points: 70 }), 'Tu mejor puntaje, en 2 partidas: 70 puntos');
  assert.equal(said('trios', { day: 107, again: false, won: true, points: 80 }), 'Tu primer torneo de tríos ganado');
  assert.equal(past.lines('trios').join('. '), 'Ya ganaste un torneo de tríos. Tu mejor puntaje: 70 puntos');
  assert.equal(said('trios', { day: 107, again: true, won: true, points: 1 }), 'Has ganado 2 torneos de tríos, y hoy hiciste tu mejor puntaje: 1');
  assert.equal(said('trios', { day: 114, again: false, won: false, points: 200 }), 'Has ganado 2 torneos de tríos', 'perder no quita nada');
  assert.equal(past.lines('trios').join('. '), 'Has ganado 2 torneos de tríos. Tu mejor puntaje: 1 punto');
  assert.equal(past.lines('ruleta').join(), '', 'cada evento, lo suyo');
  assert.equal(said('llamada', { day: 100, again: false, won: true, points: 300 }), 'Su primera partida ganada a la distancia');
  assert.equal(said('llamada', { day: 100, again: true, won: false, points: 100 }), 'Ya ganaron una partida a la distancia', 'con Tessa el puntaje no se compara');
});

test('la historia de dos equipos se junta sin contar nada dos veces', () => {
  const a = { ruleta: { 100: [1, 40], '100r': [0, 90] }, trios: { 103: [0, 50] } }, b = { ruleta: { 100: [0, 30], 107: [1, 20] } }, all = { ruleta: { 100: [1, 40], '100r': [0, 90], 107: [1, 20] }, trios: { 103: [0, 50] } };
  assert.deepEqual(joinPast(a, b), all);
  assert.deepEqual(joinPast(b, a), all);
  assert.deepEqual(joinPast(all, a), all);
  assert.deepEqual(joinPast(null, a), a, 'uno que viene de una versión anterior');
  for (const bad of [null, 'x', [], { ruleta: 3 }, { ruleta: { x: [1, 2], 5: [2, 1], 6: [1], 7: [1, -1] } }, { otro: { 5: [1, 1] } }]) assert.deepEqual(cleanPast(bad), {});
  assert.equal(PARTS[PAST_KEY].clean('x'), undefined);
});
