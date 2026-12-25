// Decide cuándo se habla. No sabe qué se dice: recibe cuánto interesa un momento y contesta si vale romper el silencio, y en qué segundo.
// Todo pasa por el tiempo que le entregan, sin relojes propios: en las pruebas se juega una hora en un instante.
export const CADENCE = {
  base: 60,        // interés mínimo para abrir la boca con la mesa tranquila
  after: 60,       // cuánto sube ese mínimo justo después de una frase…
  settle: 15000,   // …y en cuántos ms se le va pasando
  pause: .3,       // al terminar la ronda ese salto cuenta menos: nadie está jugando
  load: 9,         // sube otro poco por cada globo del último minuto y medio, hasta tres
  window: 90000,
  bored: [50000, 3500, 16], // tras 50 s de silencio baja un punto cada 3,5 s, hasta 16
  patience: 3500,  // si no se pudo decir en este rato, ya no viene al caso
  luisa: 300,      // respiro después de Luisa
  between: 350,    // entre una frase y su respuesta
  exchange: 60000, // descanso entre dos conversaciones
};
/** Lo que se ve un globo: el doble de lo que se demora en leerse, más o menos. */
export const lasts = (text) => 1400 + text.length * 55;

export class Director {
  said = []; // { at, to, seat, text, … } ya en pantalla
  waiting = []; // lo decidido que todavía no sale
  quietUntil = -Infinity; // Luisa está hablando
  talkedAt = -Infinity; // última conversación

  constructor(cadence = CADENCE) { this.c = cadence; }

  /** Interés que hace falta para hablar en el momento t. pause: terminó la ronda, y ahí nadie está jugando. */
  need(t, pause = false) {
    const c = this.c, last = this.said.at(-1);
    if (!last) return c.base;
    const quiet = Math.max(0, t - last.to), recent = this.said.filter((x) => x.to > t - c.window).length;
    const [from, step, most] = c.bored;
    return c.base + c.after * (pause ? c.pause : 1) * Math.exp(-quiet / c.settle) + c.load * Math.min(3, recent) - Math.min(most, Math.max(0, (quiet - from) / step));
  }

  luisa(until, t) {
    this.quietUntil = until;
    const now = this.said.at(-1);
    if (now?.to > t) now.to = t; // le cede la palabra
    this.waiting = [];
  }

  /** ¿Cabe una respuesta, o ya conversaron hace poco? */
  mayAnswer(t) { return t - this.talkedAt > this.c.exchange; }

  /** lines: la frase y, si hay, sus respuestas en orden. Devuelve false si ya no alcanza a salir a tiempo. */
  book(lines, t, react, patience = this.c.patience) {
    const busy = this.said.at(-1);
    let at = Math.max(t + react, this.quietUntil + this.c.luisa, busy ? busy.to + this.c.between : 0);
    if (at - t > patience) return false;
    this.waiting = lines.map((x) => { const line = { ...x, asked: t, at, to: at + lasts(x.text) }; at = line.to + this.c.between; return line; });
    if (lines.length > 1) this.talkedAt = t;
    return true;
  }

  /** Muestra lo que ya le toca. Devuelve lo que acaba de salir. */
  tick(t) {
    const out = this.waiting.filter((x) => x.at <= t);
    this.waiting = this.waiting.filter((x) => x.at > t);
    this.said.push(...out);
    return out;
  }

  /** La mesa siguió: lo que esperaba turno ya no viene al caso. */
  drop(keep = () => false) { this.waiting = this.waiting.filter(keep); }
  cut(t) { const now = this.said.at(-1); if (now?.to > t) now.to = t; this.waiting = []; }
}
