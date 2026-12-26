// De quién es cada avance. Un avance se abre con su código, y aquí se guarda sólo la huella: ni leyendo la base se saca el de otro.
import { createHash } from 'node:crypto';
import { newCode, readCode } from '../../js/app/save-code.js';

const print = (code) => createHash('sha256').update(code).digest('hex');
export const MOST = 300; // avances en total: el juego es público, y nadie debe poder llenar el disco

export class Owners {
  constructor(db, clock = Date.now) {
    Object.assign(this, { db, clock });
    // family: ya mostró el código de sala, así que ve a los demás y lo ven. moved: ese equipo se pasó a otro código, y si nadie más lo usa no se cuenta.
    db.exec('CREATE TABLE IF NOT EXISTS owners (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, since INTEGER NOT NULL, family INTEGER NOT NULL DEFAULT 0, moved INTEGER NOT NULL DEFAULT 0) STRICT');
  }
  /** El dueño de ese código: { id, family }, o null. */
  find(text) { const code = readCode(text); return code ? this.db.prepare('SELECT id, family FROM owners WHERE code = ?').get(print(code)) ?? null : null; }
  get(id) { return this.db.prepare('SELECT id, family, moved FROM owners WHERE id = ?').get(id) ?? null; }
  all() { return this.db.prepare('SELECT id, family, moved FROM owners ORDER BY id').all(); }
  family() { return this.all().filter((x) => x.family && !x.moved); }
  /** Anota a alguien nuevo, con el código que inventó su equipo. null si el código no sirve o ya no cabe nadie más. */
  add(text) {
    const code = readCode(text);
    if (!code || this.db.prepare('SELECT count(*) AS n FROM owners').get().n >= MOST) return null;
    this.db.prepare('INSERT INTO owners (code, since) VALUES (?, ?)').run(print(code), this.clock());
    return this.find(code);
  }
  /** Código nuevo para un avance que ya está, si se perdió el suyo. */
  renew(id) { const code = newCode(); this.db.prepare('UPDATE owners SET code = ? WHERE id = ?').run(print(code), id); return code; }
  join(id) { this.db.prepare('UPDATE owners SET family = 1 WHERE id = ?').run(id); }
  move(id, moved) { this.db.prepare('UPDATE owners SET moved = ? WHERE id = ?').run(moved ? 1 : 0, id); }
  remove(id) { this.db.prepare('DELETE FROM owners WHERE id = ?').run(id); }
}
