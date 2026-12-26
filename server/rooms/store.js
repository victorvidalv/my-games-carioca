// Las salas en un archivo, para que un reinicio del servidor no corte una partida. Se escribe aparte y se cambia de nombre: nunca queda a medias.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function fileStore(dir) {
  const file = join(dir, 'salas.json');
  return {
    load() {
      try { const { rooms } = JSON.parse(readFileSync(file, 'utf8')); return Array.isArray(rooms) ? rooms : []; }
      catch (e) { if (e.code !== 'ENOENT') console.error('No se pudieron leer las salas', e.message); return []; }
    },
    save(rooms) {
      try { mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.nuevo`, JSON.stringify({ v: 1, rooms })); renameSync(`${file}.nuevo`, file); }
      catch (e) { console.error('No se pudieron guardar las salas', e.message); }
    },
  };
}
