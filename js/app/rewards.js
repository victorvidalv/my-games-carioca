// El progreso de quien juega: su nivel, las canciones que se abren jugando, las medallas y los premios que le quedan por abrir. Se apoya en lo ganado (trophies.js) y en las partidas (deeds.js).
// Siempre sobre lo guardado, como record.js: el juego puede estar abierto en dos pestañas.
import { APART } from '../people/skins.js';
import { addClaims, cleanClaims, fillClaims, oldClaims, openPeople, startOf } from '../rewards/claims.js';
import { DECKS } from '../rewards/decks.js';
import { addDeed, readDeeds } from '../rewards/deeds.js';
import { listGuests, NEEDS } from '../rewards/guests.js';
import { levelOf } from '../rewards/level.js';
import { TOTAL_MEDALS } from '../rewards/medals.js';
import { FIRST, nextSong, openSongs } from '../rewards/songbook.js';
import { nextSteady, steadyStars } from '../rewards/steady.js';
import { countStars } from '../rewards/stars.js';
import { loadClaims, loadDeeds, loadDevice, saveClaims, saveDeeds } from '../save/storage.js';
import { ROAD as PEOPLE } from '../rewards/unlocks.js';
import { ROAD as SONGS } from '../audio/songs.js';

/** ¿Da para una ventana? Una estrella que llega sola, por seguir jugando, no: para ésa basta el aviso corto, salvo que suba el nivel. */
const worth = ({ stars: { from, to }, steady, prizes }) => prizes > 0 || to - from > steady || levelOf(to).level > levelOf(from).level;

export class Rewards {
  /** note(qué, cuál): lo que se anota en el diario cuando se abre algo (record.js). */
  constructor(trophies, note = () => {}) {
    Object.assign(this, { trophies, note });
    saveClaims(this.claims);
    trophies.counted();
    this.#seen = this.#now();
  }
  #seen; // cómo iba todo la última vez que se contó el avance

  /** Terminó una partida del modo. */
  finished(mode, won) {
    saveDeeds(addDeed(loadDeeds(), loadDevice(), mode, won));
    this.trophies.counted();
  }

  get deeds() { return readDeeds(loadDeeds()); }
  /** Lo que ya se abrió. */
  get claims() {
    const { had, kept, facts } = this.trophies;
    return fillClaims({ personajes: had, ...cleanClaims(loadClaims(), { ...oldClaims(kept.mazos), canciones: openSongs(0) }) }, facts);
  }
  get level() { return levelOf(this.trophies.total); }
  get challenges() { return this.trophies.challenges; }
  /** Cuántas partidas faltan para la próxima estrella por seguir jugando. */
  get nextStar() { return nextSteady(this.trophies.games); }

  // ── Canciones ───────────────────────────────────────────────────────────

