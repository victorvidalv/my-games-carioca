// Cuántas veces se puede intentar algo en un rato. En memoria: al reiniciar parte de cero.
export class Limit {
  constructor(max, ms, clock = Date.now) { Object.assign(this, { max, ms, clock, seen: new Map() }); }
  /** Cuenta uno. ¿Todavía se puede? */
  take(who) {
    const now = this.clock();
    if (this.seen.size > 5000) for (const [k, x] of this.seen) if (x.until <= now) this.seen.delete(k);
    let x = this.seen.get(who);
    if (!x || x.until <= now) this.seen.set(who, x = { n: 0, until: now + this.ms });
    return ++x.n <= this.max;
  }
}
