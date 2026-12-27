// Decide cuándo se habla. No sabe qué se dice: recibe cuánto interesa un momento y contesta si vale romper el silencio, y en qué segundo.
// Todo pasa por el tiempo que le entregan, sin relojes propios: en las pruebas se juega una hora en un instante.
export const CADENCE = {
  base: 60,        // interés mínimo para abrir la boca con la mesa tranquila
  after: 60,       // cuánto sube ese mínimo justo después de una frase…
  settle: 15000,   // …y en cuántos ms se le va pasando
  pause: .3,       // entre una ronda y otra ese salto cuenta menos: nadie está jugando
  load: 10,        // sube otro poco por cada globo del último minuto y medio, hasta tres
  window: 90000,
  bored: [50000, 3500, 16], // tras 50 s de silencio baja un punto cada 3,5 s, hasta 16
  patience: 3500,  // si no se pudo decir en este rato, ya no viene al caso…
  closing: 5000,   // …salvo al terminar la ronda, que hay tiempo
  luisa: 300,      // respiro después de Luisa
  between: 350,    // entre una frase y su respuesta
  exchange: 70000, // descanso entre dos conversaciones
};
/** Lo que se ve un globo, en ms: el doble de lo que se demora en leerse, más o menos. voice: los ms que dura, si además se oye: nadie habla antes de que termine. */
export const lasts = (text, voice = 0) => Math.max(1400 + text.length * 55, voice);

export class Director {
  said = []; // { at, to, seat, text, … } ya en pantalla
  waiting = []; // lo decidido que todavía no sale, en orden
  quietUntil = -Infinity; // hasta cuándo habla Luisa
  talkedAt = -Infinity; // última conversación entre rivales

  constructor(cadence = CADENCE) { this.c = cadence; }

  /** Interés que hace falta para hablar en el momento t. pause: están entre una ronda y otra. */
  need(t, pause = false) {
    const c = this.c, last = this.said.at(-1);
    if (!last) return c.base;
    const quiet = Math.max(0, t - last.to), recent = this.said.filter((x) => x.to > t - c.window).length, [from, step, most] = c.bored;
    return c.base + c.after * (pause ? c.pause : 1) * Math.exp(-quiet / c.settle) + c.load * Math.min(3, recent) - Math.min(most, Math.max(0, (quiet - from) / step));
  }

  /** ¿Cabe una respuesta, o ya conversaron hace poco? */
  mayAnswer(t) { return t - this.talkedAt > this.c.exchange; }

  /** lines: la frase y, si hay, sus respuestas. react: ms que demora quien habla. Devuelve false si no alcanza a salir a tiempo. */
  book(lines, t, react, patience = this.c.patience) {
    const at = Math.max(t + react, this.quietUntil + this.c.luisa, (this.said.at(-1)?.to ?? -Infinity) + this.c.between);
    if (at - t > patience) return false;
    this.waiting = lines.map((x) => ({ ...x, asked: t, soonest: t + react, latest: t + patience }));
    this.#line(at);
    return true;
  }

  /** Pone lo que espera en fila desde el momento at. */
  #line(at) {
    for (const x of this.waiting) { x.at = at; x.to = at + lasts(x.text, x.ms); at = x.to + this.c.between; }
  }

  /** Luisa habla hasta ese momento: se le cede la palabra y lo que esperaba se acomoda, si todavía viene al caso. */
  luisa(until, t) {
    this.quietUntil = until;
    this.#stop(t);
    const next = this.waiting[0];
    if (!next) return;
    const at = Math.max(next.soonest ?? t, t, until + this.c.luisa);
    if (at > next.latest) this.waiting = []; else this.#line(at);
  }

  /** Entrega lo que ya toca mostrar. free: false si ahora no se puede (se arrastra una carta, hay algo abierto encima); entonces espera un poco. */
  tick(t, free = true) {
    const next = this.waiting[0];
    if (!next || next.at > t) return [];
    if (!free) { if (t > next.latest) this.waiting = []; else this.#line(t + 200); return []; }
    if (t > next.at + 250) this.#line(t); // el aparato se atrasó: se cuenta desde que de verdad sale
    this.waiting.shift();
    this.said.push(next);
    if (next.re !== null && next.re !== undefined) this.talkedAt = t;
    return [next];
  }

  /** La mesa siguió: lo que esperaba turno ya no viene al caso, salvo lo que diga keep. */
  drop(keep = () => false) { this.waiting = this.waiting.filter(keep); }
  cut(t) { this.#stop(t); this.waiting = []; }
  #stop(t) { const now = this.said.at(-1); if (now?.to > t) now.to = t; }
}
