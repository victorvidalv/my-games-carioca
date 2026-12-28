// Lo que comenta el rival en la mesa del multijugador: bien escrito, cierto, igual para las dos personas y sin contar lo que no se ve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../server/rooms/room.js';
import { talking } from '../server/rooms/talk/index.js';
import { PAIR, SCENES } from '../server/rooms/talk/scenes.js';
import { MATES } from '../js/pairs/talk.js';
import { TEAM_SCENES } from '../server/rooms/talk/scenes.js';
import { cast } from '../server/rooms/talk/voices.js';
import { mateOf, mates, sidesOf } from '../js/pairs/teams.js';
import { allPhrases, MAX_LENGTH } from '../js/talk/phrases.js';
import { MODE, RIVALS } from '../js/modes/online/cast.js';
import { getCharacter } from '../js/people/characters.js';
import { tableOf } from '../js/engine/scoring.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { FakeClock } from './reloj-falso.js';

const N = RIVALS.length;
const LINES = Object.entries(cast).flatMap(([who, v]) => Object.entries(v.lines).flatMap(([id, list]) => list.map((text) => ({ who, id, text }))));

test('cada rival de la calle tiene su voz, y sus frases caben, no se repiten y se pueden decir', () => {
  assert.deepEqual(Object.keys(cast).sort(), [...RIVALS].sort());
  const texts = LINES.map((x) => x.text), others = new Set(allPhrases()), scene = Object.fromEntries([...SCENES, ...MATES].map((x) => [x.id, x]));
  assert.deepEqual(texts.filter((t, i) => texts.indexOf(t) !== i || others.has(t)), []);
  assert.deepEqual(texts.filter((t) => t.length > MAX_LENGTH), []);
  for (const { who, id, text } of LINES) {
    const when = scene[id]?.when;
    assert.ok(when, `${who}: no hay escena ${id}`);
    for (const other of RIVALS) assert.ok(other === who || !text.includes(getCharacter(other, MODE).name), text);
    for (const [, key] of text.matchAll(/\{(\w+)\}/g)) assert.ok(key === 'tu' || key === 'otro' || (key === 'veces' && (when.times ?? when.waits ?? when.streak)) || (key === 'pts' && when.pts), `${id}: ${text}`);
  }
  // Con dos personas viendo el mismo globo, «tú» a secas no se sabe de quién es.
  for (const x of [...PAIR, ...MATES]) assert.ok(Object.values(cast).every((v) => v.lines[x.id]?.length), x.id);
});

/** Una partida sin red. table: de cuántos puestos es la mesa; lo que no ocupan names lo juegan las CPU. mate: por equipos, con quién juega la primera persona: otra (su número) o 'cpu'. */
function play({ seed = 1, names = ['Ana', 'Leo'], rival = 'howard', second = 'gloria', table = 3, scoring = 'clasica', games = 1, used = null, absent = null, mate = null } = {}) {
  const clock = new FakeClock(), inbox = {}, rng = createRng(seed), disk = { used }, brains = names.map(() => new Cpu('normal', rng)), ids = names.map((_, i) => `p${i}`);
  const store = { load: () => disk.used, save: (x) => { disk.used = [...x]; } }, spy = [];
  const room = new Room(Room.fresh('p0', { rival, second, table, scoring, level: 'normal' }), { clock, rng, talk: talking(store), send: (id, m) => (inbox[id] ??= []).push({ ...structuredClone(m), at: clock.now() }) });
  names.forEach((name, i) => { room.join(ids[i], { name, avatar: 'risa' }, ['teams']); room.enter(ids[i]); });
  if (mate !== null) room.setup('p0', { teams: true, mate });
  for (let g = 0; g < games; g++) {
    assert.equal(room.start('p0'), null);
    let step = 0;
    for (const end = clock.now() + 6 * 3600e3; room.playing && clock.now() < end;) {
      step++;
      if (absent) { if (step === absent[0]) room.away('p1'); if (step === absent[1]) room.enter('p1'); }
      const { s } = room, d = room.talk.dialogue, said = d?.said.length ?? 0;
      const i = s.phase === 'roundEnd' ? ids.findIndex((id) => room.isHere(id) && !room.ready.has(id)) : ids.indexOf(room.personAt(s.turn)?.id), late = clock.now() >= (room.restUntil ?? 0) + 2500;
      if (late && s.phase === 'roundEnd' && i >= 0) room.nextRound(ids[i]);
      else if (late && s.phase !== 'roundEnd' && ids[i] && room.isHere(ids[i])) assert.equal(room.act(ids[i], brains[i].next(room.game.view(s.turn))), null);
      else clock.run(500);
      if (d) for (const x of d.said.slice(said)) spy.push({ ...x, state: structuredClone(s), play: room.data.play });
    }
    assert.ok(!room.playing, 'la partida no terminó');
    ids.forEach((id) => room.again(id));
  }
  return { room, inbox, disk, spy, says: ids.map((id) => (inbox[id] ?? []).filter((m) => m.t === 'say')) };
}

