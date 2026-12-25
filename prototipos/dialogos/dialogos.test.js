// node --test prototipos/dialogos/dialogos.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { playMatch } from './partida.js';
import { Dialogue } from './motor.js';
import { SCENES } from './escenas.js';
import { Chronicle } from './hechos.js';
import { VOICES, CHATS, PLAIN_VOICE } from './voces.js';
import { measure, mixed, trio } from './medir.js';
import { createRng } from '../../js/engine/rng.js';
import { CHARACTERS } from '../../js/app/characters.js';
import { SKINS } from '../../js/app/skins.js';

const every = [...SCENES, ...CHATS], linesOf = (x) => [...(x.lines ?? []), ...(x.crowd ?? [])];
const general = every.flatMap((x) => [...linesOf(x), ...(x.answers ?? []).flatMap(linesOf)]);
const owned = Object.values(VOICES).flatMap(Object.values).flatMap((v) => Object.values(v.lines).flat());

test('las frases caben en el globo, no se repiten y no traen números inventados', () => {
  const all = [...general, ...owned];
  assert.deepEqual(all.filter((t, i) => all.indexOf(t) !== i), []);
  assert.deepEqual(all.filter((t) => t.length > 36), []);
  // Contar es cosa del motor ({veces}, {pts}): un número escrito a mano sería mentira casi siempre.
  const jokes = ['La dudé dos segundos, y mira', 'Edmund, me debe tres propinas'];
  assert.deepEqual(all.filter((t) => /(?<!\p{L})(dos|tres|cuatro|segunda|tercera)(?!\p{L})/iu.test(t) && !jokes.includes(t)), []);
});

test('cada voz contesta a escenas que existen, y sólo se nombra a alguien en su propio modo', () => {
  const ids = new Set(every.flatMap((x) => [x.id, ...(x.answers ? [`${x.id}:re`] : [])]));
  for (const [mode, cast] of Object.entries(VOICES)) for (const [id, v] of Object.entries(cast)) {
    assert.ok(CHARACTERS.some((c) => c.id === id) && (mode === 'clasica' || SKINS[mode][id]), `${mode}.${id}`);
    assert.deepEqual(Object.keys(v.lines).filter((x) => !ids.has(x)), [], id);
  }
  const names = [...CHARACTERS.map((c) => c.name), ...Object.values(SKINS).flatMap((m) => Object.values(m).map((c) => c.name))];
  const named = (t) => names.filter((n) => new RegExp(`(?<!\\p{L})${n}(?!\\p{L})`, 'u').test(t));
  assert.deepEqual([...SCENES.flatMap((x) => [...linesOf(x), ...(x.answers ?? []).flatMap(linesOf)]), ...owned].filter((t) => named(t).length), []);
  for (const x of CHATS) for (const t of x.lines) for (const n of named(t)) assert.ok(Object.values(SKINS[x.mode]).some((c) => c.name === n), t);
});

/** Juega y entrega cada frase junto a un registro de la partida llevado aparte del motor. */
function listen(setup, seed, name = 'Ana') {
  const d = new Dialogue({ rng: createRng(seed) }), log = [], voice = [], rounds = [];
  const { game } = playMatch({ ...setup, name }, (e, s, t) => {
    if (e.type === 'deal') rounds.push(t);
    if (e.type === 'luisa') voice.push([t, e.until]);
    else log.push({ ...e, t, round: s.roundIndex, hands: s.hands.map((h) => h.length), down: s.downTurn.slice(), points: s.result?.points, turnCount: s.turnCount });
    d.on(e, s, t);
  });
  return { d, log, voice, rounds, game };
}

test('nunca hay dos globos a la vez, ni uno encima de Luisa, ni un comentario a destiempo', () => {
  for (let g = 0; g < 120; g++) {
    const { d, voice, rounds } = listen(g % 2 ? trio(g) : mixed(g), g);
    d.said.forEach((x, i) => {
      if (i) assert.ok(x.at >= d.said[i - 1].to, `"${x.text}" tapa a "${d.said[i - 1].text}"`);
      assert.ok(!voice.some(([a, b]) => x.at < b && x.to > a), `"${x.text}" pisa a Luisa`);
      assert.ok(!/[{}]|undefined|null/.test(x.text) && x.text.length <= 42, x.text);
      if (x.re === null) assert.ok(x.at - x.asked <= 5000, `"${x.text}" llega tarde`);
    });
    rounds.forEach((from, i) => { const n = d.said.filter((x) => x.at >= from && x.at < (rounds[i + 1] ?? Infinity) && x.re === null).length; assert.ok(n <= 9, `${n} en una ronda`); });
  }
});

