// Los rivales que se abren jugando: cuándo se abren, que entren al sorteo y toquen pronto, y que nadie pierda lo que tenía.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { CHARACTERS, getCharacter, guestsOf, rosterOf } from '../js/people/characters.js';
import { INVITED } from '../js/people/skins.js';
import { addPlayed, addSeen, cleanGuests, guestHint, hasPlayed, joinGuests, listGuests, NEEDS, nextGuest, openGuests, playedIn, poolOf } from '../js/rewards/guests.js';
import { cleanFeats, cleanReach } from '../js/rewards/feats.js';
import { mergeProgress, sumsOf } from '../js/save/merge.js';
import { cleanProgress } from '../js/save/progress.js';
import { openSave } from '../js/save/saves.js';
import { GAME_KEYS, GUESTS } from '../js/save/parts.js';
import { createTournament, ME, myDuel, restoreTournament, SIZE } from '../js/engine/tournament.js';
import * as league from '../js/engine/league.js';
import { newLeague } from '../js/modes/tour/save.js';
import { LEVELS } from '../js/ai/levels.js';

const TORNEO = 'eliminatoria', TOUR = 'invertido', MODES = [TORNEO, TOUR], none = cleanGuests(null), copy = (x) => JSON.parse(JSON.stringify(x));
const after = (n, mode, from = none) => { let g = from; for (let i = 0; i < n; i++) g = addPlayed(g, mode, 'IPAD'); return g; };
const open = (g, mode) => listGuests(g, mode).filter((x) => x.open).map((x) => x.id);
const fresh = { feats: cleanFeats(null, {}), reach: cleanReach(null), league: null };

test('son seis por modo, todos con su oficio, y sólo ellos se cierran: los de siempre están desde el primer día', () => {
  assert.deepEqual(Object.keys(NEEDS), MODES);
  for (const mode of MODES) {
    const locked = Object.keys(NEEDS[mode]), { ids } = poolOf(mode);
    assert.equal(locked.length, 6);
    assert.deepEqual(locked, guestsOf(mode).filter((id) => INVITED[mode][id].about));
    assert.deepEqual(ids, rosterOf(mode).filter((id) => !locked.includes(id)));
    assert.ok(CHARACTERS.every((c) => ids.includes(c.id)));
    const needs = Object.values(NEEDS[mode]);
    assert.deepEqual(needs, needs.toSorted((a, b) => a - b));
  }
  assert.deepEqual([poolOf(TORNEO).ids.length, poolOf(TOUR).ids.length], [30, 32]); // el tour necesita 32
});

test('se abren de a uno, jugando, y cada aviso sale una vez', () => {
  for (const mode of MODES) {
    let g = none; const told = [];
    for (let n = 1; n <= 90; n++) {
      const left = nextGuest(g, mode), next = addPlayed(g, mode, n % 3 ? 'IPAD' : 'FONO'), now = open(next, mode).filter((id) => !open(g, mode).includes(id));
      assert.equal(playedIn(next, mode), n);
      assert.equal(now.length, left === 1 ? 1 : 0);
      told.push(...now);
      g = next;
    }
    assert.deepEqual(told, Object.keys(NEEDS[mode]));
    assert.deepEqual([nextGuest(g, mode), guestHint(g, mode)], [null, null]);
    assert.deepEqual(open(g, MODES.find((m) => m !== mode)), [], 'cada modo cuenta lo suyo');
  }
  assert.deepEqual([guestHint(none, TORNEO), guestHint(after(1, TORNEO), TORNEO), guestHint(after(2, TOUR), TOUR), guestHint(none, 'clasica')], ['1 torneo más para otro rival', '3 torneos más para otro rival', '1 fecha más para otro rival', null]);
});

test('quien ya venía jugando encuentra abiertos los que le tocan', () => {
  assert.ok(!hasPlayed(openGuests(null, fresh)));
  const feats = cleanFeats({ wins: { facil: 2, normal: 1 } }, {}), tried = cleanReach({ facil: 2 });
  assert.deepEqual(open(openGuests(null, { ...fresh, feats }), TORNEO), ['paige', 'morris']);
  assert.deepEqual(open(openGuests(null, { ...fresh, reach: tried }), TORNEO), ['paige']);
  assert.equal(playedIn(openGuests(null, { ...fresh, league: { tours: 1, dates: Array(4) } }), TOUR), 19);
  const g = after(3, TORNEO);
  assert.deepEqual(openGuests(copy(g), { ...fresh, feats }), g, 'una vez que se cuenta, manda la cuenta');
});

test('el recién abierto toca en el primer duelo del torneo siguiente, y el sorteo sigue siendo válido', () => {
  const all = rosterOf(TORNEO), seats = new Set();
  for (let seed = 1; seed <= 300; seed++) for (const debut of Object.keys(NEEDS[TORNEO])) {
    const met = all.slice(seed % 9, seed % 9 + 14), t = createTournament({ ids: all, level: 'normal', seed, met, debut }), [slots] = t.slots;
    assert.equal(myDuel(t).rival, debut);
    assert.deepEqual([slots.length, new Set(slots).size], [SIZE, SIZE]);
    assert.ok(restoreTournament(copy(t), all, Object.keys(LEVELS)));
    seats.add(slots.indexOf(ME));
  }
  assert.equal(seats.size, SIZE);
  assert.deepEqual(createTournament({ ids: all, level: 'normal', seed: 5, debut: 'nadie' }), createTournament({ ids: all, level: 'normal', seed: 5 }));
});