test('las dos personas ven el mismo globo, sobre el puesto del rival, sin huecos y de vez en cuando', () => {
  let all = 0;
  for (let g = 0; g < RIVALS.length; g++) {
    const { says: [a, b], spy } = play({ seed: 40 + g, rival: RIVALS[g], scoring: g % 2 ? 'torneo' : 'clasica' });
    assert.deepEqual(a.map((m) => [m.text, m.at, m.ms]), b.map((m) => [m.text, m.at, m.ms]));
    assert.ok(a.every((m) => m.seat === 2) && b.every((m) => m.seat === 1), 'habla la CPU, vista desde cada puesto');
    assert.ok(a.length >= 6, `${RIVALS[g]}: ${a.length}`);
    for (const { text } of a) assert.ok(!/[{}]|undefined|null/.test(text), text);
    for (const x of spy) assert.ok(x.seat === 2 && x.about !== 2 && x.re === null);
    all += a.length;
  }
  assert.ok(all / RIVALS.length < 80, `${all / RIVALS.length} por partida`);
});

test('lo que dice de las dos personas es cierto', () => {
  const seen = {};
  for (let g = 0; g < 40; g++) {
    const { spy } = play({ seed: 300 + g, rival: RIVALS[g % RIVALS.length], scoring: g % 2 ? 'torneo' : 'clasica' });
    for (const x of spy) {
      seen[x.scene] = (seen[x.scene] ?? 0) + 1;
      const s = x.state, row = s.scores.at(-1), closer = row?.indexOf(0), name = (i) => s.players[i].name, who = (i) => new RegExp(`\\b${name(i)}\\b`, 'i').test(x.text); // entero: «ganando» no nombra a Ana
      const say = `«${x.text}» (${x.scene})`;
      if (x.scene === 'youWonHeStuck') assert.ok(closer < 2 && row[1 - closer] === Math.max(...row) && row[1 - closer] >= 70 && x.text.indexOf(name(closer)) < x.text.indexOf(name(1 - closer)), say);
      if (['youWon', 'youWonAgain', 'youWonFirst'].includes(x.scene)) assert.ok(closer < 2 && !who(1 - closer), say);
      if (['iWon', 'iWonAgain', 'iWonFirst'].includes(x.scene)) assert.equal(closer, 2, say);
      if (x.scene === 'even') { const [a, b] = [0, 1].map((i) => tableOf(s).find((r) => r.player === i)); assert.ok(a.total === b.total && a.cup === b.cup, say); }
      if (x.scene === 'youOne') for (const i of [0, 1]) assert.ok(!who(i) || s.hands[i].length <= 1 || s.phase === 'roundEnd', say);
      if (x.scene === 'youLead') for (const i of [0, 1]) assert.ok(!who(i) || tableOf(s)[0].player === i, say);
      if (['fedYou', 'fedYouAgain'].includes(x.scene)) { const m = s.history.filter((h) => h.type !== 'reshuffle').findLast((h) => h.type === 'take'); assert.ok(!who(1 - m.player), say); }
    }
  }
  if (process.env.VER) console.log(seen);
  for (const id of ['hello', 'youWon', 'iWon', 'youWonHeStuck', 'fedYou', 'heFedYou', 'youDown', 'iDown', 'last']) assert.ok(seen[id], id);
  assert.ok(!Object.keys(seen).some((id) => /^(past|heard|time|duel|helloDuel)/.test(id)), 'nada de otras partidas ni de la hora del servidor');
});

