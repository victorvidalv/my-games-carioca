// Busca la mejor forma de cumplir la ronda con una mano dada.
// `cost` = cartas que faltan para poder bajarse (0 = ya te puedes bajar).
// Lo usan la CPU y el botón "Sugerir".
import { cardKey, colorOf } from './cards.js';
import { posToRank, analyze, extendMeld } from './melds.js';
import { isFull } from './rules.js';

const windowCache = new Map();
function runWindows(rules) {
  const id = `${rules.minRun}|${rules.wrapRuns}`;
  if (!windowCache.has(id)) {
    const list = [];
    const last = rules.wrapRuns ? 13 : 15 - rules.minRun;
    for (let suit = 0; suit < 4; suit++)
      for (let start = 1; start <= last; start++)
        list.push(Array.from({ length: rules.minRun }, (_, i) => suit * 13 + posToRank(start + i) - 1));
    windowCache.set(id, list);
  }
  return windowCache.get(id);
}

/** Costo total tras repartir los comodines, con tope por combinación. */
function costOf(missing, jokers, maxJokers) {
  let sum = 0, usable = 0;
  for (const m of missing) { sum += m; usable += Math.min(m, maxJokers); }
  return sum - Math.min(jokers, usable);
}

/**
 * limit: sólo interesan soluciones con costo < limit (acelera las consultas sí/no).
 * Devuelve { cost, plan } — plan es null si nada mejora el límite.
 */
export function solve(hand, needs, rules, limit = Infinity) {
  const cnt = new Int8Array(52);
  let jokers = 0;
  for (const c of hand) c.joker ? jokers++ : cnt[cardKey(c)]++;
  if (isFull(needs[0])) return solveFull(cnt, jokers, needs[0], rules, limit);

  const nTrios = needs.filter((n) => n === 'trio').length;
  const nRuns = needs.length - nTrios;
  let best = { cost: limit, plan: null };

  const finish = (runs, missing) => {
    // Con las escalas elegidas, lo óptimo es tomar los números más repetidos.
    const counts = [];
    for (let r = 0; r < 13; r++) counts.push(cnt[r] + cnt[r + 13] + cnt[r + 26] + cnt[r + 39]);
    // Con dos comodines, cuatro iguales también rinden como dos pares: 5-5-★ y 5-5-★.
    const splittable = jokers > 1 && nTrios > 1 ? counts.flatMap((n, r) => (n >= 4 && n % rules.minTrio === 1 ? [r] : [])) : [];
    for (let mask = 0; mask < 1 << splittable.length; mask++) {
      const options = counts.flatMap((n, r) => {
        const out = [];
        let left = n;
        if (mask & (1 << splittable.indexOf(r)) && splittable.includes(r)) {
          out.push({ rank: r + 1, have: 2 }, { rank: r + 1, have: 2 });
          left -= 4;
        }
        for (; left > 0 || !out.length; left -= rules.minTrio) out.push({ rank: r + 1, have: Math.min(rules.minTrio, left) });
        return out;
      }).sort((a, b) => b.have - a.have).slice(0, nTrios);
      const cost = costOf([...missing, ...options.map((t) => rules.minTrio - t.have)], jokers, rules.maxJokers);
      if (cost < best.cost) best = { cost, plan: { runs: runs.slice(), trios: options } };
    }
  };

  const candidates = nRuns
    ? runWindows(rules)
        .map((keys) => ({ keys, base: keys.reduce((m, k) => m + (cnt[k] ? 0 : 1), 0) }))
        .filter((c) => c.base < rules.minRun)
        .sort((a, b) => a.base - b.base)
    : [];
  if (nRuns) candidates.push({ keys: [], base: rules.minRun, empty: true });

  const search = (from, runs, missing, sum) => {
    if (runs.length === nRuns) return finish(runs, missing);
    const remaining = nRuns - runs.length;
    for (let i = from; i < candidates.length; i++) {
      const cand = candidates[i];
      if (sum + cand.base * remaining - jokers >= best.cost) return; // ordenadas: nada mejor adelante
      const have = cand.keys.filter((k) => cnt[k] > 0);
      const take = (keys) => {
        const miss = rules.minRun - keys.length;
        if (sum + miss - jokers >= best.cost) return;
        for (const k of keys) cnt[k]--;
        runs.push(keys); missing.push(miss);
        search(i, runs, missing, sum + miss);
        runs.pop(); missing.pop();
        for (const k of keys) cnt[k]++;
      };
      take(have);
      // A veces conviene poner un comodín en la escala y ceder la carta a otra combinación.
      if (jokers > 1 && have.length === rules.minRun && needs.length > 1)
        for (const skip of have) take(have.filter((k) => k !== skip));
      if (best.cost <= 0) return;
    }
  };
  search(0, [], [], 0);
  return best;
}

