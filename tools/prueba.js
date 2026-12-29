// Arma una copia del juego para probarla en un enlace aparte, sin publicarla: es el juego completo, con un avance inventado y un reloj que se puede mover (prueba/reloj.js); al abrir se elige en qué momento entrar (prueba/puerta.js), y no habla con el servicio. Un control de Xbox se prueba con uno conectado o con el que se dibuja (prueba/mando.js).
//   node tools/prueba.js <carpeta> [tour]     (después se sube esa carpeta; nada de esto va en el juego)
// Con tour va sólo la puerta del Tour, y sin las voces de los otros días: el juego entero pesa más de los 64 MB que recibe quien la aloja.
// Quien la aloja recibe pocos archivos y no deja guardar el juego en el equipo: por eso va todo junto, el código en uno y las imágenes y voces en paquetes que abre prueba/puente.js.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gameFiles } from './version.js';
import { pickDare } from '../js/modes/solitario/dares.js';
import { dayOf, dealOf } from '../js/modes/solitario/daily.js';
import { Game } from '../js/modes/solitario/game.js';
import { solve } from '../js/modes/solitario/solver.js';
import { RELEASE } from '../js/app/release.js';
import { STORIES } from '../js/tessa/stories/index.js';
import { endings, TALES } from './prueba/finales.js';
import { ROAD } from '../js/audio/songs.js';
import { idOf } from '../js/engine/league.js';
import { TOUR } from '../js/engine/names.js';
import { gameKey } from '../js/save/parts.js';
import { CALL_DAY } from '../js/tessa/trips.js';
import { TESSA } from '../js/tessa/voice.js';
import { WEEK } from '../js/week/calendar.js';
import { SAMPLE } from './prueba/muestra.js';

const [, , out, only = ''] = process.argv;
if (!out) { console.error('Falta la carpeta: node tools/prueba.js <carpeta>'); process.exit(1); }
const SONGS = ROAD.slice(0, only ? 3 : 5), PACK = 4e6; // unas pocas canciones; cada paquete pesa esto, antes de escribirlo como texto
const SAVE = 'tests/avances/1.84.json';     // alguien que ya terminó la primera ciudad del Tour
const LEFT_OUT = ['carioca.partida.torneo'];
const TYPES = { webp: 'image/webp', png: 'image/png', svg: 'image/svg+xml', m4a: 'audio/mp4', wav: 'audio/wav' };
const read = (path) => readFileSync(path, 'utf8'), here = (name) => read(new URL(`./prueba/${name}`, import.meta.url));
const typeOf = (path) => TYPES[path.split('.').pop()];

rmSync(join(out, 'paquetes'), { recursive: true, force: true });
mkdirSync(join(out, 'paquetes'), { recursive: true });

/** Las frases por grabar, con un lápiz al final para reconocerlas: se leen y todavía no suenan. */
const marked = (group) => Object.fromEntries(Object.entries(group).map(([id, list]) => [id, list.map(([text, face]) => [`${text} ✎`, face])]));
const draftOf = ({ mesa = {}, lado = {}, llamada = {} }) => `export const DRAFT = ${JSON.stringify({ mesa: marked(mesa), lado: marked(lado), llamada: Object.fromEntries(Object.entries(llamada).map(([id, parts]) => [id, Object.fromEntries(Object.entries(parts).map(([part, text]) => [part, `${text} ✎`]))])) })};\n`;

// El código, en un archivo: sin lo que instala y actualiza, sin servicio y con las canciones que van
const work = mkdtempSync(join(tmpdir(), 'prueba-'));
cpSync('js', join(work, 'js'), { recursive: true });
const swap = (path, text) => writeFileSync(join(work, 'js', path), text);
swap('save/server.js', "export const SERVER = 'https://prueba.invalid';\n");
swap('app/updates.js', 'export const watchUpdates = () => ({ apply() {}, retry() {} });\n');
swap('app/offline.js', 'export const currentInstall = () => null, onInstall = () => {}, retryInstall = () => {}, gameSaved = () => false, followInstall = () => {}, installStatus = () => null;\n');
swap('audio/songs.js', read('js/audio/songs.js').replace(/^ {2}\{ id: '(\w+)'.*\n/gm, (line, id) => (SONGS.includes(id) ? line : '')));
swap('tessa/draft.js', draftOf(SAMPLE)); // las frases nuevas que faltan por grabar, para leerlas en su lugar
swap('tessa/notes.js', read('js/tessa/notes.js').replace(/ODDS = [.\d]+/, 'ODDS = 1')); // en la prueba, el mensaje de la semana llega siempre
execFileSync('npx', ['--yes', 'esbuild@0.28.2', join(work, 'js/main.js'), '--bundle', '--format=esm', '--charset=utf8', '--log-level=warning', `--outfile=${join(out, 'juego.js')}`], { stdio: 'inherit' });
rmSync(work, { recursive: true });

// Los estilos, en otro, con la letra adentro
const css = [...read('index.html').matchAll(/href="(css\/[^"]+)"/g)].map((m) => read(m[1])).join('\n')
  .replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, path) => `url(data:font/woff2;base64,${readFileSync(path, 'base64')})`);