/** La mesa de cuatro, en sus dos formas. */
const FOUR = [{ names: ['Ana', 'Leo'], table: 4 }, { names: ['Ana', 'Leo', 'Eva'], table: 4 }];

test('en la mesa de cuatro todos ven los mismos globos, de a uno, y sin que se hable más por haber dos CPU', () => {
  for (const [k, set] of FOUR.entries()) {
    let all = 0;
    const seats = new Set();
    for (let g = 0; g < N; g++) {
      const n = set.names.length, { says, spy } = play({ ...set, seed: 1200 + 50 * k + g, rival: RIVALS[g], second: RIVALS[(g + 5) % N], scoring: g % 2 ? 'torneo' : 'clasica' });
      for (const [i, list] of says.entries()) assert.deepEqual(list.map((m) => [(m.seat + i) % 4, m.text, m.at, m.ms]), says[0].map((m) => [m.seat, m.text, m.at, m.ms]));
      for (const m of says[0]) { assert.ok(m.seat >= n, 'sólo hablan las CPU'); assert.ok(!/[{}]|undefined|null/.test(m.text), m.text); seats.add(m.seat); }
      for (let i = 1; i < says[0].length; i++) assert.ok(says[0][i].at >= says[0][i - 1].at + says[0][i - 1].ms || spy[i].state.phase !== spy[i - 1].state.phase, // sólo el fin de la ronda corta un globo
         `«${says[0][i].text}» pisa a «${says[0][i - 1].text}»`);
      all += says[0].length;
    }
    assert.equal(seats.size, 4 - set.names.length, 'hablan las dos');
    if (process.env.VER) console.log(set.names.length, 'personas:', all / N, 'globos por partida');
    assert.ok(all / N >= 6 && all / N < 80, `${all / N} por partida`);
  }
});

