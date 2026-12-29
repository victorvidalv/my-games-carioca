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
import { TABLE } from '../js/tessa/table-lines.js';
import { TESSA_ID, Visit } from '../js/tessa/index.js';
import { CALL_LINES } from '../js/tessa/call.js';
import { SATURDAY_LINES } from '../js/tessa/friend.js';
import { noticeLines, PARTNER, partnerEnd, partnerLine, voice } from '../js/tessa/partner.js';
import { POSES } from '../js/tessa/poses.js';
import { showsFor } from '../js/tessa/ui/talk.js';
import { cleanVisit, daysUntil, isVisiting, joinVisits, noticeFor } from '../js/tessa/visit.js';
import { dayOf } from '../js/week/calendar.js';
import { TESSA, tessaLines } from '../js/tessa/voice.js';
import { follow } from './partida.js';

// 2027: el 2 de enero es sábado.
// Todo en hora de Chile, que en enero va tres horas atrás de la de Londres.
const at = (day, hour = 12, minute = 0) => Date.UTC(2027, 0, day, hour + 3, minute), SAT = 9, SUN = 10;
/** La visita, con el día que se quiera. */
function visiting(day, { started = true, saved = null } = {}) {
  const box = { now: at(day), started, saved };
  box.visit = new Visit({ load: () => box.saved, save: (x) => { box.saved = JSON.parse(JSON.stringify(x)); }, started: () => box.started, now: () => box.now });
  box.go = (d, hour) => { box.now = at(d, hour); };
  return box;
}

// ── Cuándo ──

test('viene los sábados de 8 a 23, y nunca antes de terminar la primera ciudad del Tour', () => {
  for (let d = 1; d <= 31; d++) {
    const { visit } = visiting(d), saturday = new Date(2027, 0, d).getDay() === 6;
    assert.equal(visit.here, saturday, `día ${d}`);
    assert.equal(visit.days, daysUntil(at(d)));
    assert.equal(visit.days === 0, saturday);
    assert.equal(new Date(2027, 0, d + visit.days).getDay(), 6);
    const none = visiting(d, { started: false });
    assert.deepEqual([none.visit.here, none.visit.days, none.visit.notice, none.visit.seated, none.saved], [false, null, null, false, null]);
  }
  const x = visiting(SAT), when = (day, hour, minute = 0) => { x.now = at(day, hour, minute); return [x.visit.here, x.visit.days, x.visit.notice]; };
  x.saved = { since: 20000 };
  assert.deepEqual(when(SAT, 0), [false, 0, null]);
  assert.deepEqual(when(SAT, 7, 59), [false, 0, null]);
  assert.deepEqual(when(SAT, 8), [true, 0, 'today']);
  assert.deepEqual(when(SAT, 22, 59), [true, 0, 'today']);
  assert.deepEqual(when(SAT, 23), [false, 7, null], 'quien recién abre a esa hora no la vio: no hay de qué despedirse');
  assert.deepEqual(when(SUN, 10), [false, 6, 'missed']);
});

test('el viernes, y sólo el viernes, avisa que mañana viene; y sólo a quien ya la conoce', () => {
  const x = visiting(1), eve = (day, hour) => { x.now = at(day, hour); return x.visit.eve; }, saturday = Date.UTC(2027, 0, SAT) / 864e5;
  for (let d = 1; d <= 31; d++) assert.equal(eve(d, 12) !== null, new Date(2027, 0, d).getDay() === 5, `día ${d}`);
  assert.deepEqual([[SAT - 2, 23], [SAT - 1, 5], [SAT - 1, 6], [SAT - 1, 23], [SAT, 5], [SAT, 6], [SAT, 8]].map(([d, h]) => eve(d, h)), [null, null, saturday, saturday, saturday, null, null], 'el día parte y termina a las 6, como los eventos');
  x.started = false;
  assert.equal(eve(SAT - 1, 12), null);
});

test('la hora es la de Chile, en invierno y en verano, esté donde esté el equipo', () => {
  assert.ok(isVisiting(Date.UTC(2027, 0, SAT, 11)) && !isVisiting(Date.UTC(2027, 0, SAT, 10, 59)), 'enero: tres horas');
  assert.ok(isVisiting(Date.UTC(2027, 0, SUN, 1, 59)) && !isVisiting(Date.UTC(2027, 0, SUN, 2)), 'en Londres ya es domingo y allá sigue siendo sábado');
  assert.ok(isVisiting(Date.UTC(2027, 6, 10, 12)) && !isVisiting(Date.UTC(2027, 6, 10, 11, 59)), 'julio: cuatro');
  // El sábado en que se atrasa el reloj y el que se adelanta: siguen siendo quince horas
  for (const [m, d] of [[3, 3], [8, 4]]) { let hours = 0; for (let k = 0; k < 72; k++) if (isVisiting(Date.UTC(2027, m, d - 1, k))) hours++; assert.equal(hours, 15, `${d}/${m + 1}`); }
});

test('el sábado avisa una vez; a las 23 se despide una vez, y el domingo cuenta cómo llegó', () => {
  const x = visiting(4); // un lunes
  assert.equal(x.visit.notice, null);
  x.go(SAT, 9);
  assert.equal(x.visit.notice, 'today');
  assert.equal(x.visit.notice, 'today', 'mientras no se muestre, sigue pendiente');
  x.visit.told('today');
  assert.equal(x.visit.notice, null);
  x.visit.played();
  x.go(SAT, 23);
  assert.equal(x.visit.notice, 'bye');
  x.visit.told('bye');
  assert.equal(x.visit.notice, null);
  x.go(SUN, 2);
  assert.equal(x.visit.notice, null);
  x.go(SUN);
  assert.equal(x.visit.notice, 'home', 'ya se despidieron: no se despide otra vez');
  x.visit.told('home');
  assert.equal(x.visit.notice, null);
  x.go(SUN + 1);
  assert.equal(x.visit.notice, null);
});

