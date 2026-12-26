// Cuántas veces se puede intentar algo en un rato. En memoria: al reiniciar parte de cero.
export class Limit {
  constructor(max, ms, clock = Date.now) { Object.assign(this, { max, ms, clock, seen: new Map() }); }
  #of(who) { const x = this.seen.get(who); return x && x.until > this.clock() ? x : null; }
  /** ¿Ya gastó todas las que tenía? No cuenta ninguna. */
  full(who) { return (this.#of(who)?.n ?? 0) >= this.max; }
  /** Cuenta uno. ¿Todavía se puede? */
  take(who) {
    const now = this.clock();
    if (this.seen.size > 5000) for (const [k, x] of this.seen) if (x.until <= now) this.seen.delete(k);
    let x = this.#of(who);
    if (!x) this.seen.set(who, x = { n: 0, until: now + this.ms });
    return ++x.n <= this.max;
  }
}
