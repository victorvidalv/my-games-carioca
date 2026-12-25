// Sella la versión: VERSION en sw.js es la huella del contenido de todos los archivos.
//   npm run sellar     (antes de subir cambios; una prueba avisa si falta)
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const sha = (data) => createHash('sha256').update(data).digest();
export const listed = (sw) => [...sw.slice(sw.indexOf('const FILES'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
export const versionOf = (sw) => `carioca-${sha(Buffer.concat(listed(sw).map((f) => sha(readFileSync(f))))).toString('hex').slice(0, 12)}`;

/** Huella y segundos de una grabación, leídos del propio archivo. */
export function songInfo(id) {
  const data = readFileSync(`music/${id}.m4a`), at = data.indexOf('mvhd') + 4;
  if (data[at] !== 0) throw new Error(`${id}: cabecera desconocida`);
  return { v: sha(data).toString('hex').slice(0, 10), seconds: +(data.readUInt32BE(at + 16) / data.readUInt32BE(at + 12)).toFixed(1) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Cada tema lleva la huella y la duración de su grabación.
  const SONGS = 'js/audio/songs.js';
  writeFileSync(SONGS, readFileSync(SONGS, 'utf8').replace(/(id: '(\w+)',.*seconds: )[\d.]+, v: '\w*'/g, (_, start, id) => {
    const { seconds, v } = songInfo(id);
    return `${start}${seconds}, v: '${v}'`;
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
    if (!livesw.includes(versionOf(sw))) setRelease(`${before[1]}.${Number(before[2]) + 1}`);
  }
  const version = versionOf(sw);
  writeFileSync('sw.js', sw.replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`));
  console.log(version, readFileSync(RELEASE, 'utf8').match(/RELEASE = '([^']*)'/)[1]);
}