test('si no se alcanzó a despedir: esa misma noche todavía lo hace; el domingo manda el abrazo o, si no se jugó, será para la próxima', () => {
  const met = () => { const x = visiting(SAT); x.visit.notice; x.visit.told('today'); return x; }, y = met();
  y.go(SUN, 1);
  assert.equal(y.visit.notice, 'bye');
  y.visit.told('bye');
  assert.equal(y.saved.bye, dayOf(at(SAT)), 'queda anotado el sábado, aunque ya sea domingo');
  const z = met();
  z.visit.played();
  z.go(SUN, 7);
  assert.equal(z.visit.notice, 'thanks');
  const w = met();
  w.go(SUN, 7);
  assert.equal(w.visit.notice, 'missed');
  z.go(SUN + 7, 10);
  assert.equal(z.visit.notice, 'missed', 'lo de la semana pasada no cuenta');
});

test('si a las 23 se está jugando, espera hasta que se vuelva al inicio', () => {
  const x = visiting(SAT);
  x.visit.told('today');
  x.visit.seat(true);
  x.visit.stay(true);
  x.go(SAT, 23);
  assert.ok(x.visit.here && x.visit.seated);
  x.go(SUN, 1);
  assert.ok(x.visit.here && x.visit.seated, 'también pasada la medianoche');
  x.visit.stay(true); // la revancha, sin pasar por el inicio
  x.visit.played();
  assert.equal(x.saved.played, dayOf(at(SAT)));
  x.visit.stay(false);
  assert.ok(!x.visit.here && !x.visit.seated);
  assert.equal(x.visit.notice, 'bye');
  x.visit.stay(true); // y si después se sigue jugando, ya no está
  assert.ok(!x.visit.here);
  const late = visiting(SAT); // el viernes en la noche se empezó una partida que siguió hasta el sábado: no aparece en la mitad
  late.go(SAT - 1, 23); late.visit.stay(true); late.go(SAT, 0);
  assert.ok(!late.visit.here);
});

test('quien la conoce recién hoy no se la perdió ayer, y si un domingo no se abre el juego, no llega nada atrasado', () => {
  assert.equal(visiting(SUN).visit.notice, null);
  assert.equal(noticeFor({ since: dayOf(at(SAT)) }, at(SUN)), 'missed');
  assert.equal(noticeFor({ since: 20000, told: dayOf(at(SAT)), played: dayOf(at(SAT)) }, at(SUN)), 'thanks', 'lo que dejó guardado la 1.96, que no conocía la despedida');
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
  const tour = Object.fromEntries(Object.keys(TESSA).flatMap(tessaLines).map((x) => [x.id, x.text])), ids = PARTNER.map((x) => x.id), talks = new Set(Object.values(TABLE).flatMap(Object.keys)), LONG = 75;
  assert.ok(PARTNER.length > 80);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(PARTNER.map((x) => x.text)).size, ids.length);
  for (const { id, text, file } of PARTNER) {
    assert.ok(existsSync(file), file);
    assert.ok(text.length <= (talks.has(id) ? LONG : MAX_LENGTH), text);
    assert.ok(!/[{}]|copa|liga/i.test(text), text);
    assert.ok(!tour[id] || tour[id] === text, `${id} ya es otra frase en el Tour`);
    const ms = lasts(file);
    assert.ok(ms > 600 && ms + 100 < showsFor(text), `${id}: ${Math.round(ms)} ms`);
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

test('los sábados y las llamadas también se oyen: cada frase dura lo que toma decirla, y en la mesa se alcanza a oír mientras se ve', () => {
  for (const { text, file } of [...SATURDAY_LINES, ...CALL_LINES]) { const pace = text.length / lasts(file) * 1000; assert.ok(pace > 8 && pace < 20, `${file}: ${pace.toFixed(1)} letras por segundo`); }
  for (const { text, file } of CALL_LINES) assert.ok(lasts(file) + 100 < showsFor(text), `${file}: ${Math.round(lasts(file))} ms`);
});

test('jugando conversa toda la partida, con un descanso entre una y otra, sin repetirse, y todo lo que dice es suyo y cierto', () => {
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
    said.forEach((x, i) => { assert.ok(own.has(x.text), x.text); heard.add(x.scene); if (i && x.re === null) assert.ok(x.at - said[i - 1].to >= voice.rest, `${Math.round(x.at - said[i - 1].to)} ms`); });
    assert.equal(new Set(said.map((x) => x.text)).size, said.length, 'en una partida no repite');
    if (g) assert.ok(said.filter((x) => before.slice(-40).includes(x.line)).length <= 1, 'ni lo último que dijo en la anterior');
  }
  const mean = times.reduce((a, b) => a + b) / times.length;
  if (process.env.VER) console.log(mean, times);
  assert.ok(mean > 28 && mean < 46 && Math.max(...times) <= voice.most, `${mean} por partida: ${times}`);
  assert.ok(heard.size > 22, `${heard.size} momentos distintos`);
});
