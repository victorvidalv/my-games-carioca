// Qué dicen los diarios (journal.js): cuánto juega cada persona, a qué, cuándo, qué termina y dónde lo deja. Sólo lee. Cómo se muestra está en server/estudio.js.
const HOUR = 3600000, DAY = 24 * HOUR;
const FULL = 8; // rondas de una partida entera: ahí la ronda 3 es siempre la misma

const local = (at, zone) => new Date(at + zone * 60000); // sus partes se leen con getUTC…
const middle = (list) => { const x = list.toSorted((a, b) => a - b), i = x.length >> 1; return !x.length ? null : x.length % 2 ? x[i] : (x[i - 1] + x[i]) / 2; };
const tally = (list, key) => { const out = {}; for (const x of list) for (const k of [key(x)].flat()) if (k !== null && k !== undefined) out[k] = (out[k] ?? 0) + 1; return out; };
const group = (list, key) => { const out = new Map(); for (const x of list) { const k = key(x); if (!out.has(k)) out.set(k, []); out.get(k).push(x); } return out; };

/** Las partidas, una sola vez cada una aunque se haya seguido en otro equipo. from: sólo lo jugado desde esa hora. */
export function readGames(db, { owner = null, from = 0 } = {}) {
  const spells = group(db.prepare('SELECT * FROM spells ORDER BY start').all(), (x) => `${x.owner} ${x.device} ${x.n}`);
  const rows = db.prepare('SELECT * FROM games WHERE stop >= ? AND (? IS NULL OR owner = ?) ORDER BY start').all(from, owner, owner);
  return [...group(rows, (x) => `${x.owner} ${x.id}`).values()].map((parts) => {
    const last = parts.reduce((a, b) => (b.stop > a.stop ? b : a)), ended = parts.find((x) => x.result === 'won' || x.result === 'lost'), { points, rivals, more, ...rest } = ended ?? last, json = (x) => (x ? JSON.parse(x) : null);
    return {
      ...rest, start: parts[0].start, stop: last.stop, time: parts.reduce((sum, x) => sum + x.time, 0), result: ended?.result ?? last.result, late: parts.some((x) => x.late),
      points: json(points) ?? [], rivals: json(rivals) ?? [], more: json(more) ?? {},
      spells: parts.flatMap((x) => (spells.get(`${x.owner} ${x.device} ${x.n}`) ?? []).map((s) => ({ ...s, zone: x.zone }))),
    };
  });
}
/** El nombre que se puso, o ''. */
export function nameOf(db, owner) { const row = db.prepare('SELECT about FROM copies WHERE owner = ? ORDER BY rev DESC LIMIT 1').get(owner); return row ? JSON.parse(row.about).name : ''; }
export const readNotes = (db, { owner = null, from = 0 } = {}) => db.prepare('SELECT * FROM notes WHERE at >= ? AND (? IS NULL OR owner = ?) ORDER BY at').all(from, owner, owner);

/** Cómo va un montón de partidas. typical: ms que toma una terminada, la del medio. */
export function sumUp(games) {
  const is = (result) => games.filter((x) => x.result === result), done = [...is('won'), ...is('lost')];
  return { games: games.length, done: done.length, won: is('won').length, left: is('left').length, open: is(null).length, time: games.reduce((sum, x) => sum + x.time, 0), typical: middle(done.filter((x) => !x.late).map((x) => x.time)) };
}
const sumBy = (games, key) => Object.fromEntries([...group(games, key)].map(([k, list]) => [k, sumUp(list)]).sort(([, a], [, b]) => b.time - a.time));

