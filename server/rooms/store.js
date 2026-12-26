// Un dato en un archivo, para que un reinicio del servidor no corte una partida. Se escribe aparte y se cambia de nombre: nunca queda a medias.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function fileStore(dir, name) {
  const file = join(dir, `${name}.json`);
  return {
    load() {
      try { return JSON.parse(readFileSync(file, 'utf8')); }
      catch (e) { if (e.code !== 'ENOENT') console.error(`No se pudo leer ${name}:`, e.message); return null; }
    },
    save(data) {
      try { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.nuevo`, JSON.stringify(data)); renameSync(`${file}.nuevo`, file); }
      catch (e) { console.error(`No se pudo guardar ${name}:`, e.message); }
    },
  };
}
