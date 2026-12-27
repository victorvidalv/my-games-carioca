// De quién es cada avance. Un avance se abre con su código, y de los de cualquiera se guarda sólo la huella.
// El de quien mostró el código de sala se guarda además a la vista (shown): sale en la lista de su familia, para saber de quién es cada uno y recuperarlo si alguien lo pierde.
import { createHash } from 'node:crypto';
import { newCode, readCode } from '../../js/save/save-code.js';

const print = (code) => createHash('sha256').update(code).digest('hex');
export const MOST = 300; // avances en total: el juego es público, y nadie debe poder llenar el disco

export class Owners {
  constructor(db, clock = Date.now) {
    Object.assign(this, { db, clock });
    // family: ya mostró el código de sala, así que ve a los demás y lo ven. moved: ese equipo se pasó a otro código, y si nadie más lo usa no se cuenta.
    db.exec('CREATE TABLE IF NOT EXISTS owners (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, since INTEGER NOT NULL, family INTEGER NOT NULL DEFAULT 0, moved INTEGER NOT NULL DEFAULT 0) STRICT');
    if (!db.prepare('PRAGMA table_info(owners)').all().some((x) => x.name === 'shown')) db.exec('ALTER TABLE owners ADD COLUMN shown TEXT'); // hasta la 1.63 no estaba
  }
  /** El dueño de ese código: { id, family }, o null. */
  find(text) {
    const code = readCode(text), owner = code && this.db.prepare('SELECT id, family, shown FROM owners WHERE code = ?').get(print(code));
    if (!owner) return null;
    if (owner.family && owner.shown !== code) this.#show(owner.id, code); // entró a la lista antes de la 1.64
    return { id: owner.id, family: owner.family };
  }
  #show(id, code) { this.db.prepare('UPDATE owners SET shown = ? WHERE id = ?').run(code, id); }
  get(id) { return this.db.prepare('SELECT id, family, moved, shown FROM owners WHERE id = ?').get(id) ?? null; }
  all() { return this.db.prepare('SELECT id, family, moved, shown FROM owners ORDER BY id').all(); }
  family() { return this.all().filter((x) => x.family && !x.moved); }
  /** Anota a alguien nuevo, con el código que inventó su equipo. null si el código no sirve o ya no cabe nadie más. */
  add(text) {
    const code = readCode(text);
    if (!code || this.db.prepare('SELECT count(*) AS n FROM owners').get().n >= MOST) return null;
    this.db.prepare('INSERT INTO owners (code, since) VALUES (?, ?)').run(print(code), this.clock());
    return this.find(code);
  }
  /** Código nuevo para un avance que ya está, si se perdió el suyo. */
  renew(id) {
    const code = newCode();
    this.db.prepare('UPDATE owners SET code = ?, shown = NULL WHERE id = ?').run(print(code), id);
    if (this.get(id)?.family) this.#show(id, code);
    return code;
  }
  /** Entra a la lista, con su código. */
  join(id, text) { this.db.prepare('UPDATE owners SET family = 1 WHERE id = ?').run(id); this.#show(id, readCode(text)); }
  move(id, moved) { this.db.prepare('UPDATE owners SET moved = ? WHERE id = ?').run(moved ? 1 : 0, id); }
  remove(id) { this.db.prepare('DELETE FROM owners WHERE id = ?').run(id); }
}
