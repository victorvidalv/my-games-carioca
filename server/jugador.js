// Los avances, desde la consola del servicio. Cada uno lleva su número:
//   node server/jugador.js lista         todos: cómo van, cuánto juegan y el código de la familia
//   node server/jugador.js copias 3      las copias anteriores del 3
//   node server/jugador.js volver 3 12   el 3 vuelve a su copia 12. La de ahora también queda guardada
//   node server/jugador.js codigo 3      un código nuevo para el 3, si perdió el suyo
//   node server/jugador.js quitar 3      borra el 3, con todas sus copias y su diario
// Cómo juega cada uno se ve con server/estudio.js.
import { showCode } from '../js/save/save-code.js';
import { openDatabase } from './database.js';
import { Journal } from './progress/journal.js';
import { Owners } from './progress/owners.js';
import { Progress } from './progress/store.js';

const [what, id, n] = process.argv.slice(2);
const db = openDatabase(process.env.DATA_DIR ?? './data'), owners = new Owners(db), progress = new Progress(db), journal = new Journal(db);
const when = (at) => new Date(at).toLocaleString('es-CL', { timeZone: process.env.TZ || 'America/Santiago' });
const stop = (text) => { console.error(text); process.exit(1); };
const who = () => owners.get(Number(id)) ?? stop('No está ese número. Míralos con: node server/jugador.js lista');
const spent = ({ time, timed }) => (Number.isInteger(time) ? `${Math.floor(time / 3600000)} h ${Math.floor(time / 60000) % 60} min jugados${timed ? ` desde ${when(timed)}` : ''}` : 'tiempo: sin datos');
const plays = ({ games, since, played, ...x }) => (Number.isInteger(games) ? `${games} partidas${since ? ` desde ${when(since)}` : ''} · ${spent(x)} · última: ${played ? when(played) : 'sin fecha'}` : 'partidas: sin datos');
const says = (x) => (x ? `${x.name || 'Sin nombre'}: ${x.stars} estrellas · ${x.lines.join(' · ')} · ${plays(x)} · guardado ${when(x.at)}` : 'vacío');

const tasks = {
  lista() { for (const x of owners.all()) console.log(`${x.id}\t${says(progress.about(x.id))}${x.family ? ` · familia${x.shown ? ` · código ${showCode(x.shown)}` : ''}` : ''}${x.moved ? ' · pasó a otro código' : ''}`); },
  copias() { for (const x of progress.copies(who().id)) console.log(`${x.rev}\t${says({ ...x.about, at: x.at })}`); },
  volver() {
    const owner = who(), copy = progress.copy(owner.id, Number(n)) ?? stop('No está esa copia. Míralas con: node server/jugador.js copias');
    console.log(`Listo: quedó como la copia ${progress.write(owner.id, progress.read(owner.id).rev, copy.box, copy.about).rev}. Su equipo la toma la próxima vez que abra el juego.`);
  },
  codigo() { console.log(`Código nuevo: ${showCode(owners.renew(who().id))}. El de antes ya no abre este avance.`); },
  quitar() { const owner = who(); progress.forget(owner.id); journal.forget(owner.id); owners.remove(owner.id); console.log('Listo: ya no está.'); },
};
(tasks[what] ?? (() => stop('Se usa así: node server/jugador.js lista|copias|volver|codigo|quitar NÚMERO')))();