const PARTS = [['madrugada', 6], ['mañana', 12], ['tarde', 19], ['noche', 24]];
const WEEK = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** Cuándo se juega, por el rato en que se empezó: { days, sittings, sitting, parts: { noche: ms }, week: { sábado: ms }, hours: [ms por cada hora] }. sitting: cuánto dura un rato, el del medio. */
function when(games) {
  const all = games.flatMap((x) => x.spells).sort((a, b) => a.start - b.start), parts = {}, week = {}, hours = Array(24).fill(0), days = new Set(), sat = [];
  let until = 0;
  for (const { start, stop, zone, time } of all) {
    const at = local(start, zone), hour = at.getUTCHours(), part = PARTS.find(([, to]) => hour < to)[0], day = WEEK[at.getUTCDay()];
    parts[part] = (parts[part] ?? 0) + time; week[day] = (week[day] ?? 0) + time; hours[hour] += time;
    days.add(at.toISOString().slice(0, 10));
    if (start - until < 10 * 60000 && sat.length) sat[sat.length - 1] += time; else sat.push(time); // una partida tras otra es el mismo rato
    until = Math.max(until, stop);
  }
  return { days: days.size, sittings: sat.length, sitting: middle(sat), parts, week, hours };
}

/** En cada ronda de las partidas enteras, cuántas veces la cerró la persona: [{ round, played, closed, points: los que le quedaron en promedio }]. Sólo quien cierra queda en 0. */
function roundsOf(games) {
  const full = games.filter((x) => x.rounds === FULL && x.mode !== 'solitario');
  return Array.from({ length: FULL }, (_, i) => {
    const mine = full.map((x) => x.points[i]?.[0]).filter(Number.isFinite);
    return { round: i + 1, played: mine.length, closed: mine.filter((n) => n === 0).length, points: mine.length ? Math.round(mine.reduce((a, b) => a + b, 0) / mine.length) : null };
  });
}

/** Lo que se sabe de unas partidas y unos apuntes, sean de una persona o de todas. */
export function study(games, notes) {
  const solo = games.filter((x) => x.mode === 'solitario'), table = games.filter((x) => x.mode !== 'solitario'), of = (kind) => notes.filter((x) => x.kind === kind);
  return {
    ...sumUp(games), first: games[0]?.start ?? null, last: games.length ? Math.max(...games.map((x) => x.stop)) : null, when: when(games),
    modes: sumBy(games, (x) => x.mode), levels: sumBy(games, (x) => `${x.mode} ${x.level} ${x.tally}`), kits: sumBy(games, (x) => x.kit),
    /** Dónde quedó lo que no se terminó: { 'modo ronda': veces }. */
    dropped: tally(table.filter((x) => x.result === 'left'), (x) => `${x.mode} ${x.round}`),
    /** Hasta dónde se llega en cada tour y cada torneo: { 'modo paso': cuántos }. */
    legs: tally([...group(games.filter((x) => x.run), (x) => `${x.owner} ${x.mode} ${x.run}`).values()], (list) => `${list[0].mode} ${Math.max(...list.map((x) => x.step))}`),
    rounds: roundsOf(table), rivals: Object.fromEntries([...group(table.flatMap((x) => x.rivals.map((id) => ({ id: `${x.mode} ${id}`, x }))), ({ id }) => id)].map(([id, list]) => [id, sumUp(list.map(({ x }) => x))]).sort(([, a], [, b]) => b.games - a.games)),
    solo: { hinted: solo.filter((x) => x.more.hints > 0).length, undid: solo.filter((x) => x.more.undos > 0).length, dares: solo.filter((x) => x.more.dare).length, short: solo.filter((x) => x.more.free).length, games: solo.length },
    notes: { prizes: of('prize').length, people: of('person').length, songs: of('song').length, letters: of('letter').length, replies: tally(of('reply'), (x) => x.what), visits: tally(of('visit'), (x) => x.what), lost: of('lost').reduce((sum, x) => sum + Number(x.what), 0) },
  };
}
/** Todo, por persona: [{ owner, ...study }], de quien más juega a quien menos. */
export function studyAll(db, { from = 0, now = Date.now(), days = null } = {}) {
  const since = days ? now - days * DAY : from, games = group(readGames(db, { from: since }), (x) => x.owner), notes = group(readNotes(db, { from: since }), (x) => x.owner);
  return [...new Set([...games.keys(), ...notes.keys()])].map((owner) => ({ owner, ...study(games.get(owner) ?? [], notes.get(owner) ?? []) })).sort((a, b) => b.time - a.time);
}
