// La visita de Tessa los sábados: cuándo viene, qué avisa, cómo se junta entre equipos y lo que dice jugando de pareja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { getCharacter, isVisitor, portrait, rosterOf } from '../js/people/characters.js';
import { mergeProgress } from '../js/save/merge.js';
import { isSound } from '../js/save/sound.js';
import { cleanProgress } from '../js/save/progress.js';
import { KEYS, VISIT } from '../js/save/parts.js';
import { createRng } from '../js/engine/rng.js';
import { visitLine } from '../js/letters/compose.js';
import { pairTalk } from '../js/modes/parejas/talk/index.js';
import { playWith, ready } from '../js/pairs/ai/index.js';
import { mateOf, sidesOf } from '../js/pairs/teams.js';
import { Dialogue } from '../js/talk/dialogue.js';
import { MAX_LENGTH } from '../js/talk/phrases.js';
import { TESSA_ID, Visit } from '../js/tessa/index.js';
import { noticeLines, PARTNER, partnerEnd, partnerLine, voice } from '../js/tessa/partner.js';
import { POSES } from '../js/tessa/poses.js';
import { showsFor } from '../js/tessa/ui/talk.js';
import { cleanVisit, dayOf, daysUntil, joinVisits, noticeFor } from '../js/tessa/visit.js';
import { TESSA, tessaLines } from '../js/tessa/voice.js';
import { follow } from './partida.js';

// 2027: el 2 de enero es sábado.
const at = (day, hour = 12, minute = 0) => new Date(2027, 0, day, hour, minute).getTime(), SAT = 9, SUN = 10;
/** La visita, con el día que se quiera. */
function visiting(day, { started = true, saved = null } = {}) {
  const box = { now: at(day), started, saved };
  box.visit = new Visit({ load: () => box.saved, save: (x) => { box.saved = JSON.parse(JSON.stringify(x)); }, started: () => box.started, now: () => box.now });
  box.go = (d, hour) => { box.now = at(d, hour); };
  return box;
}

// ── Cuándo ──

test('viene los sábados, todo el día, y nunca antes de terminar la primera ciudad del Tour', () => {
  for (let d = 1; d <= 31; d++) {
    const { visit } = visiting(d), saturday = new Date(2027, 0, d).getDay() === 6;
    assert.equal(visit.here, saturday, `día ${d}`);
    assert.equal(visit.days, daysUntil(at(d)));
    assert.equal(visit.days === 0, saturday);
    assert.equal(new Date(2027, 0, d + visit.days).getDay(), 6);
    const none = visiting(d, { started: false });
    assert.deepEqual([none.visit.here, none.visit.days, none.visit.notice, none.visit.seated, none.saved], [false, null, null, false, null]);
  }
  for (const hour of [0, 23]) { const x = visiting(SAT); x.go(SAT, hour); assert.ok(x.visit.here); }
});

test('el sábado avisa una vez; el domingo da las gracias o dice que será para la próxima', () => {
  const x = visiting(4); // un lunes
  assert.equal(x.visit.notice, null);
  x.go(SAT, 9);
  assert.equal(x.visit.notice, 'today');
  assert.equal(x.visit.notice, 'today', 'mientras no se muestre, sigue pendiente');
  x.visit.told();
  assert.equal(x.visit.notice, null);
  x.go(SUN);
  assert.equal(x.visit.notice, 'missed');
  x.visit.told();
  assert.equal(x.visit.notice, null);
  x.go(SUN + 1);
  assert.equal(x.visit.notice, null);
  x.go(SAT + 7);
  x.visit.told();
  x.visit.played();
  x.go(SUN + 7, 2);
  assert.equal(x.visit.notice, null, 'de madrugada todavía es la noche del sábado');
  x.go(SUN + 7, 10);
  assert.equal(x.visit.notice, 'thanks');
  x.go(SUN + 14, 10);
  assert.equal(x.visit.notice, 'missed', 'lo de la semana pasada no cuenta');
});

test('quien la conoce recién hoy no se la perdió ayer, y si un domingo no se abre el juego, no llega nada atrasado', () => {
  assert.equal(visiting(SUN).visit.notice, null);
  assert.equal(noticeFor({ since: dayOf(at(SAT)) }, at(SUN)), 'missed');
  const x = visiting(SAT);
  x.visit.played();
  x.go(SUN + 1);
  assert.equal(x.visit.notice, null);
});

