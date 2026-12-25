// Une las piezas: los hechos (hechos.js) buscan una escena (escenas.js), quien habla le pone su voz (voces.js) y el director decide el momento.
import { Chronicle } from './hechos.js';
import { Director } from './director.js';
import { SCENES } from './escenas.js';
import { VOICES, CHATS, PLAIN_VOICE } from './voces.js';

const REST = 120; // frases distintas antes de volver a oír una, como hoy
const FAMILY_REST = 150000; // una misma clase de chiste cansa aunque cambien las palabras
const YOURS = 1800; // lo que dura el letrero «Tu turno»
const MAX = 2; // veces que una escena puede salir en una partida
const fits = (when, f) => Object.entries(when ?? {}).every(([k, want]) => (Array.isArray(want) ? f[k] >= want[0] && f[k] <= want[1] : typeof want === 'boolean' ? !!f[k] === want : f[k] === want));

export class Dialogue {
  /** used: frases oídas, también en otras partidas. */
  constructor({ rng = Math.random, used = [], scenes = [...SCENES, ...CHATS], voices = VOICES, cadence } = {}) {
    Object.assign(this, { rng, used: [...used], scenes, voices });
    this.memory = new Chronicle(); this.director = new Director(cadence); this.families = new Map(); this.times = {};
  }
  get said() { return this.director.said; }

  voice(s, seat) { return this.voices[s.scoring]?.[s.players[seat].character] ?? PLAIN_VOICE; }

  /** Se le cuenta cada momento de la partida; t en ms. Devuelve los globos que salen ahora. */
  on(e, s, t) {
    const d = this.director, out = d.tick(t), f = this.memory.on(e, s);
    if (e.type === 'luisa') d.luisa(e.until, t);
    if (e.type === 'deal' || e.type === 'gameEnd') d.cut(t);
    if (e.player === 0 && e.type !== 'turn') d.drop((x) => x.yours); // la persona siguió jugando: sólo queda en pie lo que era sobre su jugada
    if (e.type === 'turn' && e.player === 0) d.drop((x) => x.at < t + YOURS); // en tu turno sólo termina lo que ya estaba saliendo
    if (e.type === 'laidDown' || e.over) d.drop();
    if (f && !d.waiting.length) this.#consider(f, s, t);
    return out;
  }

  #consider(f, s, t) {
    const found = [];
    for (let seat = 1; seat < s.players.length; seat++) {
      const seen = this.memory.seenBy(seat, f), voice = this.voice(s, seat);
      for (const scene of this.scenes) {
        if ((scene.mode && scene.mode !== s.scoring) || (scene.as && scene.as !== s.players[seat].character)) continue;
        if (scene.needs && !s.players.some((p) => p.character === scene.needs)) continue;
        if (!fits(scene.when, seen) || (this.times[scene.id] ?? 0) >= (scene.max ?? MAX) || (scene.familyMax && (this.times[scene.family] ?? 0) >= scene.familyMax)) continue;
        const rested = t - (this.families.get(scene.family ?? scene.id) ?? -Infinity) > FAMILY_REST;
        const score = scene.weight + (voice.lines[scene.id] ? 6 : 0) + voice.talk + (voice.likes[scene.family ?? scene.id] ?? 0)
          + this.rng() * 14 - (rested ? 0 : 24) - (this.said.at(-1)?.seat === seat ? 6 : 0);
        found.push({ scene, seat, seen, voice, score });
      }
    }
    const need = this.director.need(t, f.on === 'roundEnd');
    for (const x of found.sort((a, b) => b.score - a.score)) {
      if (x.score < need) return; // mejor callar
      const line = this.#line(x.scene, x, s);
      if (!line) continue;
      line.yours = f.seats.actor === 0;
      const lines = [line], answer = x.scene.answers && this.director.mayAnswer(t) ? this.#answer(x, f, s) : null;
      if (answer) lines.push({ ...answer, yours: line.yours });
      if (!this.director.book(lines, t, x.voice.react, f.on === 'roundEnd' ? 5000 : undefined)) return;
      for (const l of lines) this.used = [...this.used.filter((u) => u !== l.line), l.line];
      this.families.set(x.scene.family ?? x.scene.id, t);
      for (const id of new Set([x.scene.id, x.scene.family ?? x.scene.id])) this.times[id] = (this.times[id] ?? 0) + 1;
      if (x.scene.note) this.memory.note(x.seat, x.scene.note);
      Object.assign(line, { score: Math.round(x.score), need: Math.round(need) });
      return;
    }
  }

  /** Quien contesta puede ser el aludido (by: 'giver', 'actor', 'won') o cualquiera de los otros. */
  #answer(x, f, s) {
    for (const a of x.scene.answers) {
      const seats = a.by ? [f.seats[a.by]] : s.players.map((_, i) => i).sort(() => this.rng() - .5);
      for (const seat of seats) {
        if (!(seat > 0) || seat === x.seat || (a.as && a.as !== s.players[seat].character)) continue;
        const seen = this.memory.seenBy(seat, f);
        if (!fits(a.when, seen)) continue;
        const line = this.#line({ id: `${x.scene.id}:re`, lines: a.lines, when: a.when }, { seat, seen, voice: this.voice(s, seat), asker: x.seat }, s);
        if (line) return line;
      }
    }
    return null;
  }

  #line(scene, { seat, seen, voice, asker }, s) {
    const you = s.players[0].name.trim(), name = (i) => s.players[i]?.name;
    // {otro}: a quien se contesta o, si la escena lo nombra, el jugador que en ella aparece como 'other'.
    const about = asker ?? seen.seats[Object.keys(scene.when ?? {}).find((k) => scene.when[k] === 'other')];
    const names = { tu: you.toLowerCase() === 'tú' ? null : you, otro: name(about), ...this.memory.words(seen) };
    const ok = (l) => [...l.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]);
    const recent = new Set(this.used.slice(-REST)), fresh = (list) => (list ?? []).filter((l) => ok(l) && !recent.has(l));
    const own = fresh(voice.lines[scene.id]), common = fresh([...(scene.lines ?? []), ...(seen.crowd ? scene.crowd ?? [] : [])]);
    const pool = own.length && (!common.length || this.rng() < .75) ? own : common;
    if (!pool.length) return null;
    const line = pool[Math.floor(this.rng() * pool.length)], text = line.replace(/\{(\w+)\}/g, (_, k) => names[k]);
    return { seat, line, text: text.replace(/^[¡¿…\s]*\p{L}/u, (c) => c.toUpperCase()), scene: scene.id, own: own.includes(line), re: asker ?? null, about: about ?? null };
  }
}
