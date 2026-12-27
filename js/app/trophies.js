// Todo lo que se gana jugando: estrellas, logros y lo que se abre con ellos, rivales y mazos. Lo guarda y recuerda lo que falta mostrar o celebrar.
import { ME, isOver, standings } from '../engine/league.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { getCharacter, portrait } from './characters.js';
import { newDecks } from './decks.js';
import { addDate, addOnline, addReach, addWin, atStake, cleanFeats, cleanReach, gains, leagueGains, onlineGains } from './feats.js';
import { addPlayed, addSeen, hasPlayed, listGuests, NEEDS, openedBetween, openGuests } from './guests.js';
import { cleanKept, keepOpen } from './kept.js';
import { addStars, cleanStars, newStars, totalStars } from './stars.js';
import { loadDevice, loadFeats, loadGame, loadGuests, loadKept, loadStars, saveFeats, saveGuests, saveKept, saveStars, STAR_KEYS } from './storage.js';
import { openedBy } from './unlocks.js';
import { deckPair } from '../ui/deck-picker.js';
import { h } from '../ui/dom.js';

const DUEL = Object.keys(SCORING).find(byDuel), LEAGUE = Object.keys(SCORING).find((id) => SCORING[id].league);

export class Trophies {
  fresh = []; // estrellas ganadas y rivales abiertos que el inicio todavía no muestra
  prizes = []; // lo que se abrió con ellas y falta celebrar (ui/prizes.js)

  constructor() {
    this.stars = Object.fromEntries(Object.values(STAR_KEYS).filter((id) => !byDuel(id)).map((id) => [id, cleanStars(loadStars(id), id)]));
    this.reach = cleanReach(loadStars(DUEL)); // en el torneo, hasta dónde se llegó en cada nivel
    this.feats = cleanFeats(loadFeats(), this.reach); // y lo que se ha ganado, para los logros
    this.kept = cleanKept(loadKept(), this.stars, this.feats); // lo que ya se abrió no se vuelve a cerrar
    saveKept(this.kept);
    // Quien ya venía jugando encuentra abiertos los que le corresponden.
    const counted = loadGuests();
    this.guests = this.#readGuests();
    if (!counted && hasPlayed(this.guests)) {
      saveGuests(this.guests);
      for (const mode of Object.keys(NEEDS)) this.#welcome(listGuests(this.guests, mode).filter((x) => x.open).map((x) => x.id), mode);
    }
  }

  #readGuests() { return openGuests(loadGuests(), { feats: this.feats, reach: this.reach, league: loadGame(LEAGUE)?.league }); }

  /** Se terminó un torneo o una fecha, ganando o no: cuenta para los rivales que se abren jugando. */
  played(mode) {
    const before = this.#readGuests(); // lo guardado: el juego puede estar abierto en dos pestañas
    this.guests = addPlayed(before, mode, loadDevice());
    saveGuests(this.guests);
    this.#welcome(openedBetween(before, this.guests, mode), mode);
  }
  /** ¿Es la primera vez que toca este rival, de los que se abren jugando? Desde ahí ya se le conoce. */
  debut(id, mode) {
    if (!listGuests(this.guests, mode).some((x) => x.id === id && x.fresh)) return false;
    this.guests = addSeen(this.guests, id);
    saveGuests(this.guests);
    return true;
  }
  #welcome(ids, mode) {
    const next = mode === LEAGUE ? 'tour' : 'torneo';
    this.prizes.push(...ids.map((id) => ({ tag: 'Nuevo personaje', many: 'Nuevos personajes', why: `Lo ganaste jugando. Te espera en tu próximo ${next}`, ...getCharacter(id, mode), art: h('img', { src: portrait(id, mode), alt: '' }) })));
  }

  /** Estrellas de todos los modos. */
  get total() { return totalStars(this.stars, this.feats); }

  /** Las estrellas nuevas de una partida terminada del modo id. places: el lugar de cada puesto. Las devuelve para celebrarlas. */
  win(id, state, places) {
    const won = newStars(this.stars[id], state, places, id);
    if (!won.length) return won;
    const sum = this.total, before = this.stars[id], after = this.stars[id] = addStars(before, won), opened = openedBy(id, before, after, this.kept);
    this.fresh.push(...won.map((w) => ({ ...w, scoring: id })), ...opened.map((rival) => ({ scoring: id, opened: rival })));
    this.prizes.push(...opened.map((rival) => ({ tag: 'Nuevo personaje', many: 'Nuevos personajes', ...getCharacter(rival, id), art: h('img', { src: portrait(rival, id), alt: '' }) })));
    saveStars(id, after);
    this.#openDecks(sum);
    return won;
  }

  /** Una partida en línea terminada: las estrellas de sus rivales y lo que suma a los logros. how: { won, pairs, tally } (addOnline). Devuelve todo lo que dio una estrella, para celebrarlo. */
  online(id, state, places, how) {
    const stars = this.win(id, state, places), feats = this.#feat(id, addOnline(this.feats, how), onlineGains).filter((x) => x.done);
    return [...stars, ...feats];
  }

  /** Lo que una fecha del tour suma a sus logros. Devuelve los que se completaron. */
  date(league) {
    const mine = standings(league).find((r) => r.id === ME);
    return this.#feat(LEAGUE, addDate(this.feats, league.level, mine.form, isOver(league) ? mine.place : null), leagueGains).filter((x) => x.done);
  }

  /** Guarda el mejor avance del torneo en ese nivel y, si se ganó, lo que cuenta para los logros. final: cómo se ganó (readFinal) o null. Devuelve los logros que avanzaron (gains). */
  duels(level, n, final) {
    this.reach = addReach(this.reach, level, n);
    saveStars(DUEL, this.reach);
    return final ? this.#feat(DUEL, addWin(this.feats, level, final), gains) : [];
  }
  /** Los logros que se juegan en la final de ese nivel. */
  atStake(level, tally) { return atStake(this.feats, level, tally); }

  #feat(id, after, changes) {
    const sum = this.total, before = this.feats, moved = changes(before, after);
    this.feats = after;
    saveFeats(after);
    this.fresh.push(...moved.map((x) => ({ feat: x.id, lit: x.lit, scoring: id })));
    this.#openDecks(sum);
    return moved;
  }

  /** Mazos que se abrieron desde que había esa cantidad de estrellas. Con eso queda anotado todo lo nuevo. */
  #openDecks(before) {
    this.prizes.push(...newDecks(before, this.total, this.kept.mazos).map(({ id, name, color }) => ({ tag: 'Nuevo mazo', many: 'Nuevos mazos', name, color, art: h('div.prize-deck', {}, deckPair(id)) })));
    this.kept = keepOpen(this.kept, this.stars, this.feats);
    saveKept(this.kept);
  }
}