test('se la elige por el día: al otro sábado hay que elegirla de nuevo', () => {
  const x = visiting(SAT);
  assert.ok(!x.visit.seated);
  x.visit.seat(true);
  assert.ok(x.visit.seated);
  x.visit.seat(false);
  assert.ok(!x.visit.seated);
  x.visit.seat(true);
  for (const d of [SUN, SAT + 7]) { x.go(d); assert.ok(!x.visit.seated); }
  x.go(SUN);
  x.visit.played();
  assert.equal(x.saved.played, undefined, 'sólo cuenta en sábado');
});

test('lo guardado viaja con el avance, aguanta daños y se junta entre dos equipos', () => {
  assert.ok(KEYS.includes(VISIT));
  for (const bad of [null, 5, [], 'x', { since: -1, told: 'ayer', sat: 0, played: 1.5 }]) assert.deepEqual(cleanVisit(bad), {});
  const a = { since: 20600, told: 20642 }, b = { since: 20610, played: 20642, sat: 20642 };
  assert.deepEqual(joinVisits(a, b), { since: 20600, told: 20642, sat: 20642, played: 20642 });
  assert.deepEqual(joinVisits(a, b), joinVisits(b, a));
  assert.deepEqual(mergeProgress({ [VISIT]: a }, { [VISIT]: b }, {})[VISIT], joinVisits(a, b));
  assert.deepEqual(cleanProgress({ [VISIT]: { ...a, otra: 1 } })[VISIT], a);
  assert.equal(cleanProgress({ [VISIT]: 'x' })[VISIT], undefined);
});

test('las cartas dicen en pocas palabras cuándo pasa', () => {
  assert.deepEqual([null, 0, 1, 2, 6].map(visitLine), ['', '¡Hoy estoy en tu ciudad!', '¡Mañana paso por tu ciudad!', 'En 2 días paso por tu ciudad.', 'En 6 días paso por tu ciudad.']);
});

// ── Quién ──

test('juega sólo en Parejas, no se abre ni gana estrellas, y su partida guardada se puede seguir cualquier día', () => {
  assert.ok(isVisitor(TESSA_ID, 'torneo') && !isVisitor(TESSA_ID, 'clasica'));
  assert.equal(getCharacter(TESSA_ID, 'torneo').name, 'Tessa');
  assert.equal(getCharacter(TESSA_ID, 'clasica'), undefined);
  assert.ok(existsSync(portrait(TESSA_ID, 'torneo')));
  assert.ok(!rosterOf('torneo').includes(TESSA_ID));
  const [scarlett, winston] = rosterOf('torneo'), { game } = play(3, [scarlett, TESSA_ID, winston], () => {});
  assert.equal(game.state.phase, 'gameEnd');
  assert.ok(isSound(game.state));
});

// ── Lo que dice ──

/** Dura lo que dice la cabecera del archivo (mvhd), en ms. */
function lasts(file) { const b = readFileSync(file), i = b.indexOf('mvhd') + 4, long = b[i] === 1; return long ? Number(b.readBigUInt64BE(i + 24)) / b.readUInt32BE(i + 20) * 1000 : b.readUInt32BE(i + 16) / b.readUInt32BE(i + 12) * 1000; }

test('cada frase tiene su audio y su pose, cabe, no nombra a nadie, y alcanza a oírse mientras se ve', () => {
  const tour = Object.fromEntries(Object.keys(TESSA).flatMap(tessaLines).map((x) => [x.id, x.text])), ids = PARTNER.map((x) => x.id);
  assert.ok(PARTNER.length > 80);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(PARTNER.map((x) => x.text)).size, ids.length);
  for (const { id, text, file } of PARTNER) {
    assert.ok(existsSync(file), file);
    assert.ok(text.length <= MAX_LENGTH, text);
    assert.ok(!/[{}]|copa|liga/i.test(text), text);
    assert.ok(!tour[id] || tour[id] === text, `${id} ya es otra frase en el Tour`);
    const ms = lasts(file);
    assert.ok(ms > 700 && ms + 100 < showsFor(text), `${id}: ${Math.round(ms)} ms`);
  }
  for (const text of Object.values(voice.lines).flat()) assert.ok(POSES.includes(partnerLine(text).pose), text);
  for (const how of ['win', 'lose', 'tie']) assert.ok(partnerEnd(how).length, how);
  for (const what of ['aqui', 'vamos', 'gracias', 'el-sabado']) assert.ok(noticeLines(what).length, what);
});

