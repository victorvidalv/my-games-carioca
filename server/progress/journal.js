// El diario de lo que juega la familia (js/save/journal.js), en tablas ordenadas, para estudiarlo después (study.js). Va aparte de los avances: si se borra, nadie pierde nada.
//   games     una fila por partida y por equipo. La misma partida (id) puede tener dos si se siguió en otro equipo
//   spells    los ratos en que se jugó cada una
//             result: 'won', 'lost', 'left' (se dejó por otra) o nada, si se puede seguir
//   notes     lo que pasó fuera de la mesa
// Las horas van en ms, y zone son los minutos que hay que sumarles para tener la hora de quien jugaba.
const MOST = 20000; // filas de cada persona; pasado eso se van las más antiguas
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const count = (n) => (isCount(n) ? n : null);
const word = (x) => (typeof x === 'string' && /^[\w.-]{1,40}$/.test(x) ? x : null);
const list = (x, most, clean) => (Array.isArray(x) && x.length <= most && x.every((y) => clean(y) !== null) ? JSON.stringify(x) : null);
const zone = (x) => (Number.isInteger(x) && Math.abs(x) <= 15 * 60 ? x : 0);
const scores = (row) => (Array.isArray(row) && row.length <= 4 && row.every(Number.isFinite) ? row : null);
const extra = (x) => { const all = Object.entries(isMap(x) ? x : {}).filter(([k, v]) => word(k) && (typeof v === 'boolean' || Number.isFinite(v) || word(v))).slice(0, 10); return all.length ? JSON.stringify(Object.fromEntries(all)) : null; };
const ENDS = ['won', 'lost', 'left'];

export class Journal {
  constructor(db, clock = Date.now) {
    Object.assign(this, { db, clock });
    db.exec(`
      CREATE TABLE IF NOT EXISTS games (
        owner INTEGER NOT NULL REFERENCES owners(id), device TEXT NOT NULL, n INTEGER NOT NULL, id TEXT NOT NULL,
        mode TEXT NOT NULL, tally TEXT, level TEXT, run TEXT, step INTEGER, start INTEGER NOT NULL, stop INTEGER NOT NULL, zone INTEGER NOT NULL, time INTEGER NOT NULL,
        round INTEGER, rounds INTEGER, result TEXT, place INTEGER, rivals TEXT, points TEXT, more TEXT, late INTEGER NOT NULL, release TEXT, kit TEXT, seen INTEGER NOT NULL,
        PRIMARY KEY (owner, device, n)) STRICT;
      CREATE TABLE IF NOT EXISTS spells (owner INTEGER NOT NULL, device TEXT NOT NULL, n INTEGER NOT NULL, start INTEGER NOT NULL, stop INTEGER NOT NULL, time INTEGER NOT NULL,
        FOREIGN KEY (owner, device, n) REFERENCES games(owner, device, n) ON DELETE CASCADE) STRICT;
      CREATE INDEX IF NOT EXISTS spells_of ON spells (owner, device, n);
      CREATE TABLE IF NOT EXISTS notes (owner INTEGER NOT NULL REFERENCES owners(id), device TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, zone INTEGER NOT NULL, kind TEXT NOT NULL, what TEXT NOT NULL,
        PRIMARY KEY (owner, device, n)) STRICT;`);
  }

  /** Guarda lo que llegó de un equipo. Lo que ya estaba se reemplaza, así que da lo mismo recibirlo dos veces; lo que no se entiende se pasa por alto, para que no tranque lo demás. false si no dice de qué equipo es. */
  write(owner, { device, games, notes }) {
    if (!word(device)) return false;
    const { db } = this;
    db.exec('BEGIN IMMEDIATE');
    try {
      for (const x of (Array.isArray(games) ? games : []).slice(0, 200)) this.#game(owner, device, x);
      for (const x of (Array.isArray(notes) ? notes : []).slice(0, 200)) this.#note(owner, device, x);
      for (const [table, when] of [['games', 'start'], ['notes', 'at']]) db.prepare(`DELETE FROM ${table} WHERE rowid IN (SELECT rowid FROM ${table} WHERE owner = ? ORDER BY ${when} DESC LIMIT -1 OFFSET ${MOST})`).run(owner);
      db.exec('COMMIT');
    } catch (error) { db.exec('ROLLBACK'); throw error; }
    return true;
  }

  #game(owner, device, x) {
    const now = this.clock(), at = (s) => Math.min(s * 1000, now); // el reloj de un equipo puede estar adelantado
    const spells = (Array.isArray(x?.spells) ? x.spells : []).slice(0, 100).filter((s) => Array.isArray(s) && s.length === 3 && s.every(isCount) && s[0] && s[1] >= s[0]);
    if (!isCount(x?.n) || !word(x.id) || !word(x.mode) || !spells.length) return;
    this.db.prepare('DELETE FROM games WHERE owner = ? AND device = ? AND n = ?').run(owner, device, x.n);
    this.db.prepare('INSERT INTO games VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      owner, device, x.n, x.id, x.mode, word(x.tally), word(x.level), word(x.run), count(x.step), at(Math.min(...spells.map((s) => s[0]))), at(Math.max(...spells.map((s) => s[1]))), zone(x.tz), spells.reduce((sum, s) => sum + s[2], 0),
      count(x.round), count(x.rounds), ENDS.includes(x.end) ? x.end : null, count(x.place), list(x.with, 3, word), list(x.points, 30, scores), extra(x.more), x.late ? 1 : 0, word(x.v), word(x.kit), now,
    );
    const add = this.db.prepare('INSERT INTO spells VALUES (?, ?, ?, ?, ?, ?)');
    for (const [from, to, time] of spells) add.run(owner, device, x.n, at(from), at(to), time);
  }
  #note(owner, device, x) {
    if (!isCount(x?.n) || !isCount(x.at) || !word(x.kind) || !word(x.what)) return;
    this.db.prepare('INSERT OR REPLACE INTO notes VALUES (?, ?, ?, ?, ?, ?, ?)').run(owner, device, x.n, Math.min(x.at, this.clock()), zone(x.tz), x.kind, x.what);
  }

  /** Borra todo lo de alguien. */
  forget(owner) { for (const table of ['games', 'notes']) this.db.prepare(`DELETE FROM ${table} WHERE owner = ?`).run(owner); }
}
