// Cuántas cartas faltan para bajarse, sin armar el plan. Da lo mismo que solve().cost (lo prueba
// tests/ai.test.js) pero mucho más rápido: los rivales lo consultan miles de veces por turno.
import { cardKey } from './cards.js';
import { isFull } from './rules.js';

const bits = new Uint8Array(1 << 13).map((_, i) => { let n = 0; for (let x = i; x; x &= x - 1) n++; return n; });
const windowCache = new Map();
/** Las escalas posibles de una pinta, como máscaras de 13 bits. */
function windows({ minRun, wrapRuns }) {
  const id = minRun * 2 + (wrapRuns ? 1 : 0);
  if (!windowCache.has(id)) {
    const list = [];
    for (let start = 0; start < (wrapRuns ? 13 : 15 - minRun); start++) {
      let mask = 0;
      for (let i = 0; i < minRun; i++) mask |= 1 << ((start + i) % 13);
      list.push(mask);
    }
    windowCache.set(id, list);
  }
  return windowCache.get(id);
}

/** Mano resumida en cuántas copias hay de cada carta; se le puede sumar o quitar una sin rehacerla. */
export function tally(hand) {
  const count = new Int8Array(53);
  for (const c of hand) count[cardKey(c)]++;
  return count;
}

/** Costo de la mano resumida; si no baja de `limit` devuelve `limit`. */
export function costOf(count, needs, rules, limit = Infinity) {
  const jokers = count[52];
  if (isFull(needs[0])) return fullCost(count, jokers, needs[0], rules, limit);
  let trios = 0;
  for (const n of needs) if (n === 'trio') trios++;
  const runs = needs.length - trios, { minRun, minTrio, maxJokers } = rules;
  const one = [0, 0, 0, 0], two = [0, 0, 0, 0], ranks = new Int8Array(13);
  for (let k = 0; k < 52; k++) if (count[k]) {
    const s = (k / 13) | 0, r = k % 13;
    one[s] |= 1 << r;
    if (count[k] > 1) two[s] |= 1 << r;
    ranks[r] += count[k];
  }
  let best = limit;

  // sum = cartas que faltan; room = comodines que caben en lo elegido
  const finish = (sum, room) => {
    if (!trios) { best = Math.min(best, sum - Math.min(jokers, room)); return; }
    const have = new Int8Array(minTrio + 1);
    let split = 0;
    for (let r = 0; r < 13; r++) {
      let n = ranks[r];
      if (n >= 4 && n % minTrio === 1) split++;
      for (; n >= minTrio; n -= minTrio) have[minTrio]++;
      if (n > 0) have[n]++;
    }
    // Con dos comodines, cuatro iguales también rinden como dos pares.
    for (let s = 0; s <= (jokers > 1 && trios > 1 ? split : 0); s++) {
      let left = trios, total = sum, fit = room;
      for (let h = minTrio; h >= 0 && left; h--) {
        let n = h ? have[h] : left;
        if (s) n += h === 2 ? 2 * s : h === minTrio || h === 1 ? -s : 0;
        n = Math.min(n, left);
        left -= n; total += n * (minTrio - h); fit += n * Math.min(minTrio - h, maxJokers);
      }
      best = Math.min(best, total - Math.min(jokers, fit));
    }
  };
  if (!runs) { finish(0, 0); return best; }

  // Escalas posibles, de la que menos cartas pide a la que más: [faltan, pinta, máscara, …]
  const byMiss = Array.from({ length: minRun }, () => []), shapes = windows(rules);
  for (let s = 0; s < 4; s++) if (one[s]) for (let i = 0; i < shapes.length; i++) {
    const miss = minRun - bits[one[s] & shapes[i]];
    if (miss < minRun && miss - jokers < best) byMiss[miss].push(miss, s, shapes[i]);
  }
  const list = [].concat(...byMiss, [minRun, 0, 0]);

  const search = (from, picked, sum, room) => {
    if (picked === runs) return finish(sum, room);
    for (let i = from; i < list.length; i += 3) {
      if (sum + list[i] * (runs - picked) - jokers >= best) return; // ordenadas: nada mejor adelante
      const s = list[i + 1], have = one[s] & list[i + 2];
      const take = (keys) => {
        const miss = minRun - bits[keys];
        if (sum + miss - jokers >= best) return;
        const o = one[s], t = two[s];
        one[s] = o & ~(keys & ~t); two[s] = t & ~keys;
        if (trios) for (let k = keys; k; k &= k - 1) ranks[31 - Math.clz32(k & -k)]--;
        search(i, picked + 1, sum + miss, room + Math.min(miss, maxJokers));
        if (trios) for (let k = keys; k; k &= k - 1) ranks[31 - Math.clz32(k & -k)]++;
        one[s] = o; two[s] = t;
      };
      take(have);
      // A veces conviene poner un comodín en la escala y ceder la carta a otra combinación.
      if (jokers > 1 && needs.length > 1 && bits[have] === minRun)
        for (let k = have; k; k &= k - 1) take(have & ~(k & -k));
      if (best <= 0) return;
    }
  };
  search(0, 0, 0, 0);
  return best;
}

const CLASSES = { sucia: [[0, 1, 2, 3]], color: [[0, 2], [1, 3]], real: [[0], [1], [2], [3]] };
function fullCost(count, jokers, type, rules, limit) {
  let best = limit;
  for (const suits of CLASSES[type]) {
    let have = 0;
    for (let r = 0; r < 13; r++) for (const s of suits) if (count[s * 13 + r]) { have++; break; }
    best = Math.min(best, 13 - have - Math.min(jokers, rules.fullJokers[type], 13 - have));
  }
  return best;
}
