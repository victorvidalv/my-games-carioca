// El avance de cada persona, con sus copias anteriores. Al servidor no le importa qué trae adentro: el juego lo arma, lo revisa y lo junta (js/app/merge.js).
import { gunzipSync, gzipSync } from 'node:zlib';

const DAY = 24 * 60 * 60 * 1000;
const LAST = 12; // copias que siempre quedan
const DAYS = 45; // y además la última de cada día, hasta aquí

export class Progress {
  constructor(db, clock = Date.now) {
    Object.assign(this, { db, clock });
    db.exec('CREATE TABLE IF NOT EXISTS saves (player INTEGER NOT NULL REFERENCES players(id), rev INTEGER NOT NULL, at INTEGER NOT NULL, about TEXT NOT NULL, box BLOB NOT NULL, PRIMARY KEY (player, rev)) STRICT');
  }
  #last(player) { return this.db.prepare('SELECT rev, at, about, box FROM saves WHERE player = ? ORDER BY rev DESC LIMIT 1').get(player); }

  /** Lo último: { rev, at, box }, con rev 0 si no hay nada. known: el que ya tiene quien pregunta; si es el mismo, va sin box. */
  read(player, known) {
    const row = this.#last(player);
    if (!row) return { rev: 0 };
    return { rev: row.rev, at: row.at, ...(row.rev !== known && { box: JSON.parse(gunzipSync(row.box)) }) };
  }

  /** Guarda encima de base. Si mientras tanto otro equipo guardó, no pisa nada: devuelve lo que hay, con taken. */
  write(player, base, box, about) {
    const now = this.read(player);
    if (now.rev !== base) return { ...now, taken: true };
    const rev = base + 1;
    this.db.prepare('INSERT INTO saves (player, rev, at, about, box) VALUES (?, ?, ?, ?, ?)').run(player, rev, this.clock(), JSON.stringify(about), gzipSync(JSON.stringify(box)));
    this.#prune(player);
    return { rev };
  }

  #prune(player) {
    const days = new Set(), old = [];
    this.copies(player).forEach(({ rev, at }, i) => {
      const day = Math.floor(at / DAY), first = !days.has(day);
      days.add(day);
      if (i >= LAST && (!first || this.clock() - at > DAYS * DAY)) old.push(rev);
    });
    const drop = this.db.prepare('DELETE FROM saves WHERE player = ? AND rev = ?');
    for (const rev of old) drop.run(player, rev);
  }

  /** Las copias guardadas, de la más nueva a la más antigua: [{ rev, at, about }]. */
  copies(player) { return this.db.prepare('SELECT rev, at, about FROM saves WHERE player = ? ORDER BY rev DESC').all(player).map((x) => ({ ...x, about: JSON.parse(x.about) })); }

  /** Una copia entera: { box, about }, o null. */
  copy(player, rev) {
    const row = this.db.prepare('SELECT about, box FROM saves WHERE player = ? AND rev = ?').get(player, rev);
    return row ? { box: JSON.parse(gunzipSync(row.box)), about: JSON.parse(row.about) } : null;
  }

  /** Cómo va: { at, ...about }, o null si nunca ha guardado. */
  about(player) { const row = this.#last(player); return row ? { at: row.at, ...JSON.parse(row.about) } : null; }
}
