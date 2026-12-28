// Tessa acompaña en todo el juego: junta lo que ya está guardado y se lo cuenta a js/tessa/friend.js, que decide qué decir. Lo usan el inicio, las mesas y el Solitario; desde que se la conoce, al terminar la primera ciudad del Tour.
import { INDIVIDUAL } from '../engine/names.js';
import { getCharacter } from '../people/characters.js';
import { cleanDeeds } from '../rewards/deeds.js';
import { cleanEncounters } from '../rewards/encounters.js';
import { readPlays } from '../rewards/plays.js';
import { cleanHistory, readGame } from '../save/history.js';
import { loadDeeds, loadDevice, loadEncounters, loadFriend, loadHistory, loadPlays, saveFriend } from '../save/storage.js';
import { CITIES } from '../tessa/cities.js';
import { chat, farewell, talkFor, tell, trustOf, welcome } from '../tessa/friend.js';
import { dayOf } from '../tessa/visit.js';

const HOURS = 4; // lo que tiene que pasar para que vuelva a recibir, si el juego queda abierto
const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const word = (n) => WORDS[n] ?? String(n);

export class Company {
  #now = null; // con qué recibió esta vez, mientras no se juegue
  /** started(): si ya se la conoce. name(): cómo se llama quien juega, o ''. days(): en cuántos días pasa de visita. mail(): el buzón, { read, waiting }. trip(): en qué va el tour. run(): días seguidos del solitario. */
  constructor(from) { this.from = from; }
  get here() { return this.from.started(); }

  #facts() {
    const now = Date.now(), { games, played } = readPlays(loadPlays()), hour = new Date(now).getHours(), away = played ? dayOf(now) - dayOf(played) : 0, trip = this.from.trip(), mail = this.from.mail();
    const history = cleanHistory(loadHistory()), all = history.map(readGame), last = all.at(-1), names = (g) => g && getCharacter(g.rivals[0].id, g.scoring).name;
    const run = cleanDeeds(loadDeeds()).by[loadDevice()]?.run ?? 0, next = trip && !trip.place && trip.form.length ? CITIES[trip.form.length]?.name : null, days = this.from.run();
    // Con quién le va mejor en Individual, contando desde que se anota.
    const people = {};
    for (const modes of Object.values(cleanEncounters(loadEncounters()).by)) for (const [id, [, wins]] of Object.entries(modes[INDIVIDUAL] ?? {})) people[id] = (people[id] ?? 0) + wins;
    const [rival, wins] = Object.entries(people).sort((a, b) => b[1] - a[1])[0] ?? [null, 0], lost = last && !last.won && last.lostTo[0];
    return {
      f: {
        day: dayOf(now), hour: hour < 6 ? 'late' : hour < 12 ? 'morning' : hour < 20 ? 'afternoon' : 'night', away: away >= 5 ? 'long' : 'near', trust: trustOf(games), letter: mail.waiting > 0, dog: mail.read >= 2, days: this.from.days(),
        won: !last ? null : last.won || (last.lostTo.length ? false : null), slump: all.length >= 3 && all.slice(-3).every((g) => g.place > 1), streak: run, beaten: wins, run: days, trip: !!next,
      },
      names: { tu: this.from.name() || null, quien: last?.won ? names(history.at(-1)) : lost ? getCharacter(lost, last.scoring).name : null, n: word(run), rival: rival && getCharacter(rival, INDIVIDUAL).name, veces: word(wins), dias: String(days), ciudad: next },
    };
  }

  /** Lo que dice en el inicio: lo mismo hasta que se juegue, o hasta la próxima vez que se abra. null si no se la conoce. */
  greeting() {
    if (!this.here) return null;
    if (this.#now && Date.now() - this.#now.at < HOURS * 36e5) return this.#now.say;
    const { f, names } = this.#facts(), { say, friend } = welcome(loadFriend(), f, names, Date.now());
    saveFriend(friend);
    this.#now = { at: Date.now(), say };
    return say;
  }
  /** Se volvió de una mesa: ya saludó, así que está ahí sin decir nada. */
  played() { if (this.#now) this.#now.say = { ...this.#now.say, text: '' }; }

  /** En el podio. before: quién ganó la vez anterior en este modo, si perdió la persona. closed: las rondas que cerró. */
  farewell({ won, place, closed, rivals, winner, before }) {
    if (!this.here) return null;
    const { f, names } = this.#facts();
    const { say, friend } = farewell(loadFriend(), { ...f, won, place, closed, before: !!before && rivals.includes(before.id) }, { ...names, quien: won ? before?.name : winner, rondas: word(closed) });
    saveFriend(friend);
    return say;
  }

  /** Al tocarla: { text, replies } o, si ya conversaron hoy, { text }. */
  talk() { const { f } = this.#facts(), t = talkFor(loadFriend(), f); return t ? { id: t.id, text: t.text, replies: t.replies } : { text: chat() }; }
  answer(id, reply) { saveFriend(tell(loadFriend(), id, reply, dayOf(Date.now()))); }
}
