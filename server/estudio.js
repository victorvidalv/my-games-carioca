// Cómo se juega, desde la consola del servicio. Sólo mira: abre la base sin poder cambiarla, y no muestra códigos.
//   node server/estudio.js                  cada persona de la familia, y todas juntas
//   node server/estudio.js 3                sólo la 3 (los números, en server/jugador.js lista)
//   node server/estudio.js todos 30         los últimos 30 días. También: 3 30
//   node server/estudio.js sql "SELECT …"   cualquier otra pregunta. Las tablas están en progress/journal.js
import { CLASSIC, INDIVIDUAL, MODERN, ONLINE, PAIRS, SOLITAIRE, TOUR, TOURNAMENT } from '../js/engine/names.js';
import { readDatabase } from './database.js';
import { nameOf, readGames, readNotes, study, studyAll } from './progress/study.js';

const [who = 'todos', more] = process.argv.slice(2);
const db = readDatabase(process.env.DATA_DIR ?? './data');
const stop = (text) => { console.error(text); process.exit(1); };

if (who === 'sql') {
  if (!more) stop('Falta la pregunta: node server/estudio.js sql "SELECT mode, count(*) FROM games GROUP BY mode"');
  if (/\bowners\b|\bcopies\b/i.test(more)) stop('Aquí se ven sólo games, spells y notes.');
  for (const row of db.prepare(more).all()) console.log(Object.values(row).join('\t'));
  process.exit(0);
}

const MODES = { [INDIVIDUAL]: 'Individual', [PAIRS]: 'Parejas', [TOURNAMENT]: 'Torneo', [TOUR]: 'Tour', [ONLINE]: 'Online', [SOLITAIRE]: 'Solitario' };
const LEVELS = { facil: 'Fácil', normal: 'Normal', dificil: 'Difícil', experto: 'Experto' }, FORMATS = { [CLASSIC]: 'Clásica', [MODERN]: 'Moderna', libre: 'Clásico', medido: 'Movimientos', reloj: 'Contrarreloj' };
const say = (names, id) => names[id] ?? id ?? '—';
const spent = (ms) => { if (ms === null) return '—'; const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const part = (n, all) => (all ? `${Math.round(n / all * 100)} %` : '—');
const day = (at) => new Date(at).toLocaleDateString('es-CL', { timeZone: process.env.TZ || 'America/Santiago' });
const shares = (x, all) => Object.entries(x).sort(([, a], [, b]) => b - a).map(([k, ms]) => `${k} ${part(ms, all)}`).join(', ');
function table(head, rows) {
  const all = [head, ...rows].map((r) => r.map(String)), wide = head.map((_, i) => Math.max(...all.map((r) => r[i].length)));
  for (const r of all) console.log(`  ${r.map((x, i) => (i ? x.padStart(wide[i]) : x.padEnd(wide[i]))).join('  ')}`);
}
const counts = (x) => [spent(x.time), x.games, x.done, part(x.won, x.done), x.left, x.open, spent(x.typical)];
const HEAD = ['tiempo', 'empezadas', 'terminadas', 'ganadas', 'dejadas', 'a medias', 'dura'];
const places = (x) => Object.entries(x).sort(([a], [b]) => a.localeCompare(b, 'es', { numeric: true })).map(([k, n]) => { const [mode, at] = k.split(' '); return `${say(MODES, mode)} ${at}: ${n}`; }).join(' · ');

function show(title, x) {
  console.log(`\n═══ ${title}`);
  const { when: w, notes: n, solo } = x;
  if (x.games) {
    console.log(`Del ${day(x.first)} al ${day(x.last)}: ${spent(x.time)} en ${w.days} ${w.days === 1 ? 'día' : 'días'} con juego. ${w.sittings} ${w.sittings === 1 ? 'rato' : 'ratos'}, de ${spent(w.sitting)} el típico.`);
    console.log(`Cuándo: ${shares(w.parts, x.time)}. Días: ${shares(w.week, x.time)}. Equipos: ${shares(Object.fromEntries(Object.entries(x.kits).map(([k, y]) => [k, y.time])), x.time)}.`);
    table(['Modo', ...HEAD], Object.entries(x.modes).map(([k, y]) => [say(MODES, k), ...counts(y)]));
    console.log('');
    table(['Nivel y formato', ...HEAD], Object.entries(x.levels).map(([k, y]) => { const [mode, level, format] = k.split(' '); return [`${say(MODES, mode)} · ${say(LEVELS, level)} · ${say(FORMATS, format)}`, ...counts(y)]; }));
    if (Object.keys(x.dropped).length) console.log(`Ronda en que se dejó: ${places(x.dropped)}`);
    if (Object.keys(x.legs).length) console.log(`Hasta qué fecha del Tour o fase del Torneo se ha llegado: ${places(x.legs)}`);
    if (x.rounds.some((r) => r.played)) console.log(`Rondas que cierra (de 8): ${x.rounds.map((r) => `${r.round}ª ${part(r.closed, r.played)}`).join(' · ')}`);
    const met = Object.entries(x.rivals).slice(0, 8);
    if (met.length) console.log(`Con quién juega más: ${met.map(([k, y]) => { const [mode, id] = k.split(' '); return `${id} (${say(MODES, mode)}) ${y.games}, gana ${part(y.won, y.done)}`; }).join(' · ')}`);
    if (solo.games) console.log(`Solitario: con pistas ${part(solo.hinted, solo.games)}, deshaciendo ${part(solo.undid, solo.games)}, reto cumplido ${part(solo.dares, solo.games)}, no le alcanzó el límite ${solo.short}`);
  } else console.log('Sin partidas anotadas.');
  console.log(`Fuera de la mesa: ${n.prizes} premios abiertos, ${n.people} personajes y ${n.songs} canciones anunciados, ${n.letters} cartas leídas, ${Object.values(n.replies).reduce((a, b) => a + b, 0)} contestadas; a la visita de Tessa: ${n.visits.play ?? 0} veces jugó de inmediato, ${n.visits.later ?? 0} lo dejó para después.`);
  if (n.lost) console.log(`Ojo: ${n.lost} partidas o apuntes antiguos no alcanzaron a enviarse.`);
}

const days = Number(more) || null, one = who === 'todos' ? null : Number(who) || stop('Se usa así: node server/estudio.js [número o todos] [días], o sql "SELECT …"');
const people = studyAll(db, { days }).filter((x) => one === null || x.owner === one);
if (!people.length) console.log('Todavía no hay nada anotado. Se anota desde la versión 1.91 del juego, y llega cuando cada equipo tiene conexión.');
for (const x of people) show(`${nameOf(db, x.owner) || 'Sin nombre'} (${x.owner})`, x);
if (people.length > 1) { const from = days ? Date.now() - days * 86400000 : 0; show('Todas juntas', study(readGames(db, { from }), readNotes(db, { from }))); }
