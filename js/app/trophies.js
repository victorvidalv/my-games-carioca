// Lo que se gana jugando: estrellas, logros y lo que se abre con ellos, rivales y mazos. Lo guarda y recuerda lo que falta mostrar o celebrar. El nivel, las medallas y las canciones están en rewards.js.
import { ME, isOver, standings } from '../engine/league.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { addDate, addOnline, addReach, addWin, atStake, cleanFeats, cleanReach, gains, leagueGains, onlineGains } from '../rewards/feats.js';
import { cleanClaims, fillClaims, openPeople } from '../rewards/claims.js';
import { addPlayed, addSeen, hasPlayed, listGuests, openGuests } from '../rewards/guests.js';
import { cleanKept, keepOpen } from '../rewards/kept.js';
import { listChallenges, medalStars, readFacts, wonMedals } from '../rewards/medals.js';
import { bridge, steadyStars } from '../rewards/steady.js';
import { addStars, cleanStars, newStars, totalStars } from '../rewards/stars.js';
import { STAR_KEYS } from '../save/parts.js';
import { loadClaims, loadDeeds, loadDevice, loadFeats, loadGame, loadGuests, loadKept, loadPlays, loadStars, saveClaims, saveFeats, saveGuests, saveKept, saveStars } from '../save/storage.js';
import { openedBy } from '../rewards/unlocks.js';

const DUEL = Object.keys(SCORING).find(byDuel), LEAGUE = Object.keys(SCORING).find((id) => SCORING[id].league);

export class Trophies {
  fresh = []; // estrellas ganadas y rivales abiertos que el inicio todavía no muestra

  /** De un modo que vive aparte y lleva su propia cuenta (el Solitario): apart(), sus estrellas; days(), la mejor racha de días. */
  constructor(apart = () => 0, days = () => 0) {
    Object.assign(this, { apart, days });
    this.stars = Object.fromEntries(Object.values(STAR_KEYS).filter((id) => !byDuel(id)).map((id) => [id, cleanStars(loadStars(id), id)]));
    this.reach = cleanReach(loadStars(DUEL)); // en el torneo, hasta dónde se llegó en cada nivel
    this.feats = cleanFeats(loadFeats(), this.reach); // y lo que se ha ganado, para los logros
    const kept = loadKept(), counted = loadGuests();
    this.ajuste = cleanClaims(loadClaims()).ajuste ?? bridge(kept?.mazos, this.games); // lo que se le suma por el cambio de los mazos: se ve antes de abrirle otro
    this.kept = cleanKept(kept, this.stars, this.total); // lo que ya se abrió no se vuelve a cerrar
    saveKept(this.kept);
    this.guests = this.#readGuests();
    this.had = openPeople(kept ?? this.kept, counted && this.guests); // con quiénes venía: si nunca se anotó a cuáles se le anunciaron, son éstos (rewards.js)
    if (!counted && hasPlayed(this.guests)) saveGuests(this.guests); // quien ya venía jugando encuentra abiertos los que le corresponden
  }

