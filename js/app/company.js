// Tessa acompaña los sábados en todo el juego: junta lo que ya está guardado y se lo cuenta a js/tessa/friend.js, que decide qué decir. Lo usan el inicio, las mesas y el Solitario. Cuándo está lo sabe la visita (js/tessa/index.js); entre semana, a veces manda un mensaje al terminar una partida.
import { INDIVIDUAL } from '../engine/names.js';
import { getCharacter } from '../people/characters.js';
import { cleanDeeds } from '../rewards/deeds.js';
import { cleanEncounters } from '../rewards/encounters.js';
import { readPlays } from '../rewards/plays.js';
import { cleanHistory, readGame } from '../save/history.js';
import { loadDeeds, loadDevice, loadEncounters, loadFriend, loadHistory, loadPlays, saveFriend } from '../save/storage.js';
import { cityName } from '../tessa/cities.js';
import { isCallDay } from '../tessa/call.js';
import { farewell, finished, noteFrom, storyOf, talk, tell, trustOf, welcome } from '../tessa/friend.js';
import { quietLine } from '../tessa/quiet.js';
import { clockAt, isMailDay, nightDay } from '../week/calendar.js';

const HOURS = 4; // lo que tiene que pasar para que vuelva a recibir, si el juego queda abierto
const WORDS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
const word = (n) => WORDS[n] ?? String(n);

export class Company {
  #now = null; // con qué recibió esta vez: { at, say }
  /** visit: su visita. started(): si ya se la conoce. name(): cómo se llama quien juega, o ''. mail(): el buzón, { read, waiting }. trip(): en qué va el tour. run(): días seguidos del solitario. */
  constructor(from) { this.from = from; }
  get here() { return this.from.visit.here; }
  /** Con qué ropa anda hoy (js/tessa/poses.js), o null si no está. */
  get wear() { return this.here ? this.story.wear : null; }
  /** La historia de este sábado (js/tessa/saturdays.js). */
  get story() { return this.#storyOf(this.from.visit.day); }
  /** La de ayer, para el domingo. */
  get lastStory() { return this.#storyOf(this.from.visit.day - 1); }
  /** Lo que deja dicho en el inicio si hoy no hay otra cosa: { kind, text, pose }, o null. Quien no la conoce, una invitación; el viernes, haya carta o no, que mañana viene; el otro día de cartas, su carta. event: si hoy hay evento */
  quiet(event) {
    const now = Date.now(), { eve } = this.from.visit;
    if (!this.from.started()) return event ? null : quietLine('tour', nightDay(now));
    if (eve) return { kind: 'eve', pose: 'confio', text: this.#storyOf(eve).eve };
    return isMailDay(now) ? quietLine(this.from.mail().waiting ? 'carta' : 'nada', nightDay(now)) : null;
  }
  #storyOf(day) { return storyOf(loadFriend(), day, { dog: this.from.mail().read >= 2 }); }

  #facts() {
    const { visit } = this.from, now = Date.now(), { games } = readPlays(loadPlays()), { hour, day } = clockAt(now), trip = this.from.trip(), mail = this.from.mail();
    const history = cleanHistory(loadHistory()), all = history.map(readGame), last = all.at(-1), names = (g) => g && getCharacter(g.rivals[0].id, g.scoring).name;
    const run = cleanDeeds(loadDeeds()).by[loadDevice()]?.run ?? 0, next = trip && !trip.place && trip.form.length ? cityName(trip.cities[trip.form.length]) : null, days = this.from.run();
    // Con quién le va mejor en Individual, contando desde que se anota.
    const people = {};
    for (const modes of Object.values(cleanEncounters(loadEncounters()).by)) for (const [id, [, wins]] of Object.entries(modes[INDIVIDUAL] ?? {})) people[id] = (people[id] ?? 0) + wins;
    const [rival, wins] = Object.entries(people).sort((a, b) => b[1] - a[1])[0] ?? [null, 0], lost = last && !last.won && last.lostTo[0];
    return {
      f: {
        day: this.here ? visit.day : day, hour: hour < 12 ? 'morning' : hour < 20 ? 'afternoon' : 'night', trust: trustOf(games), letter: mail.waiting > 0, dog: mail.read >= 2, days: visit.days,
        won: !last ? null : last.won || (last.lostTo.length ? false : null), slump: all.length >= 3 && all.slice(-3).every((g) => g.place > 1), streak: run, beaten: wins, run: days, trip: !!next,
      },
      names: { tu: this.from.name() || null, quien: last?.won ? names(history.at(-1)) : lost ? getCharacter(lost, last.scoring).name : null, n: word(run), rival: rival && getCharacter(rival, INDIVIDUAL).name, veces: word(wins), dias: String(days), faltan: word(visit.days), ciudad: next },
    };
  }

  /** Lo que dice en el inicio: lo mismo hasta que se termine una partida, o hasta la próxima vez que se abra. null si no está. */
  greeting() {
    if (!this.here) { this.#now = null; return null; }
    const { f, names } = this.#facts(), saved = loadFriend(), now = Date.now();
    if (this.#now?.day === f.day && !saved?.due && now - this.#now.at < HOURS * 36e5) return this.#now.say;
    const { say, friend } = welcome(saved, f, names, now), { wear } = storyOf(friend, f.day, f);
    saveFriend(friend);
    this.#now = { at: now, day: f.day, say: { ...say, wear } };
    return this.#now.say;
  }
  /** Se volvió de una mesa: ya había saludado, así que está ahí sin decir nada, salvo que la historia avance. */
  back() { if (this.#now) this.#now.say = { ...this.#now.say, text: '' }; }
  /** Se terminó una partida, en cualquier modo. */
  finished() { if (this.here) { this.from.visit.played(); saveFriend(finished(loadFriend(), Date.now())); } }

  /**
   * Lo que dice al terminar, junto al resultado: { text, pose, wear } o, entre semana y sólo a veces, un mensaje, { text, away }; o null.
   * won, place y seats: cómo terminó y entre cuántos. closed: las rondas que cerró. winner: quién ganó, si no fue la persona. before: quién ganó la vez anterior en este modo, si perdió. own: si la racha que se lleva es de este modo
   */
  farewell({ won, place = won ? 1 : 0, seats = 0, closed = 0, rivals = [], winner = null, before = null, own = false }) {
    if (!this.from.started()) return null;
    const { f, names } = this.#facts(), saved = loadFriend(), facts = { ...f, won, place, seats, closed, before: !!before && rivals.includes(before.id), ...(!own && { slump: false, streak: 0 }) };
    const { say, friend } = this.here ? farewell(saved, facts, { ...names, quien: won ? before?.name : winner, rondas: word(closed) }) : f.days > 0 && f.days < 6 && !isCallDay(Date.now()) ? noteFrom(saved, facts, names) : {};
    if (!say) return null;
    saveFriend(friend);
    return { ...say, wear: this.wear };
  }

  /** Al tocarla: lo que pregunta, { id, text, replies }, o lo que cuenta, { text }. */
  talk() {
    const { f } = this.#facts(), { friend, ...said } = talk(loadFriend(), f);
    saveFriend(friend);
    return said;
  }
  answer(id, reply) { saveFriend(tell(loadFriend(), id, reply, this.from.visit.day, Date.now())); }
}
