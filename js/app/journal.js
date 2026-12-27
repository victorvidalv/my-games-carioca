// El diario de lo que se juega, para poder estudiarlo después: { n, games: [partida], notes: [apunte] }. Vive en el equipo, sin conexión, y se va borrando a medida que el servicio lo recibe (cloud.js).
// No es parte del avance: si se pierde, no se pierde nada de lo ganado. Por eso tiene tope, y es lo primero que se suelta si falta espacio (storage.js).
//   partida: { n, id, mode, slot, tally, level, v, kit, tz, late, spells, round, rounds, run, step, with, points, more, end, place, ok }
//     slot   en cuál lugar se guarda, si el modo tiene más de uno · n: número de orden en este equipo: con él el servicio sabe si ya la tiene · id: cuál partida es; viaja con ella si se sigue en otro equipo (play, en lo guardado de cada modo)
//     tally  el formato, y en el Solitario su modo · v: versión del juego · kit: qué equipo es · tz: minutos de diferencia con la hora universal · late: venía empezada de antes de que hubiera diario
//     spells los ratos en que se jugó: [[desde, hasta, ms jugados]], las dos primeras en segundos
//     round  la ronda en que va, de rounds · run y step: cuál tour o torneo es, y en qué fecha o fase va
//     with   los personajes de la mesa, en orden de turno · points: los puntos de cada ronda, la persona primero · more: lo propio de un modo
//     end    'won', 'lost' o 'left' (se dejó por otra); no está mientras se pueda seguir · place: el lugar en que se terminó
//     ok     ya se envió así como está
//   apunte: { n, at, tz, kind, what }. Lo que pasa fuera de la mesa: un premio que se abre, una carta que se lee.
const GAP = 10 * 60; // s sin jugar que separan dos ratos
const SPELLS = 60; // por partida; si se junta más, el último se alarga
export const MOST = 100000; // letras en total: unas 300 partidas sin enviar
const BATCH = 60; // cuánto se envía de una vez

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const cleanJournal = (saved) => ({
  n: isCount(saved?.n) ? saved.n : 0,
  games: (Array.isArray(saved?.games) ? saved.games : []).filter((x) => isMap(x) && isCount(x.n) && typeof x.id === 'string' && Array.isArray(x.spells)),
  notes: (Array.isArray(saved?.notes) ? saved.notes : []).filter((x) => isMap(x) && isCount(x.n)),
});

/** Suma un rato que termina ahora: sigue el último, o empieza otro si pasó mucho. */
function addSpell(spells, now, ms) {
  const to = Math.round(now / 1000), from = Math.round((now - ms) / 1000), last = spells.at(-1);
  if (last && (from - last[1] < GAP || spells.length >= SPELLS)) return spells.with(-1, [last[0], Math.max(last[1], to), last[2] + ms]);
  return [...spells, [from, to, ms]];
}

/** Suelta lo más antiguo si ya no cabe, y anota cuánto fue: así no parece que no se jugó. Lo que está a medias se queda. */
function fit(journal, most) {
  const size = (x) => JSON.stringify(x).length + 1, rows = [...journal.games, ...journal.notes];
  let over = rows.reduce((sum, x) => sum + size(x), 0) - most;
  if (over <= 0) return journal;
  const drop = new Set(), before = journal.notes.find((x) => x.kind === 'lost'), able = rows.filter((x) => x !== before && (x.end || x.kind)).sort((a, b) => a.n - b.n);
  for (const x of able) { if (over <= 0) break; over -= size(x); drop.add(x); }
  const n = journal.n + 1, first = [...drop][0], lost = [...drop].filter((x) => x.id).length + (Number(before?.what) || 0);
  const note = before ?? { n, at: first?.at ?? (first?.spells[0][0] ?? 0) * 1000, tz: first?.tz ?? 0, kind: 'lost' };
  return { n, games: journal.games.filter((x) => !drop.has(x)), notes: [...journal.notes.filter((x) => x !== before && !drop.has(x)), { ...note, what: String(lost) }] };
}

/** Anota cómo va una partida. game: { id, mode, ...lo que no cambia }; facts: lo demás, como está ahora; time: ms jugados desde la última vez. Una que ya terminó no se vuelve a abrir. */
export function logGame(saved, game, facts, now, time = 0, most = MOST) {
  const all = cleanJournal(saved), at = all.games.findIndex((x) => x.id === game.id), old = all.games[at];
  if (old?.end) return all;
  const { ok, ...row } = { ...(old ?? { n: all.n + 1, ...game, spells: [] }), ...facts };
  row.spells = time || !row.spells.length ? addSpell(row.spells, now, time) : row.spells;
  return fit({ ...all, n: old ? all.n : all.n + 1, games: old ? all.games.with(at, row) : [...all.games, row] }, most);
}
/** Cuál es la que está abierta en ese modo, o nada. */
export const isOpen = (saved, id) => cleanJournal(saved).games.some((x) => x.id === id && !x.end);
/** Las que quedaron a medias en ese modo ya no se pueden seguir: hay otra en su lugar (id). slot: si el modo guarda más de una a la vez, en cuál de sus lugares. */
export function leaveGames(saved, mode, id = null, slot = undefined) {
  const all = cleanJournal(saved);
  return { ...all, games: all.games.map((x) => { if (x.mode !== mode || x.slot !== slot || x.end || x.id === id) return x; const { ok, ...row } = x; return { ...row, end: 'left' }; }) };
}
export function addNote(saved, { kind, what, tz }, now, most = MOST) {
  const all = cleanJournal(saved), n = all.n + 1;
  return fit({ ...all, n, notes: [...all.notes, { n, at: now, tz, kind, what: String(what) }] }, most);
}

/** Lo que falta enviar, de a poco: { games, notes }, o null. */
export function pending(saved) {
  const { games, notes } = cleanJournal(saved), batch = { games: games.filter((x) => !x.ok).slice(0, BATCH), notes: notes.slice(0, BATCH) };
  return batch.games.length || batch.notes.length ? batch : null;
}
/** El servicio ya lo tiene: queda sólo lo que se puede seguir y lo que cambió mientras viajaba. */
export function sent(saved, batch) {
  const all = cleanJournal(saved), there = new Map([...batch.games, ...batch.notes].map((x) => [x.n, x])), got = (x) => there.has(x.n) && same(there.get(x.n), x);
  return { ...all, games: all.games.filter((x) => !(x.end && got(x))).map((x) => (got(x) ? { ...x, ok: true } : x)), notes: all.notes.filter((x) => !got(x)) };
}

/** Lo que se anota de una mesa de Carioca, sola o en línea. state: como en engine/game.js. */
export const tableFacts = ({ players, rounds, roundIndex, scores }) => ({ round: roundIndex + 1, rounds: rounds.length, with: players.filter((p) => p.cpu).map((p) => p.character), points: scores });

/** Qué equipo es, a grandes rasgos. Un iPad se presenta como un Mac: se lo reconoce porque se toca. */
export function kitOf({ userAgent = '', maxTouchPoints = 0 } = globalThis.navigator ?? {}) {
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'iPad';
  return ['iPhone', 'Android', 'Macintosh', 'Windows'].find((x) => userAgent.includes(x))?.replace('Macintosh', 'Mac') ?? 'otro';
}