test('en el tour tocan todos los recién abiertos, en las primeras fechas y de a uno; ni favoritos ni débiles', () => {
  const g = after(90, TOUR), { ids, debuts } = poolOf(TOUR, g);
  assert.equal(debuts.length, 6);
  for (let seed = 1; seed <= 200; seed++) for (const n of [0, 1, 3, 6]) for (const champion of [null, 'ruby', 'ernest']) {
    const late = debuts.slice(0, n), l = league.createLeague({ ids, debuts: late, level: 'normal', seed, champion }), known = late.filter((id) => id !== champion);
    assert.ok(league.restoreLeague(copy(l), rosterOf(TOUR), Object.keys(LEVELS)));
    if (champion) assert.equal(league.tierOf(l, champion), 'favorito');
    assert.deepEqual(Object.values(l.tiers).toSorted().join(), [...Array(10).fill('debil'), ...Array(4).fill('favorito')].join());
    const when = known.map((id) => Array.from({ length: league.DATES }, (_, d) => d).find((d) => league.rivalsOf(l, d).includes(id)));
    assert.deepEqual(when, [0, 2, 4, 6, 8, 10].slice(0, known.length));
    for (const id of known) assert.equal(league.tierOf(l, id), 'mediano');
  }
  // Sin nadie nuevo, y con uno conocido, también salen al azar: ni siempre ni nunca.
  const seen = Object.keys(NEEDS[TOUR]).reduce(addSeen, g), times = Array.from({ length: 200 }, (_, seed) => newLeague({ level: 'normal' }, null, seed, '', poolOf(TOUR, seen)).seats.includes('octavia')).filter(Boolean).length;
  assert.ok(times > 130 && times < 195, String(times));
});

test('a quien ya se conoció no se le presenta de nuevo ni se le cierra la puerta', () => {
  const g = addSeen(after(1, TORNEO), 'paige');
  assert.deepEqual(poolOf(TORNEO, g).debuts, []);
  assert.ok(open(cleanGuests({ seen: ['winifred', 'nadie', 'ruby'] }), TORNEO).join() === 'winifred');
});

test('al juntar dos equipos no se pierde ni se cuenta dos veces, en cualquier orden', () => {
  const ipad = addSeen(after(4, TORNEO), 'paige'), phone = addPlayed(addPlayed(ipad, TORNEO, 'FONO'), TOUR, 'FONO'), more = after(2, TORNEO, ipad);
  for (const out of [joinGuests(more, phone), joinGuests(phone, more)]) {
    assert.deepEqual([playedIn(out, TORNEO), playedIn(out, TOUR), out.seen], [7, 1, ['paige']]);
    assert.deepEqual(joinGuests(out, more), out);
  }
  const [a, b] = [{ [GUESTS]: more }, { [GUESTS]: phone }];
  for (const sums of [null, sumsOf(a), {}]) assert.equal(playedIn(mergeProgress(a, b, sums)[GUESTS], TORNEO), 7);
  assert.deepEqual(mergeProgress(a, {}, sumsOf(a))[GUESTS], more, 'un avance de antes, que no lo trae, no lo borra');
});

test('lo dañado no rompe ni abre lo que no corresponde', () => {
  for (const bad of [null, 5, 'x', [], { base: 7, by: [], seen: 'paige' }, { base: { eliminatoria: -4, invertido: 1e99 }, by: { 'a b': { eliminatoria: 9 }, IPAD: null, FONO: { eliminatoria: '9' } }, seen: [null, 'gordon'] }]) for (const mode of MODES) assert.deepEqual(open(cleanGuests(bad), mode), []);
  assert.deepEqual(cleanProgress({ [GUESTS]: 'x' }), {});
});

test('un torneo o un tour a medias de una versión anterior sigue con los mismos rivales', () => {
  for (const f of readdirSync('tests/avances')) {
    const all = JSON.parse(readFileSync(`tests/avances/${f}`, 'utf8'));
    for (const [key, mode] of Object.entries(GAME_KEYS)) {
      const was = all[key]?.tournament?.slots ?? all[key]?.league?.seats;
      if (!was) continue;
      const now = openSave(mode, copy(all[key]));
      assert.deepEqual(now.tournament?.slots ?? now.league.seats, was, `${f} ${mode}`);
      assert.ok(!was.flat().some((id) => Object.hasOwn(NEEDS[mode], id)));
    }
  }
});

test('la presentación sólo dice lo que se sabe: nombre, oficio y estilo', () => {
  for (const mode of MODES) for (const id of Object.keys(NEEDS[mode])) { const c = getCharacter(id, mode); assert.ok(c.name && c.about && c.plays); assert.ok(c.about.length <= 28); }
});
