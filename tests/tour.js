// Mide cómo se siente un tour completo: con cuántas fechas ganadas se sale campeón, qué tan posible es y cuánto dura la pelea.
// Uso: node tests/tour.js [tours] [nivel]
import { LEVELS } from '../js/ai/levels.js';
import { DATES, ME, createLeague, dateOf, isOver, rivalsOf, settle, standings, tierOf } from '../js/engine/league.js';
import { createRng } from '../js/engine/rng.js';
import { rosterOf } from '../js/people/characters.js';

// Cada cuánto queda primero y segundo un buen jugador, según quiénes le toquen: favorito, mediano o débil. Lo jugó la CPU Experto en el lugar de la persona,
// 1000 partidas de ocho rondas por caso, con los niveles de la 1.58. Si cambian los niveles (js/ai/levels.js) o con qué nivel juega cada rival, hay que medirlo de nuevo.
const GOOD = {
  facil: { mm: [.775, .18], fm: [.6, .3] },
  normal: { mm: [.533, .303], fm: [.485, .32], md: [.6, .3], dd: [.775, .18], fd: [.58, .313] },
  dificil: { mm: [.409, .335], fm: [.402, .332], md: [.485, .32], dd: [.533, .303], fd: [.43, .343] },
  experto: { mm: [.368, .336], fm: [.368, .336], md: [.402, .332], dd: [.409, .335], fd: [.402, .332] },
};
/** Un tour entero. edge: cuánto mejor (o peor) que ese buen jugador es la persona. */
export function playLeague(level, seed, edge = 0) {
  const rng = createRng(seed * 17 + 3), mean = [], lead = [];
  let l = createLeague({ ids: ids32, level, seed });
  while (!isOver(l)) {
    const t = rivalsOf(l).map((id) => tierOf(l, id)[0]), odds = GOOD[level], [w, s] = odds[t.join('')] ?? odds[t.toReversed().join('')] ?? odds.mm, r = rng(), win = Math.min(.97, w + edge);
    const me = r < win ? 1 : r < win + s * (1 - win) / (1 - w) ? 2 : 3, others = [1, 2, 3].filter((x) => x !== me);
    if (rng() < .5) others.reverse();
    l = settle(l, { places: [me, ...others], marks: [0, 0, 0] });
    const table = standings(l), mine = table.find((x) => x.id === ME);
    lead.push(table[0].id); mean.push(table[0].points - mine.points);
  }
  return { l, lead, gap: mean, table: standings(l) };
}
const ids32 = [...rosterOf('invertido'), ...Array.from({ length: 32 }, (_, i) => `x${i}`)].slice(0, 32);

if (process.argv[1]?.endsWith('tour.js')) {
  const [N = 1500, only] = process.argv.slice(2), avg = (list, f) => list.reduce((n, x) => n + f(x), 0) / list.length;
  for (const level of only ? [only] : Object.keys(LEVELS)) for (const edge of [0, .1, -.1]) {
    const all = Array.from({ length: +N }, (_, i) => playLeague(level, i + 1, edge)), me = (x) => x.table.find((r) => r.id === ME), pc = (f) => `${(100 * avg(all, (x) => +f(x))).toFixed(0)}%`;
    const top = [0, 1, 2].map((k) => { const r = (x) => x.table.filter((y) => y.id !== ME)[k]; return `${avg(all, (x) => r(x).wins).toFixed(1)}g/${avg(all, (x) => r(x).points).toFixed(0)}p`; });
    const open = (d) => pc((x) => x.gap[d - 1] <= 3 * (DATES - d));
    console.log(`${LEVELS[level].name.padEnd(8)} ${edge ? (edge > 0 ? 'mejor' : 'peor ') : 'bueno'}  gana ${avg(all, (x) => me(x).wins).toFixed(1)}g/${avg(all, (x) => me(x).points).toFixed(0)}p  rivales ${top.join(' ')}  campeón ${pc((x) => me(x).place === 1)}  top3 ${pc((x) => me(x).place <= 3)}  lugar medio ${avg(all, (x) => me(x).place).toFixed(1)}  líderes ${avg(all, (x) => x.lead.filter((id, i) => i && id !== x.lead[i - 1]).length).toFixed(1)} cambios  con opción a falta de 3: ${open(12)}, de 1: ${open(14)}  racha de 5: ${pc((x) => me(x).form.map((p) => +(p === 1)).join('').includes('11111'))}  campeón con ${avg(all.filter((x) => me(x).place === 1), (x) => me(x).wins).toFixed(1)}g`);
  }
}
