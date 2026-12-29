// Lo que Tessa cuenta de su mano y de las cartas que pasan por la mesa, cuando es la pareja: que sea cierto justo cuando se oye, no sólo cuando se le ocurrió. También se prueban las que esperan su voz (tools/prueba/muestra.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { keyToCard } from '../js/engine/cards.js';
import { createRng } from '../js/engine/rng.js';
import { getRound } from '../js/engine/rules.js';
import { VOICES } from '../js/people/voices/index.js';
import { rosterOf } from '../js/people/characters.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { lacks } from '../js/pairs/ai/mate.js';
import { TESSA_ID } from '../js/tessa/index.js';
import { DRAFT } from '../js/tessa/draft.js';
import { BESIDE_LINES } from '../js/tessa/beside-lines.js';
import { voice } from '../js/tessa/partner.js';
import { TABLE } from '../js/tessa/table-lines.js';
import { CHEERS } from '../js/tessa/cheer.js';
import { ASIDES, TRIPS } from '../js/tessa/trips.js';
import { POSES } from '../js/tessa/poses.js';
import { PAIR_SCENES, pairTalk, scenes } from '../js/modes/parejas/talk/index.js';
import { MOODS } from '../js/modes/parejas/talk/replies.js';
import { inTwo, TESSA_SCENES } from '../js/modes/parejas/talk/tessa.js';
import { SAMPLE } from '../tools/prueba/muestra.js';
import { follow, pairPlay } from './partida.js';

const ME = 2, YOU = 0, LONG = 75, FOES = rosterOf('torneo'), { mesa, lado, llamada } = SAMPLE, TWO = inTwo(mesa);
const lines = { ...voice.lines };
for (const [id, list] of Object.entries(mesa)) lines[id] = [...(lines[id] ?? []), ...list.map(([text]) => text)];
const castWith = (own) => ({ ...VOICES, parejas: { ...VOICES.parejas, cast: { ...VOICES.parejas.cast, [TESSA_ID]: { ...voice, lines: own } } } });
// No todas las cartas tienen una frase con su nombre: para revisar cada número y cada pinta se completan todas.
const EVERY = Object.fromEntries(TESSA_SCENES.filter((x) => /-\d+$/.test(x.id)).map(({ id }) => [id, [`(${id})`]]));

/** Una partida entera. heard(x, s, log): cada frase suya en el momento en que sale, con la mesa de ese instante y las jugadas de la ronda. */
function play(g, heard, own = lines) {
  const d = new Dialogue({ rng: createRng(g + 1), today: () => new Date(2027, 0, 9, 17), ...pairTalk({ more: TWO, voices: castWith(own) }) }), tick = d.tick.bind(d);
  let state = null, log = [];
  d.tick = (t) => { const out = tick(t); for (const x of out) if (x.seat === ME) heard(x, state, log); return out; };
  const { ms } = follow(d, { cast: [FOES[g % 18], TESSA_ID, FOES[(g + 7) % 18]], scoring: 'torneo', tally: 'clasico', seed: 900 + g, slow: true, level: 'dificil', choose: pairPlay(g) }, (e, s) => {
    if (e.type === 'deal') log = [];
    log.push({ ...e, card: e.card ?? (e.type === 'discarded' ? s.discard.at(-1) : null) });
    state = s;
  });
  return { said: d.said.filter((x) => x.seat === ME), ms };
}

test('lo que conversa se puede oír: en escenas que existen, con cara, sin repetirse, sin nombres ni género de quien juega, y nada va en el juego publicado', () => {
  const ids = new Set([...PAIR_SCENES, ...scenes, ...TESSA_SCENES, ...TWO].map((x) => x.id));
  const all = [...[mesa, lado].flatMap((x) => Object.values(x).flat()), ...Object.values(TABLE).flatMap(Object.values), ...BESIDE_LINES.map((x) => [x.text, x.face])];
  const asides = [...Object.values(llamada).flatMap(Object.values), ...TRIPS.flatMap((t) => ASIDES.map((part) => t[part]).filter(Boolean))];
  assert.deepEqual([...Object.keys(mesa), ...Object.keys(TABLE)].filter((id) => !ids.has(id) && !MOODS.includes(id)), []);
  assert.deepEqual(DRAFT, { mesa: {}, lado: {}, llamada: {} });
  assert.deepEqual([...Object.keys(lado).filter((id) => !CHEERS.some((x) => x.id === id)), ...Object.keys(llamada).filter((id) => !TRIPS.some((x) => x.id === id)), ...Object.values(llamada).flatMap(Object.keys).filter((x) => !ASIDES.includes(x))], []);
  const texts = [...all.map(([text]) => text), ...asides];
  assert.equal(new Set(texts).size, texts.length);
  for (const [text, face] of [...all, ...asides.map((x) => [x, 'confio'])]) {
    assert.ok(text.length <= LONG && !/[{}\d]/.test(text), text);
    assert.ok(POSES.includes(face), `${text}: ${face}`);
    assert.ok(!/juntas|juntos|tranquil[ao]s?\b(?!\. Tranquilísima)|compañer[ao]|(vamos|somos|estamos) l[ao]s dos\b|nosotr[ao]s|preparad[ao]|sábado|miércoles/i.test(text), text);
  }
  assert.equal(new Set(TESSA_SCENES.map((x) => x.id)).size, TESSA_SCENES.length);
  assert.ok(TESSA_SCENES.every((x) => x.as === TESSA_ID) && !PAIR_SCENES.some((x) => x.as));
});

