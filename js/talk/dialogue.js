// La conversación de la mesa. Con cada jugada: la memoria (chronicle.js) dice qué pasó, se busca la escena que mejor lo cuenta
// (scenes.js), quien habla le pone su voz (voices/) y el director (director.js) decide si vale la pena y en qué momento.
import { cleanHistory } from '../save/history.js';
import { WORDS } from './preview.js';
import { Chronicle } from './chronicle.js';
import { Director } from './director.js';
import { SCENES } from './scenes.js';
import { BASE, VOICES } from '../people/voices/index.js';
import { clock, recall } from './past.js';
import { seasonFacts } from './season.js';
import { cleanMemory, fill, pick } from './phrases.js';
import { byCups } from '../engine/scoring.js';

const FAMILY_REST = 150000; // una misma clase de comentario cansa aunque cambien las palabras
const YOURS = 1800; // lo que dura el letrero «Tu turno»: después sólo juega la persona
const MAX = 2; // veces que una escena puede salir en una partida
const AFTER = 20000; // lo que se deja pasar antes de la segunda parte de algo
const LUCK = 14; // cuánto puede el azar
const OWN = 2; // tener algo propio que decir anima un poco a hablar

const fits = (when, f) => Object.entries(when).every(([k, want]) => (Array.isArray(want) ? f[k] >= want[0] && f[k] <= want[1] : typeof want === 'boolean' ? !!f[k] === want : f[k] === want));

const both = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, [...(a[k] ?? []), ...(b[k] ?? [])]]));
/** El elenco de un modo. Si va encima de otro (over), cada quien suma lo suyo a lo que ya decía ahí; quien no estaba, entra con lo que trae. */
function castOf(voices, key) {
  const mine = Object.hasOwn(voices, key) ? voices[key] : null, under = mine?.over && castOf(voices, mine.over);
  return !under ? mine : { ...under, common: both(under.common, mine.common), cast: { ...mine.cast, ...Object.fromEntries(Object.entries(under.cast).map(([id, v]) => [id, { ...v, lines: both(v.lines, mine.cast[id]?.lines) }])) } };
}

export class Dialogue {
  /** used: frases oídas, también en otras partidas; onUse las recibe para guardarlas. past: últimas partidas. today: reloj del aparato. free: ¿se puede mostrar un globo ahora? people: los puestos en que hay personas. cast: qué elenco habla (una clave de voices), si no es el del modo. memory: quién mira la partida, si hay que contar algo más que lo de siempre. spoken(personaje, texto): los ms que dura su voz, si la frase se oye además de leerse. */
  constructor({ rng = Math.random, used = [], onUse = () => {}, past = [], today = () => new Date(), free = () => true, scenes = SCENES, base = BASE, voices = VOICES, people = [0], cast = null, memory = new Chronicle(people), spoken = () => 0, cadence } = {}) {
    Object.assign(this, { rng, onUse, today, free, scenes, base, voices, people, cast, spoken, used: cleanMemory(used), past: cleanHistory(past) });
    this.memory = memory; this.director = new Director(cadence); this.families = new Map(); this.times = {}; this.since = {}; this.casts = {};
  }
  get said() { return this.director.said; }

  /** Se le cuenta cada momento de la partida; t en ms. Devuelve los globos que salen ahora. */
  on(e, s, t) {
    const d = this.director, out = this.tick(t), f = this.memory.on(e, s), person = this.people.includes(e.player);
    if (e.type === 'luisa') d.luisa(e.until, t);
    if (e.type === 'deal' || e.type === 'roundEnd' || e.type === 'gameEnd') d.cut(t);
    if (person && e.type !== 'turn') d.drop((x) => x.yours); // la persona siguió jugando: sólo queda en pie lo que era sobre su jugada
    if (e.type === 'turn' && person) d.drop((x) => x.at < t + YOURS); // en su turno sólo termina lo que ya estaba saliendo
    if (e.type === 'laidDown' || e.over) d.drop();
    if (f && !d.waiting.length) this.#consider(f, s, t, e.season);
    return out;
  }

