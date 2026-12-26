// Quiénes juegan, desde la consola del servicio:
//   node server/jugador.js nuevo "Nombre"       suma a alguien y muestra su código, una sola vez
//   node server/jugador.js codigo "Nombre"      un código nuevo; el anterior deja de servir
//   node server/jugador.js lista                quiénes están y cómo van
//   node server/jugador.js copias "Nombre"      sus copias anteriores
//   node server/jugador.js volver "Nombre" 12   pone de nuevo la copia 12. La de ahora también queda guardada
import { openDatabase, Players } from './players.js';
import { Progress } from './progress/store.js';

const [what, name = '', n] = process.argv.slice(2);
const db = openDatabase(process.env.DATA_DIR ?? './data'), players = new Players(db), progress = new Progress(db);
const host = process.env.DOMAIN ?? 'DIRECCION-DEL-SERVICIO', when = (at) => new Date(at).toLocaleString('es-CL', { timeZone: process.env.TZ || 'America/Santiago' });
const show = (code) => console.log(`\nCódigo de ${name}. Mándaselo tal cual; aquí no se vuelve a mostrar:\n\n${host}/${code}\n`);
const stop = (text) => { console.error(text); process.exit(1); };
const who = () => players.named(name) ?? stop(`No hay nadie que se llame «${name}».`);
const says = (x) => (x ? `${x.stars} estrellas · ${x.lines.join(' · ')}` : 'todavía no guarda nada');

const tasks = {
  nuevo() {
    if (!/^.{1,20}$/.test(name.trim())) stop('Falta el nombre, de hasta 20 letras.');
    if (players.named(name)) stop(`Ya hay alguien que se llama «${name}». Para darle otro código: node server/jugador.js codigo "${name}"`);
    show(players.add(name.trim()));
  },
  codigo() { show(players.renew(who().id)); },
  lista() { for (const p of players.all()) { const x = progress.about(p.id); console.log(`${p.name}: ${says(x)}${x ? ` · ${when(x.at)}` : ''}`); } },
  copias() { for (const x of progress.copies(who().id)) console.log(`${x.rev}\t${when(x.at)}\t${says(x.about)}`); },
  volver() {
    const { id } = who(), copy = progress.copy(id, Number(n)) ?? stop('No está esa copia. Míralas con: node server/jugador.js copias');
    console.log(`Listo: quedó como la copia ${progress.write(id, progress.read(id).rev, copy.box, copy.about).rev}. Su equipo la toma la próxima vez que abra el juego.`);
  },
};
(tasks[what] ?? (() => stop('Se usa así: node server/jugador.js nuevo|codigo|lista|copias|volver "Nombre"')))();
