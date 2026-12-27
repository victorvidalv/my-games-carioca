// Sella la versión: en sw.js escribe la lista de archivos del juego, cada uno con su huella y su peso, y
// VERSION, que es la huella de toda la lista.
//   npm run sellar     (antes de subir cambios; una prueba avisa si falta)
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const sha = (data) => createHash('sha256').update(data).digest();
const short = (data) => sha(data).toString('hex').slice(0, 10);

/** Los archivos del juego, en el orden en que se descargan: primero lo que hace falta para abrirlo. */
export const gameFiles = () => ['index.html', 'manifest.webmanifest', ...['css', 'fonts', 'js', 'icons', 'img', 'voice'].flatMap((dir) => readdirSync(dir, { recursive: true })
  .map((f) => `${dir}/${f.replaceAll('\\', '/')}`).filter((f) => /\.(js|css|woff2|webp|png|svg|m4a|wav)$/.test(f)).sort())];
export const listed = (sw) => [...sw.slice(sw.indexOf('const FILES'), sw.indexOf('\n};')).matchAll(/^ {2}'([^']+)':/gm)].map((m) => m[1]);

/** sw.js con la lista y la versión que corresponden a lo que hay en el disco. */
export function sealed(sw) {
  const lines = gameFiles().map((f) => { const data = readFileSync(f); return `  '${f}': ['${short(data)}', ${data.length}],\n`; }).join('');
  return sw.replace(/const FILES = \{\n[\s\S]*?\};/, () => `const FILES = {\n${lines}};`).replace(/const VERSION = '[^']*'/, `const VERSION = 'carioca-${sha(lines).toString('hex').slice(0, 12)}'`);
}
export const versionOf = (sw) => sw.match(/const VERSION = '([^']*)'/)[1];

/** Huella, peso y segundos de una grabación, leídos del propio archivo. */
export function songInfo(id) {
  const data = readFileSync(`music/${id}.m4a`), at = data.indexOf('mvhd') + 4;
  if (data[at] !== 0) throw new Error(`${id}: cabecera desconocida`);
  return { v: short(data), bytes: data.length, seconds: +(data.readUInt32BE(at + 16) / data.readUInt32BE(at + 12)).toFixed(1) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Cada tema lleva la huella, el peso y la duración de su grabación.
  const SONGS = 'js/audio/songs.js';
  writeFileSync(SONGS, readFileSync(SONGS, 'utf8').replace(/(id: '(\w+)',.*seconds: )[\d.]+,(?: bytes: \d+,)? v: '\w*'/g, (_, start, id) => {
    const { seconds, bytes, v } = songInfo(id);
    return `${start}${seconds}, bytes: ${bytes}, v: '${v}'`;
  }));
  const sw = readFileSync('sw.js', 'utf8');
  // El número visible sube una sola vez respecto de lo publicado, aunque se selle varias veces.
  const RELEASE = 'js/app/release.js';
  const published = (file) => { try { return execFileSync('git', ['show', `origin/main:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
  const before = published(RELEASE).match(/RELEASE = '(\d+)\.(\d+)'/) ?? [null, '1', '0'];
  const setRelease = (n) => writeFileSync(RELEASE, readFileSync(RELEASE, 'utf8').replace(/RELEASE = '[^']*'/, `RELEASE = '${n}'`));
  const livesw = published('sw.js');
  if (livesw) {
    setRelease(`${before[1]}.${before[2]}`);
    if (!livesw.includes(versionOf(sealed(sw)))) setRelease(`${before[1]}.${Number(before[2]) + 1}`);
  }
  const done = sealed(sw);
  writeFileSync('sw.js', done);
  console.log(versionOf(done), readFileSync(RELEASE, 'utf8').match(/RELEASE = '([^']*)'/)[1]);
}
