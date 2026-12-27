// Qué versión está corriendo. El juego se publica solo, pero el servicio cambia recién con un Deploy: comparando huellas se sabe si le falta uno (npm run servicio).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEASE } from '../js/app/release.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NOT_CODE = ['server/Dockerfile', 'server/package-lock.json'], NUMBER = 'js/app/release.js'; // el número cambia en cada versión del juego, use o no el servicio lo que cambió

/** Todo lo que usa el servicio: lo suyo y lo que toma del juego, siguiendo lo que importa cada archivo. */
export function serviceFiles(root = ROOT) {
  const seen = new Set(), walk = (file) => {
    if (seen.has(file) || file === NUMBER) return;
    seen.add(file);
    for (const [, to] of readFileSync(join(root, file), 'utf8').matchAll(/(?:\bfrom|^import)\s*'(\.[^']+)'/gm)) walk(normalize(join(dirname(file), to)).replaceAll('\\', '/'));
  };
  for (const file of readdirSync(join(root, 'server'), { recursive: true }).map((f) => `server/${f.replaceAll('\\', '/')}`)) if (file.endsWith('.js') && !/^server\/(node_modules|data)\//.test(file)) walk(file);
  return [...seen, ...NOT_CODE].sort();
}

/** Lo que dice /salud: la versión del juego con que se armó, y la huella de lo que usa. */
export function about(root = ROOT) {
  const hash = createHash('sha256');
  for (const file of serviceFiles(root)) hash.update(`${file}\n`).update(readFileSync(join(root, file)));
  return { version: RELEASE, huella: hash.digest('hex').slice(0, 12) };
}
