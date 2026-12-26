// Lo que ya se dijo en el tour, para no repetirlo: ni en el mismo tour ni, mientras queden otras frases, en los siguientes.
// Cada frase se recuerda con una clave corta de su texto sin completar; si el texto cambia, cuenta como nueva.
export const keyOf = (line) => ([...line].reduce((n, c) => Math.imul(n ^ c.codePointAt(0), 16777619), 2166136261) >>> 0).toString(36);

const KEEP = 1200; // claves guardadas: más de lo que alcanzan a decir en cuatro tours

export class Memory {
  /** Lo dicho en este tour. */
  now = new Set();
  /** heard: claves de los tours anteriores, de la más antigua a la más reciente. */
  constructor(heard = []) { this.age = new Map(heard.map((k, i) => [k, i])); }
  /** La frase más fresca: una que nunca dijo; si no quedan, la que hace más tiempo no dice; y sólo si no hay más, una de este mismo tour. first: entre las nuevas, prefiere éstas. */
  pick(lines, rng, first = () => false) {
    const left = lines.filter((t) => !this.now.has(t)), able = left.length ? left : lines, age = (t) => this.age.get(keyOf(t)) ?? -1;
    const fresh = able.filter((t) => age(t) < 0), best = fresh.some(first) ? fresh.filter(first) : fresh;
    const line = best.length ? best[Math.floor(rng() * best.length)] : able.reduce((a, b) => (age(b) < age(a) ? b : a));
    this.now.add(line);
    return line;
  }
  /** Lo de antes más lo dicho ahora, para guardarlo. */
  static join(heard = [], said) { const now = [...new Set(said.map(keyOf))], again = new Set(now); return [...heard.filter((k) => !again.has(k)), ...now].slice(-KEEP); }
}