function solveFull(cnt, jokers, type, rules, limit) {
  const classes = type === 'sucia' ? [[0, 1, 2, 3]]
    : type === 'color' ? [[0, 2], [1, 3]]
    : [[0], [1], [2], [3]];
  let best = { cost: limit, plan: null };
  for (const suits of classes) {
    const keys = [];
    for (let r = 0; r < 13; r++) {
      const suit = suits.find((s) => cnt[s * 13 + r] > 0);
      if (suit !== undefined) keys.push(suit * 13 + r);
    }
    const cost = 13 - keys.length - Math.min(jokers, rules.fullJokers[type], 13 - keys.length);
    if (cost < best.cost) best = { cost, plan: { full: keys } };
  }
  return best;
}

/**
 * Convierte un plan en grupos de cartas reales, en el orden de `needs`.
 * Reparte los comodines donde faltan cartas. Devuelve { cost, groups, rest }.
 */
export function buildGroups(hand, needs, rules) {
  const { cost, plan } = solve(hand, needs, rules);
  const pool = hand.slice();
  const takeWhere = (test) => {
    const i = pool.findIndex(test);
    return i < 0 ? null : pool.splice(i, 1)[0];
  };
  const takeKeys = (keys) => keys.map((k) => takeWhere((c) => cardKey(c) === k)).filter(Boolean);

  if (plan.full) {
    const cards = takeKeys(plan.full);
    for (let n = Math.min(13 - cards.length, rules.fullJokers[needs[0]]); n > 0; n--) {
      const j = takeWhere((c) => c.joker);
      if (j) cards.push(j);
    }
    return { cost, groups: [cards], rest: pool };
  }

  const runs = plan.runs.map((keys) => ({ size: rules.minRun, cards: takeKeys(keys) }));
  const trios = plan.trios.map(({ rank, have }) => {
    const cards = [];
    while (cards.length < have) {
      const c = takeWhere((x) => x.rank === rank);
      if (!c) break;
      cards.push(c);
    }
    return { size: rules.minTrio, cards };
  });
  // Primero se completan las combinaciones a las que les falta menos.
  const open = [...runs, ...trios].filter((g) => g.cards.length < g.size && g.cards.length)
    .sort((a, b) => (a.size - a.cards.length) - (b.size - b.cards.length));
  for (const g of open)
    for (let n = Math.min(g.size - g.cards.length, rules.maxJokers); n > 0; n--) {
      const j = takeWhere((c) => c.joker);
      if (j) g.cards.push(j);
    }
  const groups = needs.map((n) => (n === 'trio' ? trios : runs).shift().cards);
  return { cost, groups, rest: pool };
}

/** Grupos listos para bajarse, agrandados con las cartas sobrantes que calcen. */
export function completeGroups(hand, needs, rules) {
  const { cost, groups, rest } = buildGroups(hand, needs, rules);
  if (cost > 0) return null;
  const melds = groups.map((g, i) => analyze(needs[i], g, rules));
  let changed = true;
  while (changed) {
    changed = false;
    for (let c = rest.length - 1; c >= 0; c--)
      for (let m = 0; m < melds.length; m++) {
        const bigger = extendMeld(melds[m], rest[c], rules);
        if (bigger) { melds[m] = bigger; rest.splice(c, 1); changed = true; break; }
      }
  }
  return melds.map((m) => m.cards.map((c) => c.id));
}

/** Afinidad simple de una carta con el resto de la mano, para desempatar descartes. */
export function affinity(card, hand, needs) {
  if (card.joker) return 100;
  const type = needs[0];
  if (isFull(type)) {
    if (type === 'sucia') return 0;
    const same = (c) => (type === 'real' ? c.suit === card.suit : colorOf(c.suit) === colorOf(card.suit));
    return hand.filter((c) => !c.joker && c !== card && same(c)).length;
  }
  let score = 0;
  const trios = needs.includes('trio'), runs = needs.includes('escala');
  for (const c of hand) {
    if (c === card || c.joker) continue;
    if (trios && c.rank === card.rank) score += 3;
    if (runs && c.suit === card.suit) {
      const gap = Math.abs(c.rank - card.rank);
      const dist = Math.min(gap, 13 - gap);
      if (dist > 0 && dist <= 3) score += (4 - dist) * 0.8;
    }
  }
  return score;
}