  /** Antes de sumar, parte de lo guardado: el juego puede estar abierto en dos pestañas y en la otra también se ganan estrellas. */
  #refresh() {
    for (const id of Object.keys(this.stars)) this.stars[id] = cleanStars(loadStars(id) ?? this.stars[id], id);
    this.reach = cleanReach(loadStars(DUEL) ?? this.reach);
    this.feats = cleanFeats(loadFeats() ?? this.feats, this.reach);
    this.kept = cleanKept(loadKept() ?? this.kept, this.stars, this.total);
  }

  #readGuests() { return openGuests(loadGuests(), { feats: this.feats, reach: this.reach, league: loadGame(LEAGUE)?.league }); }

  /** Se terminó un torneo o una fecha, ganando o no: cuenta para los rivales que se abren jugando. */
  played(mode) {
    this.guests = addPlayed(this.#readGuests(), mode, loadDevice()); // lo guardado: el juego puede estar abierto en dos pestañas
    saveGuests(this.guests);
  }
  /** ¿Es la primera vez que toca este rival, de los que se abren jugando? Desde ahí ya se le conoce. */
  debut(id, mode) {
    if (!listGuests(this.guests, mode).some((x) => x.id === id && x.fresh)) return false;
    this.guests = addSeen(this.guests, id);
    saveGuests(this.guests);
    return true;
  }

  /** Con qué se calculan los desafíos (medals.js). */
  get facts() { return { stars: this.stars, feats: this.feats, deeds: loadDeeds(), plays: loadPlays(), days: this.days(), ajuste: this.ajuste }; }
  /** Partidas terminadas, en todos los modos. */
  get games() { return readFacts(this.facts).played; }
  /** Los desafíos largos, con sus medallas. */
  get challenges() { const { facts } = this; return listChallenges(readFacts(facts), fillClaims(cleanClaims(loadClaims()), facts).ganadas); }
  /** Estrellas de todos los modos, con las que dan las medallas, las de seguir jugando y las de los modos aparte: abren los mazos y suben el nivel. */
  get total() { return totalStars(this.stars, this.feats) + medalStars(this.challenges) + steadyStars(this.games) + this.ajuste + this.apart(); }

  /** Las estrellas nuevas de una partida terminada del modo id. places: el lugar de cada puesto. Las devuelve para celebrarlas. */
  win(id, state, places) {
    this.#refresh();
    const won = newStars(this.stars[id], state, places, id);
    if (!won.length) return won;
    const before = this.stars[id], after = this.stars[id] = addStars(before, won), opened = openedBy(id, before, after, this.kept);
    this.fresh.push(...won.map((w) => ({ ...w, scoring: id })), ...opened.map((rival) => ({ scoring: id, opened: rival })));
    saveStars(id, after);
    this.#keep();
    return won;
  }

  /** Una partida en línea terminada: las estrellas de sus rivales y lo que suma a los logros. how: { won, pairs, tally } (addOnline). Devuelve todo lo que dio una estrella, para celebrarlo. */
  online(id, state, places, how) {
    const stars = this.win(id, state, places), feats = this.#feat(id, addOnline(this.feats, how), onlineGains).filter((x) => x.done);
    return [...stars, ...feats];
  }

  /** Lo que una fecha del tour suma a sus logros. Devuelve los que se completaron. */
  date(league) {
    this.#refresh();
    const mine = standings(league).find((r) => r.id === ME);
    return this.#feat(LEAGUE, addDate(this.feats, league.level, mine.form, isOver(league) ? mine.place : null), leagueGains).filter((x) => x.done);
  }

  /** Guarda el mejor avance del torneo en ese nivel y, si se ganó, lo que cuenta para los logros. final: cómo se ganó (readFinal) o null. Devuelve los logros que avanzaron (gains). */
  duels(level, n, final) {
    this.#refresh();
    if (!loadGuests()) saveGuests(this.guests); // lo jugado antes de contar se deduce de estos mismos logros: se anota ahora, para que este torneo no valga por dos
    this.reach = addReach(this.reach, level, n);
    saveStars(DUEL, this.reach);
    return final ? this.#feat(DUEL, addWin(this.feats, level, final), gains) : [];
  }
  /** Los logros que se juegan en la final de ese nivel. */
  atStake(level, tally) { return atStake(this.feats, level, tally); }

  #feat(id, after, changes) {
    const before = this.feats, moved = changes(before, after);
    this.feats = after;
    saveFeats(after);
    this.fresh.push(...moved.map((x) => ({ feat: x.id, lit: x.lit, scoring: id })));
    this.#keep();
    return moved;
  }

  /** Terminó una partida: puede haber dado una medalla, y con sus estrellas, un mazo. */
  counted() { this.#refresh(); this.#keep(); }

  /** Anota lo que quedó abierto, rivales y mazos, y las medallas que se tienen. */
  #keep() {
    this.kept = keepOpen(this.kept, this.stars, this.total);
    saveKept(this.kept);
    saveClaims({ ...fillClaims(cleanClaims(loadClaims()), this.facts), ganadas: wonMedals(this.challenges) });
  }
}
