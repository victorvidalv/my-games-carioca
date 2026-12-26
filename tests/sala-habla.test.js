// Lo que comenta el rival en la mesa del multijugador: bien escrito, cierto, igual para las dos personas y sin contar lo que no se ve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room } from '../server/rooms/room.js';
import { talking } from '../server/rooms/talk/index.js';
import { PAIR, SCENES } from '../server/rooms/talk/scenes.js';
import { cast } from '../server/rooms/talk/voices.js';
import { allPhrases, MAX_LENGTH } from '../js/talk/phrases.js';
import { MODE, RIVALS } from '../js/multi/cast.js';
import { getCharacter } from '../js/app/characters.js';
import { tableOf } from '../js/engine/scoring.js';
import { Cpu } from '../js/ai/cpu.js';
import { createRng } from '../js/engine/rng.js';
import { FakeClock } from './reloj-falso.js';

const LINES = Object.entries(cast).flatMap(([who, v]) => Object.entries(v.lines).flatMap(([id, list]) => list.map((text) => ({ who, id, text }))));

test('cada rival de la calle tiene su voz, y sus frases caben, no se repiten y se pueden decir', () => {
  assert.deepEqual(Object.keys(cast).sort(), [...RIVALS].sort());
  const texts = LINES.map((x) => x.text), others = new Set(allPhrases()), scene = Object.fromEntries(SCENES.map((x) => [x.id, x]));
  assert.deepEqual(texts.filter((t, i) => texts.indexOf(t) !== i || others.has(t)), []);
  assert.deepEqual(texts.filter((t) => t.length > MAX_LENGTH), []);
  for (const { who, id, text } of LINES) {
    const when = scene[id]?.when;
    assert.ok(when, `${who}: no hay escena ${id}`);
    for (const other of RIVALS) assert.ok(other === who || !text.includes(getCharacter(other, MODE).name), text);
    for (const [, key] of text.matchAll(/\{(\w+)\}/g)) assert.ok(key === 'tu' || key === 'otro' || (key === 'veces' && (when.times ?? when.waits ?? when.streak)) || (key === 'pts' && when.pts), `${id}: ${text}`);
  }
  // Con dos personas viendo el mismo globo, «tú» a secas no se sabe de quién es.
  for (const x of PAIR) assert.ok(Object.values(cast).every((v) => v.lines[x.id]?.length), x.id);
});

/** Dos personas y una CPU, o tres personas, sin red. */
function play({ seed = 1, names = ['Ana', 'Leo'], rival = 'howard', scoring = 'clasica', games = 1, used = null, absent = null } = {}) {
  const clock = new FakeClock(), inbox = {}, rng = createRng(seed), disk = { used }, brains = names.map(() => new Cpu('normal', rng)), ids = names.map((_, i) => `p${i}`);
  const store = { load: () => disk.used, save: (x) => { disk.used = [...x]; } }, spy = [];
  const room = new Room(Room.fresh('p0', { rival, scoring, level: 'normal' }), { clock, rng, talk: talking(store), send: (id, m) => (inbox[id] ??= []).push({ ...structuredClone(m), at: clock.now() }) });
  names.forEach((name, i) => { room.join(ids[i], { name, avatar: 'risa' }); room.enter(ids[i]); });
  for (let g = 0; g < games; g++) {
    assert.equal(room.start('p0'), null);
    let step = 0;
    for (const end = clock.now() + 6 * 3600e3; room.playing && clock.now() < end;) {
      step++;
      if (absent) { if (step === absent[0]) room.away('p1'); if (step === absent[1]) room.enter('p1'); }
      const { s } = room, d = room.talk.dialogue, said = d?.said.length ?? 0;
      const i = s.phase === 'roundEnd' ? ids.findIndex((id) => room.isHere(id) && !room.ready.has(id)) : s.turn, late = clock.now() >= (room.restUntil ?? 0) + 2500;
      if (late && s.phase === 'roundEnd' && i >= 0) room.nextRound(ids[i]);
      else if (late && s.phase !== 'roundEnd' && ids[i] && room.isHere(ids[i])) assert.equal(room.act(ids[i], brains[i].next(room.game.view(i))), null);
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
      const s = x.state, row = s.scores.at(-1), closer = row?.indexOf(0), name = (i) => s.players[i].name, who = (i) => x.text.toLowerCase().includes(name(i).toLowerCase());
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

test('entre tres personas no habla nadie', () => {
  assert.ok(play({ names: ['Ana', 'Leo', 'Eva'] }).says.every((list) => !list.length));
});

test('no repite frases de una partida a la otra, aunque el servidor se reinicie', () => {
  let used = null;
  const heard = [];
  for (let g = 0; g < 4; g++) { const r = play({ seed: 900 + g, rival: RIVALS[g], used }); used = r.disk.used; heard.push(...r.spy.map((x) => x.line)); }
  assert.equal(new Set(heard).size, heard.length);
});