writeFileSync(join(out, 'juego.css'), `${css}\n${here('puerta.css')}`);

// Imágenes y sonidos, en paquetes: { archivo: base64 }
const list = {}, packs = [];
let pack = {}, weight = 0;
const close = () => { if (weight) { writeFileSync(join(out, 'paquetes', `${packs.length}.json`), JSON.stringify(pack)); packs.push(weight); pack = {}; weight = 0; } };
// Las voces van primero, y antes que ninguna las de Tessa: lo que llega tarde no se dice
const turnOf = (path) => (/^voice\/[yms]-/.test(path) ? 0 : path.startsWith('voice/') ? 1 : 2);
const tours = new Set(Object.values(TESSA).flatMap(Object.keys).map((id) => `voice/y-${id}.m4a`)), spoken = (path) => !only || !/^voice\/[ymsw]-/.test(path) || tours.has(path);
const files = [...gameFiles().filter((path) => typeOf(path) && !path.startsWith('icons/') && spoken(path)), ...SONGS.map((id) => `music/${id}.m4a`)].sort((a, b) => turnOf(a) - turnOf(b));
for (const path of files) {
  const data = readFileSync(path), name = path === 'js/audio/cartas.wav' ? 'cartas.wav' : path; // el sonido de las cartas se pide desde donde quedó el código
  if (weight + data.length > PACK) close();
  pack[name] = data.toString('base64');
  weight += data.length;
  list[name] = [packs.length, typeOf(path)];
}
close();

const save = JSON.parse(read(SAVE));
for (const key of LEFT_OUT) delete save[key];
save['carioca.enlace'] = { off: true };
// El solitario de cada uno de los próximos días, a una jugada de poder completarse
const almost = {};
for (let day = dayOf(Date.now()) - 1, last = day + 45; day < last; day++) {
  const { level, seed, facts } = dealOf(day), mode = 'libre', game = new Game({ mode, level, seed, par: facts.par, dare: pickDare(facts, { mode, level, turn: day }), day });
  for (const move of solve(game.state, game.take).moves) { if (game.finish()) break; game.play(move); }
  game.undo();
  almost[day] = { ...game.toJSON(), undos: 0, time: 170000 };
}
const tales = TALES.map(([id, turn]) => { const n = STORIES.findIndex((s) => s.id === id); return { id, title: STORIES[n].title, tour: n + 2, turn }; });
const ends = endings(save), trips = Object.fromEntries(['carta', 'callada'].map((id) => [id, idOf(ends[id][gameKey(TOUR)].league)]));
const data = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');
writeFileSync(join(out, 'index.html'), here('index.html').replaceAll('{{version}}', RELEASE).replace('{{lapiz}}', Object.values(SAMPLE).some((x) => Object.keys(x).length) ? ' Las frases con un lápiz ✎ son nuevas y todavía no se graban: por ahora sólo se leen.' : '')
  .replace('/* {{datos}} */', () => `globalThis.PRUEBA = ${data({ list, packs: packs.length, save, almost, ends, trips, tales, only, callDay: CALL_DAY, week: WEEK })};`)
  .replace('/* {{puente}} */', () => here('puente.js')).replace('/* {{mando}} */', () => `${read('tests/mando.js')}\n${here('mando.js')}`).replace('/* {{reloj}} */', () => here('reloj.js')).replace('/* {{puerta}} */', () => here('puerta.js')));
console.log(`Prueba de la ${RELEASE} en ${out}: ${files.length} archivos en ${packs.length} paquetes`);
