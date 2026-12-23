// Sella la versión: VERSION en sw.js es la huella del contenido de todos los archivos.
//   npm run sellar     (antes de subir cambios; una prueba avisa si falta)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const sha = (data) => createHash('sha256').update(data).digest();
export const listed = (sw) => [...sw.slice(sw.indexOf('const FILES'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
export const versionOf = (sw) => `carioca-${sha(Buffer.concat(listed(sw).map((f) => sha(readFileSync(f))))).toString('hex').slice(0, 12)}`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const sw = readFileSync('sw.js', 'utf8');
  const version = versionOf(sw);
  writeFileSync('sw.js', sw.replace(/const VERSION = '[^']*'/, `const VERSION = '${version}'`));
  console.log(version);
}
