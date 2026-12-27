// Elige los repartos del Solitario y escribe js/modes/solitario/deals.js. Sólo hace falta si se cambia qué pide cada nivel: las partidas guardadas llevan su propio reparto.
//   node tools/solitarios.js [cuántos por nivel]
// De cada uno comprueba que se puede ganar, encontrando cómo (solver.js), y mide qué tan difícil es: cuántas veces lo gana alguien que juega sin pensar mucho (casual.js).
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { createRng } from '../js/engine/rng.js';
import { easeOf } from '../js/modes/solitario/casual.js';
import { LEVELS } from '../js/modes/solitario/levels.js';
import { apply, copyState, deal, finish } from '../js/modes/solitario/rules.js';
import { solve } from '../js/modes/solitario/solver.js';

const TRIES = [{ hurry: 3, most: 4000 }, { hurry: 1.2, most: 3000 }];

/** Lo que se guarda de un reparto: su semilla, en cuántos movimientos se ganó, cuántas vueltas dio al mazo, y en qué movimiento quedó una columna vacía y subió el cuarto as. null si no es para ese nivel o no se encontró cómo ganarlo. */
function study(seed, take, [least, most]) {
  const start = deal(seed), { ease, best } = easeOf(start, take, createRng(seed));
  if (ease < least || ease > most) return null;
  let found = null;
  for (const how of TRIES) {
    const { moves } = solve(start, take, how), s = moves && copyState(start), log = [];
    if (!moves) { if (!found) return null; continue; } // las pistas parten del mismo buscador: si él no lo resuelve rápido, no sirve
    for (const m of moves) { if (finish(s, take)) break; apply(s, m, take); log.push(m); }
    if (!found || log.length < found.length) found = log;
  }
  if (best && best.length < found.length) found = best;
  const s = copyState(start);
  let empty = 0, aces = 0;
  found.forEach((m, i) => {
    apply(s, m, take);
    if (!empty && s.cols.some(({ up }) => !up.length)) empty = i + 1;
    if (!aces && s.homes.every(Boolean)) aces = i + 1;
  });
  return [seed, found.length, s.laps, empty, aces];
}

if (isMainThread) {
  const each = Number(process.argv[2] ?? 500), workers = availableParallelism(), out = {};
  const load = (level, id) => new Promise((resolve, reject) => { const list = []; new Worker(new URL(import.meta.url), { workerData: { level, id, step: workers, each } }).on('message', (x) => list.push(x)).on('error', reject).on('exit', () => resolve(list)); });
  for (const level of Object.keys(LEVELS)) {
    const lists = await Promise.all(Array.from({ length: workers }, (_, id) => load(level, id)));
    out[level] = lists.flat().sort((a, b) => a[0] - b[0]).slice(0, each);
    const pars = out[level].map((x) => x[1]).sort((a, b) => a - b);
    console.log(`${LEVELS[level].name}: ${out[level].length} repartos hasta la semilla ${out[level].at(-1)[0]}; se ganan en ${pars[0]} a ${pars.at(-1)} movimientos, ${pars[pars.length >> 1]} el del medio`);
  }
  const text = Object.entries(out).map(([level, list]) => `  ${level}: '${list.map((x) => x.map((n) => n.toString(36)).join('.')).join(' ')}',`).join('\n');
  writeFileSync(new URL('../js/modes/solitario/deals.js', import.meta.url), `// Los repartos de cada nivel, todos con solución comprobada. Los escribe tools/solitarios.js, que explica qué es cada número (en base 36).\nexport const DEALS = {\n${text}\n};\n`);
} else {
  const { level, id, step, each } = workerData, { take, ease } = LEVELS[level], offset = Object.keys(LEVELS).indexOf(level) * 100000; // cada nivel saca de otras semillas
  for (let n = 0, seed = offset + 1 + id; n < Math.ceil(each / step * 1.1); seed += step) { const x = study(seed, take, ease); if (x) { n++; parentPort.postMessage(x); } }
}
