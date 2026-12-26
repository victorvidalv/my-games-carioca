// Un reloj que avanza sólo cuando se le pide: una partida de media hora se prueba en un instante.
export class FakeClock {
  t = 1_000_000; #jobs = new Map(); #n = 0;
  now() { return this.t; }
  after(ms, fn) { const id = ++this.#n; this.#jobs.set(id, { at: this.t + ms, fn, id }); return () => this.#jobs.delete(id); }
  /** Avanza ms y hace todo lo que tocaba en ese rato, en orden. until(): para antes si ya pasó lo que se esperaba. */
  run(ms, until = () => false) {
    const end = this.t + ms;
    while (!until()) {
      const next = [...this.#jobs.values()].sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!next || next.at > end) { this.t = end; return; }
      this.t = Math.max(this.t, next.at);
      this.#jobs.delete(next.id);
      next.fn();
    }
  }
}
