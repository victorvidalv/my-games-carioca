// El progreso de quien juega: su nivel, las canciones que se abren jugando, las medallas y los premios que le quedan por abrir. Se apoya en lo ganado (trophies.js) y en las partidas (deeds.js).
// Siempre sobre lo guardado, como record.js: el juego puede estar abierto en dos pestañas.
import { addClaims, cleanClaims, oldClaims, openPeople } from './claims.js';
import { DECKS } from './decks.js';
import { addDeed, readDeeds } from './deeds.js';
import { levelOf } from './level.js';
import { listChallenges } from './medals.js';
import { readPlays } from './plays.js';
import { nextSong, openSongs } from './songbook.js';
import { loadClaims, loadDeeds, loadDevice, loadPlays, saveClaims, saveDeeds } from './storage.js';

export class Rewards {
  constructor(trophies) {
    this.trophies = trophies;
    saveClaims(this.claims);
    this.#seen = this.#now();
  }
  #seen; // cómo iba todo la última vez que se contó el avance

  /** Terminó una partida del modo. */
  finished(mode, won) { saveDeeds(addDeed(loadDeeds(), loadDevice(), mode, won)); }

  get deeds() { return readDeeds(loadDeeds()); }
  /** Lo que ya se abrió. */
  get claims() { return { personajes: this.trophies.had, ...cleanClaims(loadClaims(), { ...oldClaims(this.trophies.kept.mazos), canciones: openSongs(0) }) }; }
  get level() { return levelOf(this.trophies.total); }
  get challenges() {
    const { games, ...deeds } = this.deeds, { stars, feats } = this.trophies;
    return listChallenges({ ...deeds, stars, feats, played: Math.max(games, readPlays(loadPlays()).games) }, this.claims.medallas);
  }

  // ── Canciones ───────────────────────────────────────────────────────────

  get songs() { return openSongs(this.deeds.games); }
  /** Cuántas partidas faltan para la próxima, o null. */
  get nextSong() { return nextSong(this.deeds.games); }
  /** Las que se abrieron y todavía no se le cuentan. */
  get newSongs() { const { canciones } = this.claims; return this.songs.filter((id) => !canciones.includes(id)); }

  // ── Personajes ──────────────────────────────────────────────────────────

  /** Los que se abrieron y todavía no se le cuentan: [{ mode, id }]. A los del Torneo y del Tour que ya le tocaron se los presentaron ahí mismo. */
  get newPeople() {
    const { kept, guests } = this.trophies, { personajes } = this.claims;
    return openPeople(kept, guests).filter((x) => !personajes.includes(x)).map((x) => { const [mode, id] = x.split('.'); return { mode, id }; }).filter(({ id }) => !guests.seen.includes(id));
  }

  /** Ya se le contaron. Se anota después de mostrarlos: si el juego se cierra en medio de la celebración, sigue al volver a abrirlo. */
  toldSongs(ids) { this.#told('canciones', ids); }
  toldPeople(people) { this.#told('personajes', people.map(({ mode, id }) => `${mode}.${id}`)); }
  #told(kind, ids) { saveClaims(addClaims(this.claims, kind, ids)); }

  // ── Premios por abrir ───────────────────────────────────────────────────

  /** Lo ganado que espera en la pantalla de premios: { mazos: [ids], medallas: [ids], count }. */
  get waiting() {
    const { claims, challenges, trophies } = this;
    const mazos = DECKS.map((d) => d.id).filter((id) => trophies.kept.mazos.includes(id) && !claims.mazos.includes(id));
    const medallas = challenges.flatMap((c) => c.medals).filter((m) => m.won && !claims.medallas.includes(m.id)).map((m) => m.id);
    return { mazos, medallas, count: mazos.length + medallas.length };
  }
  /** Se abrió uno. kind: 'mazos' o 'medallas'. */
  claim(kind, id) { saveClaims(addClaims(this.claims, kind, [id])); }

  // ── Lo que se avanzó ────────────────────────────────────────────────────

  #now() { const { mazos, medallas } = this.waiting; return { games: this.deeds.games, stars: this.trophies.total, challenges: this.challenges, waiting: [...mazos, ...medallas] }; }
  /**
   * Lo que cambió desde la última vez que se preguntó, si se terminó alguna partida; si no, null:
   * { stars: { from, to }, moved: [{ challenge, from, medal: la que se ganó o null }], nextSong, prizes: premios nuevos por abrir }.
   */
  takeProgress() {
    const before = this.#seen, now = this.#seen = this.#now();
    if (now.games === before.games) return null;
    const moved = now.challenges.flatMap((challenge, i) => {
      const was = before.challenges[i];
      if (challenge.won === was.won && challenge.have === was.have) return [];
      return [{ challenge, from: challenge.won === was.won ? was.have : 0, medal: challenge.won > was.won ? challenge.medals[challenge.won - 1] : null }];
    });
    return { stars: { from: before.stars, to: now.stars }, moved, nextSong: this.nextSong, prizes: now.waiting.filter((id) => !before.waiting.includes(id)).length };
  }
}
