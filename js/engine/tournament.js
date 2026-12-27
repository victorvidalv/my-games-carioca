// Torneo de 16: el cuadro, los sorteos y en qué fase va. No conoce la pantalla ni las cartas: recibe cómo terminó cada duelo de la persona.
//   { version, level, tally, rng, slots, scores }
//   tally      con qué formato se juegan los duelos (scoring.js); hasta la 1.72 no se elegía y no está: es Moderna
//   slots[f]   quiénes juegan la fase f, de a pares: 16, 8, 4, 2 y, al final, quien gana el torneo
//   scores[f]  marcador de cada duelo de esa fase, en el mismo orden: las rondas de cada uno, [[2, 1], [0, 2]…], o en Clásica sus puntos, [[12, 40]…]. Ahí gana el menor y, si son iguales, manda quién pasó
import { CLASSIC } from './names.js';
import { createRng, shuffle } from './rng.js';
import { goalOf, roundsIn, STAGES } from './rules.js';
import { tournamentTally } from './scoring.js';

const VERSION = 1;
export const ME = 'yo'; // la persona, entre los ids de los rivales
export const SIZE = 2 ** STAGES.length;

/**
 * ids: todos los rivales posibles; juegan 15 al azar. met: los que la persona enfrentó últimamente, el más reciente primero.
 * Ésos quedan fuera del cuadro mientras alcancen los demás, y si no, en la mitad contraria a la suya: ahí sólo podría tocarle uno, en la final.
 * debut: alguien que todavía no conoce; si viene, le toca en el primer duelo.
 * Mientras más rivales existan, más atrás se acuerda: siempre deja libres a los que llenan la mitad de la persona, y a uno más para que no sean siempre los mismos.
 */
export function createTournament({ ids: all, level, tally, seed, met = [], debut = null }) {
  const rng = createRng(seed), half = SIZE / 2, first = all.includes(debut) ? [debut] : [], ids = all.filter((id) => !first.includes(id)), places = SIZE - 1 - first.length;
  const again = met.filter((id) => ids.includes(id)).slice(0, ids.length - half).reverse(), rivals = [...shuffle(ids.filter((id) => !again.includes(id)), rng), ...again].slice(0, places);
  if (rivals.length !== places) throw new Error('Faltan rivales');
  const near = half - 1 - first.length, mine = shuffle([ME, ...first, ...rivals.slice(0, near)], rng), other = shuffle(rivals.slice(near), rng);
  if (first.length) { const at = mine.indexOf(debut), next = mine.indexOf(ME) ^ 1; [mine[at], mine[next]] = [mine[next], mine[at]]; }
  const slots = rng() < .5 ? [...mine, ...other] : [...other, ...mine];
  return { version: VERSION, level, tally: tournamentTally({ tally }), rng: rng.getState(), slots: [slots], scores: [] };
}

/** Fase por jugar: 0 es la primera ronda y STAGES.length, que ya terminó. */
export const stageOf = (t) => t.scores.length;
export const isOver = (t) => stageOf(t) === STAGES.length;
export const championOf = (t) => (isOver(t) ? t.slots.at(-1)[0] : null);
/** Fases que alcanzó alguien: 1 si cayó en la primera, 4 si perdió la final y 5 si ganó el torneo. */
export const reachOf = (t, id = ME) => t.slots.filter((s) => s.includes(id)).length;

/** ¿Se suman los puntos? */
const byPoints = (t) => tournamentTally(t) === CLASSIC;
/** Quién pasó de fase en el duelo número m, o null si falta jugarlo. */
export const winnerOf = (t, stage, m) => t.slots[stage + 1]?.[m] ?? null;

/** Duelo de la persona en una fase: { rival, score: [lo suyo, lo del rival] o null }. null si no llegó. */
export function myDuel(t, stage = stageOf(t)) {
  const at = t.slots[stage]?.indexOf(ME) ?? -1;
  if (at < 0 || stage >= STAGES.length) return null;
  const score = t.scores[stage]?.[at >> 1];
  return { rival: t.slots[stage][at ^ 1], score: score ? (at % 2 ? score.toReversed() : score) : null };
}

