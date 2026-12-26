// Torneo de 16: el cuadro, los sorteos y en qué fase va. No conoce la pantalla ni las cartas: recibe cómo terminó cada duelo de la persona.
//   { version, level, rng, slots, scores }
//   slots[f]   quiénes juegan la fase f, de a pares: 16, 8, 4, 2 y, al final, quien gana el torneo
//   scores[f]  marcador de cada duelo de esa fase, en el mismo orden: [[2, 1], [0, 2]…]
import { createRng, shuffle } from './rng.js';
import { goalOf, STAGES } from './rules.js';

const VERSION = 1;
export const ME = 'yo'; // la persona, entre los ids de los rivales
export const SIZE = 2 ** STAGES.length;

/**
 * ids: todos los rivales posibles; juegan 15 al azar. met: los que la persona enfrentó últimamente, el más reciente primero.
 * Ésos quedan fuera del cuadro mientras alcancen los demás, y si no, en la mitad contraria a la suya: ahí sólo podría tocarle uno, en la final.
 * Mientras más rivales existan, más atrás se acuerda: siempre deja libres a los que llenan la mitad de la persona, y a uno más para que no sean siempre los mismos.
 */
export function createTournament({ ids, level, seed, met = [] }) {
  const rng = createRng(seed), half = SIZE / 2;
  const again = met.filter((id) => ids.includes(id)).slice(0, ids.length - half).reverse(), rivals = [...shuffle(ids.filter((id) => !again.includes(id)), rng), ...again].slice(0, SIZE - 1);
  if (rivals.length !== SIZE - 1) throw new Error('Faltan rivales');
  const mine = shuffle([ME, ...rivals.slice(0, half - 1)], rng), other = shuffle(rivals.slice(half - 1), rng);
  const slots = rng() < .5 ? [...mine, ...other] : [...other, ...mine];
  return { version: VERSION, level, rng: rng.getState(), slots: [slots], scores: [] };
}

/** Fase por jugar: 0 es la primera ronda y STAGES.length, que ya terminó. */
export const stageOf = (t) => t.scores.length;
export const isOver = (t) => stageOf(t) === STAGES.length;
export const championOf = (t) => (isOver(t) ? t.slots.at(-1)[0] : null);
/** Fases que alcanzó alguien: 1 si cayó en la primera, 4 si perdió la final y 5 si ganó el torneo. */
export const reachOf = (t, id = ME) => t.slots.filter((s) => s.includes(id)).length;

/** Duelo de la persona en una fase: { rival, score: [suyas, del rival] o null }. null si no llegó. */
export function myDuel(t, stage = stageOf(t)) {
  const at = t.slots[stage]?.indexOf(ME) ?? -1;
  if (at < 0 || stage >= STAGES.length) return null;
  const score = t.scores[stage]?.[at >> 1];
  return { rival: t.slots[stage][at ^ 1], score: score ? (at % 2 ? score.toReversed() : score) : null };
}

/** Un duelo ajeno: cada ronda se sortea con la misma opción para los dos, hasta que uno junta las que necesita. */
function draw(rng, goal) {
  const score = [0, 0];
  while (Math.max(...score) < goal) score[rng() < .5 ? 0 : 1]++;
  return score;
}

/** Anota el duelo de la persona y sortea los demás de la fase. Si quedó fuera, el torneo sigue sin ella hasta la final. goal: rondas que hacían falta, si no eran las de la fase. */
export function settle(t, mine, theirs, goal = goalOf(STAGES[stageOf(t)]?.rounds ?? [])) {
  if (!myDuel(t) || Math.max(mine, theirs) !== goal || Math.min(mine, theirs) >= goal || Math.min(mine, theirs) < 0) throw new Error('Resultado inválido');
  const rng = createRng(t.rng), slots = t.slots.slice(), scores = t.scores.slice();
  do {
    const now = slots.at(-1), at = now.indexOf(ME);
    const played = Array.from({ length: now.length / 2 }, (_, m) => (at >> 1 !== m ? draw(rng, goalOf(STAGES[scores.length].rounds)) : at % 2 ? [theirs, mine] : [mine, theirs]));
    scores.push(played);
    slots.push(played.map(([a, b], m) => now[m * 2 + (a > b ? 0 : 1)]));
  } while (!slots.at(-1).includes(ME) && scores.length < STAGES.length);
  return { ...t, rng: rng.getState(), slots, scores };
}

/** Lo guardado, o null si no se puede seguir. known y level: qué rivales y niveles existen. */
export function restoreTournament(t, known, levels) {
  const ok = t?.version === VERSION && levels.includes(t.level) && Number.isInteger(t.rng)
    && Array.isArray(t.scores) && Array.isArray(t.slots) && t.slots.length === t.scores.length + 1 && t.slots.length <= STAGES.length + 1
    && t.slots.every((s, f) => Array.isArray(s) && s.length === SIZE >> f && new Set(s).size === s.length && s.every((id) => (f ? t.slots[f - 1].includes(id) : id === ME || known.includes(id))))
    && t.slots[0].includes(ME)
    && t.scores.every((s, f) => Array.isArray(s) && s.length === t.slots[f].length / 2 && s.every((x, m) => Array.isArray(x) && x.length === 2 && t.slots[f][m * 2 + (x[0] > x[1] ? 0 : 1)] === t.slots[f + 1][m]));
  return ok ? t : null;
}