test('lo que se recuerda es cierto: cada cuenta y cada carta regalada se comprueba contra el registro', () => {
  const seen = {};
  for (let g = 0; g < 200; g++) {
    const { d, log, game } = listen(g % 2 ? trio(g) : mixed(g), 50 + g), seatOf = (n) => game.state.players.findIndex((p) => p.name === n);
    for (const x of d.said) {
      if (x.re !== null) { assert.ok(x.seat !== x.re && x.seat > 0); continue; }
      seen[x.scene] = (seen[x.scene] ?? 0) + 1;
      const at = log.findLastIndex((e) => e.t === x.asked && !(e.type === 'turn' && x.scene !== 'lateOnce' && x.scene !== 'lateLong' && !x.scene.startsWith('chat'))), e = log[at], round = log.filter((l, i) => i <= at && l.round === e.round);
      const gifts = (from, to) => round.filter((l) => l.type === 'drew' && l.from === 'discard' && l.giver === from && l.player === to).length;
      const counted = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho'].findIndex((w, i) => i > 1 && x.line.includes('{veces}') && new RegExp(`(?<!\\p{L})${w}(?!\\p{L})`, 'iu').test(x.text));
      const ends = log.filter((l, i) => i <= at && l.type === 'roundEnd');
      const say = `"${x.text}" (${x.scene})`;
      if (counted > 1 && /^fed/.test(x.scene)) assert.equal(gifts(e.giver, e.player), counted, say);
      if (x.scene === 'fedYouAgain') assert.ok(e.giver === x.seat && e.player === 0 && gifts(x.seat, 0) >= 2, say);
      if (x.scene === 'heFedYou') assert.ok(e.giver === seatOf(game.state.players[x.about].name) && e.giver !== x.seat && gifts(e.giver, 0) >= 2, say);
      if (/FedBy/.test(x.scene)) {
        const took = round.findLast((l) => l.type === 'drew' && l.player === e.player);
        assert.ok(took.from === 'discard' && e.cards.includes(took.card.id) && took.giver === { downFedByMe: x.seat, downFedByOther: x.about, iDownFedByYou: 0, heDownFedByYou: 0 }[x.scene], say);
      }
      if (/WonAgain|youStreak/.test(x.scene)) { const who = /^you/.test(x.scene) ? 0 : x.seat; let n = 0; while (ends.at(-1 - n)?.winner === who) n++; assert.ok(n >= 2 && (counted < 2 || n === counted), say); }
      if (/OneStuck/.test(x.scene)) { const who = /^you/.test(x.scene) ? 0 : x.seat, own = round.filter((l) => l.type === 'discarded' && l.player === who); let n = 0; while (own.at(-1 - n)?.hands[who] === 1) n++; assert.ok(n >= 2 && (counted < 2 || n === counted), say); }
      if (/^boast(Paid|Lost)/.test(x.scene)) { assert.ok(d.said.some((b) => b.scene === 'boast' && b.seat === x.seat && b.at < x.at && log.find((l) => l.t === b.asked).round === e.round), say); assert.equal(e.winner === x.seat, x.scene === 'boastPaid', say); }
      if (x.scene === 'soClose') assert.ok(e.hands[x.seat] === 1 && e.winner === 0, say);
      if (x.scene === 'stuck') assert.ok(e.points[x.seat] === Math.max(...e.points) && (!/\d/.test(x.text) || x.text.includes(String(e.points[x.seat]))), say);
      if (/^(youDown|youOpen|down)/.test(x.scene)) assert.ok(e.type === 'laidDown' && e.player === 0, say);
      if (x.scene === 'heDown' || x.scene === 'youDown') assert.ok(e.down[x.seat] === null, `${say}: ya se había bajado`);
    }
  }
  const rare = /Joker|^slow|boast(Paid|Lost)|^downFast|^nobody/; // dependen de la suerte o del reloj
  assert.deepEqual(every.map((x) => x.id).filter((id) => !seen[id] && !rare.test(id)), [], 'todas las escenas llegan a salir');
  if (process.env.VER) console.log(seen);
});

test('la carta regalada sólo cuenta si está entre las que se bajaron', () => {
  const s = { players: [{}, {}, {}], rounds: ['2t', '3t'], roundIndex: 0, scores: [], downTurn: [null, null, null], hands: [[1], [1], [1]], turnCount: 5, scoring: 'torneo' };
  for (const [cards, fed] of [[[7, 8], 'me'], [[8, 9], undefined]]) {
    const m = new Chronicle();
    m.on({ type: 'deal' }, s); m.on({ type: 'drew', player: 0, from: 'discard', giver: 1, card: { id: 7 } }, s);
    const f = m.on({ type: 'laidDown', player: 0, cards }, { ...s, downTurn: [5, null, null] });
    assert.equal(m.seenBy(1, f).fed, fed);
  }
});

test('una escena o un personaje nuevos funcionan sin tocar el motor', () => {
  const scene = { id: 'prueba', weight: 200, when: { on: 'laidDown', actor: 'you' }, lines: ['Frase nueva'] };
  const voices = { torneo: { oliver: { ...PLAIN_VOICE, lines: { prueba: ['Frase de Theo'] } } } };
  const d = new Dialogue({ rng: createRng(3), scenes: [scene], voices });
  playMatch({ cast: ['oliver', 'grace'], scoring: 'torneo', seed: 77 }, (e, s, t) => d.on(e, s, t));
  assert.deepEqual(new Set(d.said.map((x) => x.line)), new Set(['Frase nueva', 'Frase de Theo']));
});

test('no estorba más que hoy', () => {
  const { hoy, nuevo } = measure(120, trio), n = (x) => parseFloat(x);
  assert.ok(n(nuevo['segundos con un globo a la vista, por ronda']) < n(hoy['segundos con un globo a la vista, por ronda']));
  assert.ok(n(nuevo['veces que se abre la boca, por ronda']) < n(hoy['veces que se abre la boca, por ronda']));
});

test('con la misma semilla, la misma conversación', () => {
  const run = () => listen(trio(4), 8).d.said.map((x) => `${x.at} ${x.text}`);
  assert.deepEqual(run(), run());
});