// Cómo terminan los duelos de Clásica entre rivales, los de tres rondas y los de cinco: sacados de miles jugados por CPU en Normal y en Difícil.
const TOTALS = {
  3: [[3, 12], [11, 16], [6, 7], [8, 22], [3, 13], [26, 30], [3, 6], [0, 33], [0, 19], [9, 30], [4, 8], [8, 32], [6, 22], [4, 10], [0, 30], [2, 28], [0, 23], [2, 27], [22, 23], [2, 6], [6, 10], [6, 18], [19, 98], [4, 23], [3, 32], [6, 9], [3, 9], [2, 72], [0, 25], [10, 11], [0, 29], [13, 18]],
  5: [[7, 18], [12, 263], [3, 42], [21, 102], [30, 55], [4, 34], [7, 159], [43, 56], [14, 94], [23, 133], [10, 25], [0, 90], [2, 88], [99, 110], [34, 96], [8, 10], [6, 14], [109, 120], [8, 37], [14, 141], [35, 110], [10, 41], [2, 99], [31, 38], [10, 147], [22, 53], [8, 15], [43, 159], [12, 16], [14, 16], [3, 100], [6, 122]],
};
/** Un duelo ajeno. En Moderna cada ronda se sortea con la misma opción para los dos, hasta que uno junta las que necesita; en Clásica, uno de los de arriba. */
function draw(rng, rounds, points) {
  if (points) {
    const list = TOTALS[rounds.length], pair = list[Math.floor(rng() * list.length)];
    return rng() < .5 ? pair : pair.toReversed();
  }
  const score = [0, 0], goal = goalOf(rounds);
  while (Math.max(...score) < goal) score[rng() < .5 ? 0 : 1]++;
  return score;
}

/**
 * Anota el duelo de la persona y sortea los demás de la fase. Si quedó fuera, el torneo sigue sin ella hasta la final. mine y theirs: las rondas de cada uno o, en Clásica, los puntos.
 * goal: rondas que hacían falta, si no eran las de la fase. won: si pasó la persona; sólo hace falta en Clásica, donde con los mismos puntos deciden las rondas.
 */
export function settle(t, mine, theirs, { goal = goalOf(STAGES[stageOf(t)]?.rounds ?? []), won = byPoints(t) ? mine < theirs : mine > theirs } = {}) {
  const points = byPoints(t), [low, high] = [Math.min(mine, theirs), Math.max(mine, theirs)];
  if (!myDuel(t) || !(low >= 0) || (points ? low < high && won !== mine < theirs : high !== goal || low >= goal)) throw new Error('Resultado inválido');
  const rng = createRng(t.rng), slots = t.slots.slice(), scores = t.scores.slice();
  do {
    const now = slots.at(-1), at = now.indexOf(ME);
    const played = Array.from({ length: now.length / 2 }, (_, m) => (at >> 1 !== m ? draw(rng, roundsIn(STAGES[scores.length], tournamentTally(t)), points) : at % 2 ? [theirs, mine] : [mine, theirs]));
    scores.push(played);
    slots.push(played.map(([a, b], m) => (at >= 0 && at >> 1 === m ? now[won ? at : at ^ 1] : now[m * 2 + ((points ? a < b : a > b) ? 0 : 1)])));
  } while (!slots.at(-1).includes(ME) && scores.length < STAGES.length);
  return { ...t, rng: rng.getState(), slots, scores };
}

/** Lo guardado, o null si no se puede seguir. known y level: qué rivales y niveles existen. */
export function restoreTournament(t, known, levels) {
  const fits = ([a, b], s, next, m) => (byPoints(t) ? next === s[m * 2] ? a <= b : next === s[m * 2 + 1] && b <= a : next === s[m * 2 + (a > b ? 0 : 1)]);
  const ok = t?.version === VERSION && levels.includes(t.level) && Number.isInteger(t.rng)
    && Array.isArray(t.scores) && Array.isArray(t.slots) && t.slots.length === t.scores.length + 1 && t.slots.length <= STAGES.length + 1
    && t.slots.every((s, f) => Array.isArray(s) && s.length === SIZE >> f && new Set(s).size === s.length && s.every((id) => (f ? t.slots[f - 1].includes(id) : id === ME || known.includes(id))))
    && t.slots[0].includes(ME)
    && t.scores.every((s, f) => Array.isArray(s) && s.length === t.slots[f].length / 2 && s.every((x, m) => Array.isArray(x) && x.length === 2 && fits(x, t.slots[f], t.slots[f + 1][m], m)));
  return ok ? t : null;
}