test('en la mesa de cuatro nombra a quien corresponde', () => {
  const seen = {};
  for (const [k, set] of FOUR.entries()) for (let g = 0; g < 32; g++) {
    const { spy } = play({ ...set, seed: 2000 + 100 * k + g, rival: RIVALS[g % N], second: RIVALS[(g * 3 + 1) % N === g % N ? (g + 1) % N : (g * 3 + 1) % N], scoring: g % 2 ? 'torneo' : 'clasica' });
    for (const x of spy) {
      const s = x.state, n = set.names.length, row = s.scores.at(-1), closer = row?.indexOf(0), name = (i) => s.players[i].name.toLowerCase(), text = x.text.toLowerCase();
      const named = [0, 1, 2, 3].filter((i) => new RegExp(`(?<!\\p{L})${name(i)}(?!\\p{L})`, 'u').test(text)), say = `«${x.text}» (${x.scene}, ${s.players.map((p) => p.name)}, habla ${s.players[x.seat].name})`;
      seen[`${n} ${x.scene}`] = (seen[`${n} ${x.scene}`] ?? 0) + 1;
      if (x.line.includes('{')) assert.ok(!named.includes(x.seat), `se nombra a sí misma: ${say}`);
      if (x.line.includes('{otro}')) assert.equal(named.length, x.line.includes('{tu}') ? 2 : 1, say);
      const moves = s.history.filter((h) => h.type !== 'reshuffle'), at = moves.findLastIndex((h) => h.type === 'take');
      if (['fedYou', 'fedYouAgain', 'heFedYou'].includes(x.scene)) {
        const taker = moves[at].player, giver = moves[at - 1].player;
        assert.ok(x.scene === 'heFedYou' ? giver !== x.seat : giver === x.seat, say);
        for (const i of named) assert.ok(i === taker || (x.scene === 'heFedYou' && i === giver), say);
      }
      if (['fedMe', 'fedMeAgain'].includes(x.scene)) { assert.equal(moves[at].player, x.seat, say); assert.deepEqual(named, named.length ? [moves[at - 1].player] : [], say); }
      if (['youWon', 'youWonAgain'].includes(x.scene)) assert.ok(closer < n && named.every((i) => i === closer), say);
      if (x.scene === 'youWonHeStuck') { const worst = row.indexOf(Math.max(...row)); assert.ok(closer < n && worst !== x.seat && row[worst] >= 70, say); assert.deepEqual([...named].sort(), [closer, worst].sort(), say); assert.ok(text.indexOf(name(closer)) < text.indexOf(name(worst)), say); }
      if (['iWon', 'iWonAgain', 'iWonFirst', 'boastPaid'].includes(x.scene)) assert.equal(closer, x.seat, say);
      if (x.scene === 'stuck') assert.equal(row[x.seat], Math.max(...row), say);
      if (x.scene === 'youStuck') assert.ok(named.every((i) => i < n && row[i] === Math.max(...row)), say);
      if (x.scene === 'even') { assert.equal(n, 2, say); assert.deepEqual(named, [0, 1], say); }
      if (x.scene === 'hello' && n === 3) assert.ok(!x.line.includes('{otro}'), `deja a alguien afuera: ${say}`);
      if (x.scene === 'youOne') for (const i of named) assert.ok(s.hands[i].length <= 1 || s.phase === 'roundEnd', say);
      if (x.scene === 'youLead' || x.scene === 'iLead') for (const i of x.scene === 'iLead' ? [x.seat] : named) assert.equal(tableOf(s)[0].player, i, say);
      if (x.scene === 'youOpen' || x.scene === 'youDown') for (const i of named) assert.ok(i < n && s.downTurn[i] !== null, say);
    }
  }
  if (process.env.VER) console.log(seen);
  for (const id of ['2 hello', '3 hello', '2 youWon', '3 youWon', '2 youWonHeStuck', '3 youWonHeStuck', '2 heFedYou', '3 heFedYou', '2 fedYou', '3 fedMe', '2 iWon']) assert.ok(seen[id], id);
});

test('avisa que alguien se fue y que volvió, y la revancha', () => {
  const heard = { leaves: 0, returns: 0, rematch: 0 };
  for (let g = 0; g < 12; g++) {
    for (const x of play({ seed: 700 + g, absent: [150, 400] }).spy) {
      if (x.scene === 'leaves' || x.scene === 'returns') { heard[x.scene]++; assert.ok(!x.text.includes('Ana'), x.text); }
    }
    for (const x of play({ seed: 800 + g, games: 2 }).spy) if (x.scene === 'rematch') { heard.rematch++; assert.equal(x.play, 2); }
  }
  for (const [id, n] of Object.entries(heard)) assert.ok(n >= 4, `${id}: ${n}`);
});

test('entre tres personas y sin CPU no habla nadie', () => {
  assert.ok(play({ names: ['Ana', 'Leo', 'Eva'] }).says.every((list) => !list.length));
});

test('no repite frases de una partida a la otra, aunque el servidor se reinicie', () => {
  let used = null;
  const heard = [];
  for (let g = 0; g < 4; g++) { const r = play({ seed: 900 + g, rival: RIVALS[g], used }); used = r.disk.used; heard.push(...r.spy.map((x) => x.line)); }
  assert.equal(new Set(heard).size, heard.length);
});

