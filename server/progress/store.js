// Cada avance, con sus copias anteriores. Al servidor no le importa qué trae adentro: el juego lo arma, lo revisa y lo junta (js/save/merge.js).
import { gunzipSync, gzipSync } from 'node:zlib';

const DAY = 24 * 60 * 60 * 1000;
const LAST = 12; // copias que siempre quedan
const DAYS = 45; // y además la última de cada día, hasta aquí

export class Progress {
  constructor(db, clock = Date.now) {
    Object.assign(this, { db, clock });
    db.exec('CREATE TABLE IF NOT EXISTS copies (owner INTEGER NOT NULL REFERENCES owners(id), rev INTEGER NOT NULL, at INTEGER NOT NULL, about TEXT NOT NULL, box BLOB NOT NULL, PRIMARY KEY (owner, rev)) STRICT');
  }
  #last(owner) { return this.db.prepare('SELECT rev, at, about, box FROM copies WHERE owner = ? ORDER BY rev DESC LIMIT 1').get(owner); }

  /** Lo último: { rev, at, box }, con rev 0 si no hay nada. known: el que ya tiene quien pregunta; si es el mismo, va sin box. */
  read(owner, known) {
    const row = this.#last(owner);
    if (!row) return { rev: 0 };
    return { rev: row.rev, at: row.at, ...(row.rev !== known && { box: JSON.parse(gunzipSync(row.box)) }) };
  }

  /** Guarda encima de base. Si mientras tanto otro equipo guardó, no pisa nada: devuelve lo que hay, con taken. */
  write(owner, base, box, about) {
    const now = this.read(owner);
    if (now.rev !== base) return { ...now, taken: true };
    const rev = base + 1;
    this.db.prepare('INSERT INTO copies (owner, rev, at, about, box) VALUES (?, ?, ?, ?, ?)').run(owner, rev, this.clock(), JSON.stringify(about), gzipSync(JSON.stringify(box)));
    this.#prune(owner);
    return { rev };
  }

  #prune(owner) {
    const days = new Set(), old = [];
    this.copies(owner).forEach(({ rev, at }, i) => {
      const day = Math.floor(at / DAY), first = !days.has(day);
      days.add(day);
      if (i >= LAST && (!first || this.clock() - at > DAYS * DAY)) old.push(rev);
    });
    const drop = this.db.prepare('DELETE FROM copies WHERE owner = ? AND rev = ?');
    for (const rev of old) drop.run(owner, rev);
  }

  /** Borra todo lo de alguien. */
  forget(owner) { this.db.prepare('DELETE FROM copies WHERE owner = ?').run(owner); }

  /** Las copias guardadas, de la más nueva a la más antigua: [{ rev, at, about }]. */
  copies(owner) { return this.db.prepare('SELECT rev, at, about FROM copies WHERE owner = ? ORDER BY rev DESC').all(owner).map((x) => ({ ...x, about: JSON.parse(x.about) })); }

  /** Una copia entera: { box, about }, o null. */
  copy(owner, rev) {
    const row = this.db.prepare('SELECT about, box FROM copies WHERE owner = ? AND rev = ?').get(owner, rev);
    return row ? { box: JSON.parse(gunzipSync(row.box)), about: JSON.parse(row.about) } : null;
  }

  /** Cómo va: { at, ...about }, o null si nunca ha guardado. */
  about(owner) { const row = this.#last(owner); return row ? { at: row.at, ...JSON.parse(row.about) } : null; }
}