  /** Lo que ya toca mostrar. Recién ahora cuenta como dicho. */
  tick(t) {
    const out = this.director.tick(t, this.free());
    for (const x of out) {
      this.used = [...this.used.filter((u) => u !== x.line), x.line];
      this.onUse(this.used);
      if (x.re !== null) continue;
      this.families.set(x.family, t);
      for (const id of new Set([x.scene, x.family])) this.times[id] = (this.times[id] ?? 0) + 1;
      this.since[x.scene] = t;
      if (x.note) this.memory.note(x.seat, x.note);
    }
    return out;
  }

  /** Lo último que le dice un rival a la persona, con la partida ya terminada. won: si la ganó ella. null si todo lo suyo se oyó hace poco: mejor callar que repetir. */
  goodbye(s, seat, won) {
    const id = won ? 'byeYouWon' : 'byeIWon', seen = { you: this.people[0], seats: {}, crowd: s.players.length > 2 };
    const line = this.#line(id, this.scenes.find((x) => x.id === id), { seat, seen, voice: this.#voice(s, seat) }, s);
    if (line) this.onUse(this.used = [...this.used.filter((u) => u !== line.line), line.line]);
    return line && { player: s.players[seat], text: line.text, acts: line.acts };
  }

  /** Cuándo hay que volver a mirar, o null si no hay nada esperando. */
  get nextAt() { return this.director.waiting[0]?.at ?? null; }

