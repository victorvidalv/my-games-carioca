// La base, en la carpeta que se respalda. Cada módulo crea ahí sus propias tablas.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(dir) {
  if (dir !== ':memory:') mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(dir === ':memory:' ? dir : join(dir, 'carioca.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  return db;
}
/** La misma, sólo para mirar: no se puede cambiar nada. */
export const readDatabase = (dir) => new DatabaseSync(join(dir, 'carioca.db'), { readOnly: true });
