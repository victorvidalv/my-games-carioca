// Quiénes juegan. Cada persona tiene un código, y aquí se guarda sólo su huella: ni leyendo la base se puede entrar como otra.
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** Abre la base, en la carpeta que se respalda. */
export function openDatabase(dir) {
  if (dir !== ':memory:') mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(dir === ':memory:' ? dir : join(dir, 'carioca.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  return db;
}

const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sin I, L, O ni U, que se confunden al copiar
const clean = (code) => String(code).toUpperCase().replaceAll('O', '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
const hash = (code) => createHash('sha256').update(clean(code)).digest('hex');
/** 100 bits al azar: ABCD-EFGH-JKMN-PQRS-TVWX. */
const newCode = () => [...randomBytes(20)].map((b) => LETTERS[b % 32]).join('').match(/.{4}/g).join('-');

export class Players {
  constructor(db) {
    this.db = db;
    db.exec('CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, code TEXT NOT NULL UNIQUE, since INTEGER NOT NULL) STRICT');
  }
  /** Quien tiene ese código: { id, name }, o null. */
  find(code) { return this.db.prepare('SELECT id, name FROM players WHERE code = ?').get(hash(code)) ?? null; }
  named(name) { return this.db.prepare('SELECT id, name FROM players WHERE name = ?').get(name) ?? null; }
  all() { return this.db.prepare('SELECT id, name FROM players ORDER BY id').all(); }
  /** Suma a alguien y devuelve su código, que no se puede volver a ver. */
  add(name) {
    const code = newCode();
    this.db.prepare('INSERT INTO players (name, code, since) VALUES (?, ?, ?)').run(name, hash(code), Date.now());
    return code;
  }
  /** Código nuevo para quien ya está: el anterior deja de servir y su avance sigue igual. */
  renew(id) {
    const code = newCode();
    this.db.prepare('UPDATE players SET code = ? WHERE id = ?').run(hash(code), id);
    return code;
  }
}