/** Las tres formas de los equipos: juntas contra dos CPU, cada una con una CPU, y tres personas. */
const TEAMS = [{ names: ['Ana', 'Leo'], mate: 1 }, { names: ['Ana', 'Leo'], mate: 'cpu' }, { names: ['Ana', 'Leo', 'Eva'], mate: 1 }, { names: ['Ana', 'Leo', 'Eva'], mate: 'cpu' }].map((x) => ({ ...x, table: 4 }));

test('por equipos, quien habla sabe con quién juega', () => {
  const seen = {}, count = [0, 0, 0, 0];
  for (const [k, set] of TEAMS.entries()) for (let g = 0; g < N; g++) {
    const { spy, says } = play({ ...set, seed: 5000 + 100 * k + g, rival: RIVALS[g], second: RIVALS[(g + 7) % N], scoring: g % 2 ? 'torneo' : 'clasica' });
    count[k] += spy.length;
    for (const list of says) assert.deepEqual(list.map((m) => [m.text, m.at]), says[0].map((m) => [m.text, m.at]));
    for (const x of spy) {
      const s = x.state, row = s.scores.at(-1), closer = row?.indexOf(0), mate = mateOf(x.seat), text = x.text.toLowerCase();
      const named = [0, 1, 2, 3].filter((i) => new RegExp(`(?<!\\p{L})${s.players[i].name.toLowerCase()}(?!\\p{L})`, 'u').test(text)), say = `«${x.text}» (${x.scene}, ${s.players.map((p) => p.name)}, habla ${s.players[x.seat].name})`;
      seen[`${k} ${x.scene}`] = (seen[`${k} ${x.scene}`] ?? 0) + 1;
      assert.ok(s.players[x.seat].cpu && TEAM_SCENES.some((y) => y.id === x.scene) && !['heFedYou', 'youLead', 'iLead', 'even'].includes(x.scene), say);
      const friend = ['helloMate', 'ourLead', 'mateDown', 'mateOne', 'mateWon', 'iWonMate'].includes(x.scene);
      if (friend) { assert.ok(!s.players[mate].cpu, say); assert.deepEqual(named, x.line.includes('{tu}') ? [mate] : [], say); }
      if (['mateWon', 'palWon'].includes(x.scene)) assert.equal(closer, mate, say);
      if (x.scene === 'palWon') { assert.deepEqual(named, [mate], say); }
      if (['youWon', 'youWonAgain', 'youWonHeStuck', 'soClose', 'boastLost'].includes(x.scene)) assert.ok(!mates(closer, x.seat), `no se lamenta ni felicita al rival cuando ganó su equipo: ${say}`);
      if (x.scene === 'youWonHeStuck') assert.ok(!mates(closer, row.indexOf(Math.max(...row))), say);
      if (['iWon', 'iWonMate', 'youSoClose'].includes(x.scene)) assert.equal(closer, x.seat, say);
      if (x.scene === 'youSoClose' || x.scene === 'youOne') assert.ok(!named.includes(mate), say);
      if (x.scene === 'ourLead') { const [first, second] = sidesOf(s); assert.ok(first.players.includes(x.seat) && second.place === 2, say); }
      if (x.scene === 'mateDown') assert.ok(s.downTurn[mate] !== null, say);
    }
  }
  if (process.env.VER) console.log(count.map((n) => n / N), seen);
  for (const id of ['0 helloTeams', '0 palWon', '1 helloMate', '1 mateDown', '1 mateWon', '1 iWonMate', '1 ourLead', '2 helloMate', '3 mateWon', '3 mateOne', '0 youWon', '1 youWon']) assert.ok(seen[id], id);
  for (const n of count) assert.ok(n / N >= 6 && n / N < 80, `${n / N} por partida`);
  // Y fuera de los equipos nadie habla de ellos.
  for (let g = 0; g < 8; g++) for (const x of play({ ...FOUR[g % 2], seed: 6000 + g, rival: RIVALS[g], second: RIVALS[g + 8] }).spy) assert.ok(!MATES.some((y) => y.id === x.scene), x.text);
});