  /** Quien habla: lo suyo en este modo y, debajo, lo de su oficio, salvo que en este modo sea otra persona (apart) o sólo use sus frases (only). */
  #mode(s) { const key = this.cast ?? s.scoring; return (this.casts[key] ??= [castOf(this.voices, key)])[0]; }
  #voice(s, seat) {
    const id = s.players[seat].character, mode = this.#mode(s), base = this.base[id] ?? {}, skin = mode?.cast[id] ?? {};
    return { talk: 0, react: 800, ...base, ...skin, likes: { ...base.likes, ...skin.likes }, own: (scene) => [...(skin.lines?.[scene] ?? []), ...(skin.only || mode?.apart ? [] : base.lines?.[scene] ?? [])], common: (scene) => (skin.only ? [] : [...(mode?.common?.[scene] ?? []), ...(byCups(s) ? mode?.cup?.[scene] ?? [] : [])]) };
  }

  #consider(f, s, t, season) {
    const found = [], chats = this.#mode(s)?.chats ?? [], now = f.on === 'start' ? clock(this.today()) : {};
    // A quién se le habla: a la persona que jugó o, si no fue una, a cualquiera de las que hay.
    const yous = this.people.includes(f.seats.actor) ? [f.seats.actor] : this.people;
    for (let seat = 0; seat < s.players.length; seat++) for (const you of this.people.includes(seat) ? [] : yous) {
      const voice = this.#voice(s, seat), id = s.players[seat].character, before = f.on === 'start' ? recall(this.past, id, s) : {}, race = season && f.on === 'start' && s.scores.length ? seasonFacts(season, s, seat) : {};
      const mine = this.said.filter((x) => x.seat === seat);
      const spent = mine.length >= (voice.most ?? Infinity), resting = t - (mine.at(-1)?.to ?? -Infinity) < (voice.rest ?? 0);
      const seen = { ...this.memory.seenBy(seat, f, you), ...now, ...before, ...race };
      for (const scene of [...this.scenes, ...chats]) {
        const family = scene.family ?? scene.id;
        if ((spent && !scene.always) || (resting && (!scene.always || scene.after))) continue; // lo que tiene que contarse no espera su descanso, salvo que sea la segunda parte de algo
        if ((scene.as && scene.as !== id) || (scene.with && !s.players.some((p) => p.character === scene.with)) || !fits(scene.when, seen)) continue;
        if ((this.times[scene.id] ?? 0) >= (scene.max ?? MAX) * (voice.often ?? 1) || (scene.familyMax && (this.times[family] ?? 0) >= scene.familyMax * (voice.often ?? 1))) continue;
        if (scene.after && !(t - this.since[scene.after] > AFTER)) continue; // la segunda parte de algo
        const score = scene.weight + (voice.own(scene.id).length ? OWN : 0) + voice.talk + (voice.likes[family] ?? 0) + this.rng() * LUCK
          - (t - (this.families.get(family) ?? -Infinity) > FAMILY_REST ? 0 : 24) - (this.said.at(-1)?.seat === seat ? 9 : 0);
        found.push({ scene, family, seat, seen, voice, score });
      }
    }
    const ending = f.on === 'roundEnd', need = this.director.need(t, ending || f.on === 'start');
    for (const x of found.sort((a, b) => b.score - a.score)) {
      if (x.score < need) return; // mejor callar
      const line = this.#line(x.scene.id, x.scene, x, s);
      if (!line) continue;
      const yours = this.people.includes(f.seats.actor), answer = x.scene.answers && this.director.mayAnswer(t) ? this.#answer(x, line, f, s) : null;
      Object.assign(line, { yours, family: x.family, note: x.scene.note, score: Math.round(x.score), need: Math.round(need) });
      this.director.book(answer ? [line, { ...answer, yours }] : [line], t, x.voice.react, ending ? this.director.c.closing : undefined);
      return;
    }
  }

  /**
   * Quien contesta puede ser el aludido (by: 'giver', 'actor', 'won') o cualquiera de los otros. when: qué tiene que ser cierto para él.
   * voice: de dónde salen sus frases propias, si no son sólo las que tiene para contestar esa escena.
   */
  #answer(x, line, f, s) {
    const { answers } = x.scene, others = answers.some((a) => !a.by) ? s.players.map((_, i) => [this.rng(), i]).sort((p, q) => p[0] - q[0]).map((p) => p[1]) : [];
    for (const seat of new Set([...answers.filter((a) => a.by).map((a) => f.seats[a.by]), ...others])) {
      if (!(seat >= 0) || this.people.includes(seat) || seat === x.seat) continue;
      const seen = this.memory.seenBy(seat, f, x.seen.you, x.seat), speaker = this.#voice(s, seat);
      for (const a of answers) {
        if ((a.by && f.seats[a.by] !== seat) || (a.as && a.as !== s.players[seat].character) || !fits(a.when ?? {}, seen)) continue;
        const said = this.#line(`${x.scene.id}:re`, a, { seat, seen, voice: speaker, asker: x.seat }, s, [line.line], a.voice);
        if (said) return said;
      }
    }
    return null;
  }

  /** id: la escena. ids: dónde buscar lo suyo, si no es sólo ahí. */
  #line(id, { lines = [], also, when, as }, { seat, seen, voice, asker }, s, taken = [], ids = [id]) {
    if (voice.only && !as) lines = []; // la mima no puede decir lo que diría cualquiera
    const you = s.players[seen.you].name.trim(), wide = [also ?? []].flat();
    // {otro}: a quien se contesta o, si la escena lo nombra, el jugador que en ella aparece como 'other'.
    // Si no nombra a nadie y hay una sola persona más en la mesa, es ella; si hay dos, no se sabe cuál y no se nombra a ninguna.
    const rest = this.people.filter((i) => i !== seen.you);
    const about = asker ?? seen.seats[Object.keys(when ?? {}).find((k) => when[k] === 'other')] ?? (rest.length === 1 ? rest[0] : null);
    const names = { tu: you.toLowerCase() === 'tú' ? null : you, otro: s.players[about]?.name, ...this.memory.words(seen), quien: seen.quien, dos: seen.dos, puntos: seen.puntos, fechas: seen.fechas > 1 ? WORDS[seen.fechas] : null };
    const general = (scene) => (voice.only ? [] : this.scenes.find((x) => x.id === scene)?.lines ?? []);
    const line = pick({ own: ids.flatMap(voice.own), common: [...lines, ...ids.flatMap(voice.common)], ownWide: wide.flatMap(voice.own), commonWide: wide.flatMap((x) => [...general(x), ...voice.common(x)]) },
      names, { used: [...this.used, ...taken], crowd: seen.crowd, usted: voice.usted, rng: this.rng });
    if (!line) return null;
    const text = fill(line, names);
    return { seat, line, acts: !!voice.acts, text, ms: this.spoken(s.players[seat].character, text), scene: id, about, re: asker ?? null };
  }
}