  /** Las ganadas. */
  get #songs() { const { games } = this.deeds; return openSongs(games, startOf(this.claims, games)); }
  /** Las que suenan: una recién ganada entra cuando se le cuenta. */
  get songs() { const { canciones } = this.claims; return this.#songs.filter((id, i) => i < FIRST || canciones.includes(id)); }
  /** Las que se abrieron y todavía no se le cuentan. */
  get newSongs() { const { canciones } = this.claims; return this.#songs.filter((id, i) => i >= FIRST && !canciones.includes(id)); }
  get #ahead() { const { games } = this.deeds; return this.newSongs.length ? { left: 1, part: .9 } : nextSong(games, startOf(this.claims, games)); }
  /** Cuántas partidas faltan para la próxima, o null. Si hay una esperando su turno, llega en la que sigue. */
  get nextSong() { return this.#ahead?.left ?? null; }
  /** Qué parte del camino a la próxima se lleva. */
  get songPart() { return this.#ahead?.part ?? 1; }

  // ── Personajes ──────────────────────────────────────────────────────────

  /** Los que se abrieron y todavía no se le cuentan: [{ mode, id }]. */
  get #fresh() {
    const { kept, guests } = this.trophies, { personajes } = this.claims;
    return openPeople(kept, guests).filter((x) => !personajes.includes(x)).map((x) => { const [mode, id] = x.split('.'); return { mode, id }; });
  }
  /** Los que se abren con estrellas. */
  get newPeople() { return this.#fresh.filter(({ mode }) => !NEEDS[mode]); }
  /** Los del Torneo y del Tour: aquí sólo se avisa que vienen, porque se presentan cuando toca jugar contra ellos. Al que ya le tocó, no se le avisa. */
  get newRivals() { return this.#fresh.filter(({ mode, id }) => NEEDS[mode] && !this.trophies.guests.seen.includes(id)); }

  // ── Qué se celebra ──────────────────────────────────────────────────────

  /**
   * El premio grande que toca: { people } o { song }, o null. Es uno por partida terminada: primero los personajes, y la canción espera a la siguiente.
   * Se anota después de mostrarlo (told): si el juego se cierra en medio de la celebración, sigue al volver a abrirlo.
   */
  get #prize() {
    const { newPeople: people, newSongs: [song], claims: { turno } } = this;
    if (this.deeds.games <= turno.at) return null;
    if (song && (turno.owed || !people.length)) return { song };
    return people.length ? { people } : null;
  }
  /**
   * Lo que hay que contarle ahora, o null: { prize, progress, rivals, waits, big }.
   * home: se volvió al inicio. En una pausa entre dos partidas sólo se interrumpe si hay un premio grande.
   * waits: qué queda para la próxima partida, 'song' o 'people'. big: si da para una ventana; si no, basta con un aviso corto (news.js).
   */
  celebration(home) {
    const prize = this.#prize;
    if (!prize && !home) return null;
    const progress = this.#takeProgress(), rivals = home ? this.newRivals : [];
    if (!prize && !progress && !rivals.length) return null;
    const songs = this.newSongs.length - (prize?.song ? 1 : 0), people = prize?.people ? 0 : this.newPeople.length;
    return { prize, progress, rivals, waits: songs > 0 ? 'song' : people ? 'people' : null, big: !!prize || (!!progress && worth(progress)) };
  }
  /** Ya se le contó. */
  told({ prize, rivals, waits }) {
    const { claims } = this, people = [...prize?.people ?? [], ...rivals].map(({ mode, id }) => `${mode}.${id}`);
    for (const id of people) this.note('person', id);
    if (prize?.song) this.note('song', prize.song);
    const now = addClaims(addClaims(claims, 'canciones', prize?.song ? [prize.song] : []), 'personajes', people);
    saveClaims(prize ? { ...now, turno: { at: this.deeds.games, owed: waits === 'song' && !prize.song } } : now);
  }

  // ── Premios por abrir ───────────────────────────────────────────────────

  /** Lo ganado que espera en la pantalla de premios: { mazos: [ids], medallas: [ids], count }. */
  get waiting() {
    const { claims, challenges, trophies } = this;
    const mazos = DECKS.map((d) => d.id).filter((id) => trophies.kept.mazos.includes(id) && !claims.mazos.includes(id));
    const medallas = challenges.flatMap((c) => c.medals).filter((m) => m.won && !claims.medallas.includes(m.id)).map((m) => m.id);
    return { mazos, medallas, count: mazos.length + medallas.length };
  }
  /** Se abrieron. kind: 'mazos' o 'medallas'. */
  claim(kind, ...ids) { for (const id of ids) this.note('prize', `${kind}.${id}`); saveClaims(addClaims(this.claims, kind, ids)); }

  /** Cuántas cosas quedan por descubrir, entre todo lo que se abre jugando. Las de Online cuentan sólo para quien lo juega. */
  get left() {
    const { trophies: { stars, kept, guests }, claims, challenges } = this;
    const people = Object.entries(PEOPLE).filter(([mode]) => !APART.includes(mode) || countStars(stars[mode])).reduce((n, [mode, road]) => n + road.length - kept[mode].length, 0);
    const rivals = Object.keys(NEEDS).flatMap((mode) => listGuests(guests, mode)).filter((x) => !x.open).length;
    return people + rivals + (SONGS.length - this.#songs.length) + (DECKS.length - kept.mazos.length) + (TOTAL_MEDALS - challenges.reduce((n, c) => n + c.won, 0));
  }

  // ── Lo que se avanzó ────────────────────────────────────────────────────

  #now() { const { mazos, medallas } = this.waiting; return { games: this.deeds.games, stars: this.trophies.total, steady: steadyStars(this.trophies.games), challenges: this.challenges, waiting: [...mazos, ...medallas] }; }
  /**
   * Lo que cambió desde la última vez que se preguntó, si se terminó alguna partida o avanzó un desafío; si no, null:
   * { stars: { from, to }, steady: cuántas de ellas son por seguir jugando, moved: [{ challenge, from, medal: la que se ganó o null }], prizes: premios nuevos por abrir }.
   */
  #takeProgress() {
    const before = this.#seen, now = this.#seen = this.#now();
    const moved = now.challenges.flatMap((challenge, i) => {
      const was = before.challenges[i];
      if (challenge.won === was.won && challenge.have === was.have) return [];
      return [{ challenge, from: challenge.won === was.won ? was.have : 0, medal: challenge.won > was.won ? challenge.medals[challenge.won - 1] : null }];
    });
    if (now.games === before.games && !moved.length) return null;
    return { stars: { from: before.stars, to: now.stars }, steady: now.steady - before.steady, moved, prizes: now.waiting.filter((id) => !before.waiting.includes(id)).length };
  }
}