const BOARD = rosterOf('torneo'), MATE = mateOf(0);
/** Una partida con ella, como la de la mesa: pregunta antes de bajarse y a veces se le dice que no. */
function play(g, cast, on, d = null) {
  const rng = createRng(g + 99), choose = (p, game, cpus, tell) => {
    const view = game.view(p), mate = game.state.hands[mateOf(p)], person = p === MATE, plan = person ? ready(cpus[p], view, mate) : null, told = plan ? rng() < .7 : null;
    if (told === false) tell({ type: 'waited' });
    return playWith(cpus[p], view, mate, { told, person });
  };
  return follow(d ?? new Dialogue({ rng: createRng(g), ...pairTalk() }), { cast, scoring: 'torneo', tally: g % 2 ? 'clasico' : 'copa', seed: 100 + g, slow: true, choose }, on);
}

test('jugando habla unas ocho veces por partida, nunca dos seguidas, sin repetirse, y todo lo que dice es suyo y cierto', () => {
  const own = new Set(Object.values(voice.lines).flat()), times = [], heard = new Set();
  let used = [];
  const TRUE = {
    ourLead: (s) => sidesOf(s).find((x) => x.players.includes(0)).place === 1, behind: (s) => sidesOf(s).find((x) => x.players.includes(0)).place > 1,
    mateDown: (s, e) => e.type === 'laidDown' && e.player === 0 && s.downTurn[MATE] === null, mateBoth: (s, e) => e.type === 'laidDown' && e.player === 0 && s.downTurn[MATE] !== null, bothDown: (s, e) => e.type === 'laidDown' && e.player === MATE && s.downTurn[0] !== null, iDownFirst: (s, e) => e.player === MATE && s.downTurn.filter((x) => x !== null).length === 1,
    mateOne: (s, e) => e.player === 0 && s.hands[0].length === 1, iOne: (s) => s.hands[MATE].length === 1, mateWon: (s) => s.result.winner === 0, iWonMate: (s) => s.result.winner === MATE, foeWon: (s) => [1, 3].includes(s.result.winner), nobody: (s) => s.result.winner === null,
    foeDown: (s, e) => e.type === 'laidDown' && [1, 3].includes(e.player), foeOne: (s, e) => [1, 3].includes(e.player) && s.hands[e.player].length === 1,
    last: (s) => s.roundIndex === s.rounds.length - 1, lastTight: (s) => s.roundIndex === s.rounds.length - 1, readyMate: (s) => s.roundIndex > 0,
  };
  for (let g = 0; g < 24; g++) {
    const before = [...used], d = new Dialogue({ rng: createRng(g + 1), today: () => new Date(2027, 0, SAT, 17), used, onUse: (u) => { used = u; }, ...pairTalk() }), checked = new Set();
    play(g, [BOARD[g % 18], TESSA_ID, BOARD[(g + 7) % 18]], (e, s) => {
      for (const x of [...d.director.waiting, ...d.said]) if (x.seat === MATE && !checked.has(x)) { checked.add(x); assert.ok(TRUE[x.scene]?.(s, e) ?? true, `${x.scene}: «${x.text}»`); }
    }, d);
    const said = d.said.filter((x) => x.seat === MATE);
    times.push(said.length);
    said.forEach((x, i) => { assert.ok(own.has(x.text), x.text); heard.add(x.scene); if (i) assert.ok(x.at - said[i - 1].to >= voice.rest, `${Math.round(x.at - said[i - 1].to)} ms`); });
    assert.equal(new Set(said.map((x) => x.text)).size, said.length, 'en una partida no repite');
    if (g) assert.ok(said.filter((x) => before.slice(-60).includes(x.line)).length <= 1, 'ni lo que dijo en la anterior');
  }
  const mean = times.reduce((a, b) => a + b) / times.length;
  assert.ok(mean > 6 && mean < 10.5 && Math.max(...times) <= voice.most, `${mean} por partida: ${times}`);
  assert.ok(heard.size > 22, `${heard.size} momentos distintos`);
});