test('lo que dice de su mano y de cada carta es cierto cuando se oye, y nunca cuenta la de un rival', () => {
  const heard = {}, need = (s) => ({ needs: getRound(s.rounds[s.roundIndex]).needs, rules: s.rules }), near = (s, i = ME) => lacks(s.hands[i], need(s)), up = (s, i = ME) => s.downTurn[i] === null;
  const last = (log, type, who) => log.findLast((e) => e.type === type && who(e.player)), me = (p) => p === ME, you = (p) => p === YOU, foe = (p) => p % 2 === 1;
  // Con cuáles cartas se baja, contadas aparte: probándolas todas.
  const wants = (s) => Array.from({ length: 52 }, (_, k) => keyToCard(k)).filter((c) => !lacks([...s.hands[ME], c], need(s)));
  const jokers = (s) => s.hands[ME].filter((c) => c.joker).length;
  const TRUE = {
    startJoker: (s) => jokers(s) > 0, startGood: (s) => near(s) <= 1, startBad: (s) => near(s) >= 4,
    near1: (s) => up(s) && near(s) === 1, near2: (s) => up(s) && near(s) === 2, near3: (s) => up(s) && near(s) === 3, stillFar: (s) => up(s) && near(s) >= 4,
    twin: (s) => up(s) && s.hands[ME].some((c, i, h) => !c.joker && h.findIndex((d) => d.rank === c.rank && d.suit === c.suit) !== i), 'suit-': (s, l, n) => up(s) && s.hands[ME].filter((c) => c.suit === n).length >= 6, holdJoker: (s) => up(s) && jokers(s) > 0, faces: (s) => up(s) && s.hands[ME].filter((c) => c.rank >= 11).length >= 3,
    drewLast: (s, l) => last(l, 'drew', me).from === 'stock' && (!up(s) || !near(s)), drewJoker: (s, l) => last(l, 'drew', me).card.joker, drewHelps: (s, l) => last(l, 'drew', me).from === 'stock', drewNothing: (s, l) => last(l, 'drew', me).from === 'stock',
    missed: (s, l) => l.some((e) => e.type === 'discarded' && e.player !== ME && wants(s).some((c) => c.rank === e.card.rank && c.suit === e.card.suit)),
    snatched: (s, l) => { const e = last(l, 'drew', foe); return e.from === 'discard' && wants(s).some((c) => c.rank === e.card.rank && c.suit === e.card.suit); },
    youNear1: (s) => up(s, YOU) && near(s, YOU) === 1,
    mateOpen: (s) => !up(s, YOU) && s.downTurn.every((t, i) => i === YOU || t === null), mateLow: (s) => s.hands[YOU].length === 2, longRound: (s) => s.downTurn.every((t) => t === null) && s.turnCount >= 24,
    mateWonLast: (s) => s.scores.at(-1)[YOU] === 0, foeWonLast: (s) => s.scores.at(-1)[1] === 0 || s.scores.at(-1)[3] === 0, half: (s) => s.roundIndex === s.rounds.length / 2, mateTake: (s, l) => last(l, 'drew', you).from === 'discard',
    'needRank-': (s, l, n) => up(s) && wants(s).length > 0 && wants(s).every((c) => c.rank === n), 'needSuit-': (s, l, n) => up(s) && wants(s).length > 0 && wants(s).every((c) => c.suit === n),
    'pair-': (s, l, n) => up(s) && s.hands[ME].filter((c) => c.rank === n).length === 2 && need(s).needs.includes('trio'),
    'iDrop-': (s, l, n) => last(l, 'discarded', me).card.rank === n, 'mateDrop-': (s, l, n) => last(l, 'discarded', you).card.rank === n,
    'iTake-': (s, l, n) => { const e = last(l, 'drew', me); return e.from === 'discard' && e.card.rank === n; }, 'mateTake-': (s, l, n) => { const e = last(l, 'drew', you); return e.from === 'discard' && e.card.rank === n; },
    'foeTake-': (s, l, n) => { const e = last(l, 'drew', foe); return e.from === 'discard' && e.card.rank === n; }, 'iAdd-': (s, l, n) => last(l, 'laidOff', me).card.rank === n,
  };
  for (let g = 0; g < 36; g++) play(g, (x, s, log) => {
    const [, kind, n] = x.scene.match(/^(\w+)-(\d+)$/) ?? [], id = kind ? `${kind}-` : x.scene;
    heard[id] = (heard[id] ?? 0) + 1;
    if (TRUE[id]) assert.ok(TRUE[id](s, log, Number(n)), `partida ${g}, ronda ${s.roundIndex + 1}, ${x.scene}: «${x.text}»`);
  }, { ...EVERY, ...lines });
  if (process.env.VER) console.log(heard);
  assert.deepEqual(['near1', 'near2', 'needRank-', 'pair-', 'iDrop-', 'iTake-', 'iAdd-', 'mateDrop-', 'mateTake-', 'foeTake-', 'missed', 'drewLast', 'drewNothing', 'chat'].filter((id) => !heard[id]), [], 'todo esto llega a salir');
});

test('lo dicho en dos partes llega entero y en orden, y nada se repite en una partida', () => {
  let pairsHeard = 0;
  for (let g = 40; g < 60; g++) {
    const { said } = play(g, () => {});
    assert.equal(new Set(said.map((x) => x.text)).size, said.length);
    for (const x of said.filter((y) => /^dos-\d+b$/.test(y.scene))) { pairsHeard++; assert.ok(said.some((y) => y.scene === x.scene.slice(0, -1) && y.to < x.at), x.text); }
    const open = said.filter((x) => /^dos-\d+$/.test(x.scene)).length;
    assert.ok(said.filter((x) => /^dos-\d+b$/.test(x.scene)).length >= open - 1, 'a lo más queda una sin cerrar, si la partida se acabó');
  }
  assert.ok(pairsHeard > 2, String(pairsHeard));
});
