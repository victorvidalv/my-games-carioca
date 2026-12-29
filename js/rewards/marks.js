// Cómo le ha ido a la persona en sus últimas partidas, para compararla sólo consigo misma: { grupo: [fila] }, la más reciente al final.
//   grupo  modo, formato y cuántos competían: sólo se comparan partidas iguales
//   fila   [cuándo, puntos, puntos de Moderna, rondas que cerró, rondas en que se bajó, lugar, nivel]. null en lo que no tiene o no se sabe
// Los duelos del Torneo no entran: no todos tienen las mismas rondas.
import { LEVELS } from '../ai/levels.js';

const KEEP = 40; // por grupo
const SPAN = 20; // con cuántas se compara, contando la recién terminada
const FEW = 10;  // con menos no se sabe qué es lo de costumbre
const AT = 0, POINTS = 1, CUP = 2, CLOSED = 3, DOWN = 4;

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const orNull = (ok) => (x) => x === null || ok(x);
const ROW = [isCount, isCount, orNull(Number.isSafeInteger), isCount, orNull(isCount), (x) => isCount(x) && x > 0, orNull((x) => Object.hasOwn(LEVELS, x))];
const isRow = (row) => Array.isArray(row) && row.length === ROW.length && ROW.every((ok, i) => ok(row[i]));
const tidy = (rows) => rows.toSorted((a, b) => a[AT] - b[AT]).slice(-KEEP);

export const cleanMarks = (saved) => Object.fromEntries(Object.entries(isMap(saved) ? saved : {})
  .filter(([group, rows]) => /^[a-z]{1,20}\.[a-z]{1,20}\.[2-4]$/.test(group) && Array.isArray(rows))
  .map(([group, rows]) => [group, tidy(rows.filter(isRow))]).filter(([, rows]) => rows.length));

/** Dos equipos: las partidas de los dos, cada una una vez. */
export function joinMarks(a, b) {
  const [x, y] = [cleanMarks(a), cleanMarks(b)];
  return Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map((group) => [group, tidy([...new Map([...(x[group] ?? []), ...(y[group] ?? [])].map((row) => [row[AT], row])).values()])]));
}

/** Las partidas de un modo contra tantos, en todos sus formatos, de la más antigua a la más reciente: [{ tally, at, points, cup, closed, down, place, level }]. */
export const marksOf = (saved, mode, size) => Object.entries(cleanMarks(saved)).map(([group, rows]) => [group.split('.'), rows]).filter(([[m, , n]]) => m === mode && Number(n) === size)
  .flatMap(([[, tally], rows]) => rows.map(([at, points, cup, closed, down, place, level]) => ({ tally, at, points, cup, closed, down, place, level }))).sort((a, b) => a.at - b.at);

/** Suma una partida terminada. what: { mode, tally, size, at, points, cup, closed, down, place, level }. Devuelve { marks, said }: lo guardado y qué decirle a la persona, o null. */
export function addMark(saved, { mode, tally, size, at, points, cup = null, closed, down = null, place, level = null }) {
  const marks = cleanMarks(saved), group = `${mode}.${tally}.${size}`, before = marks[group] ?? [], row = [at, points, cup, closed, down, place, level];
  return { marks: { ...marks, [group]: tidy([...before, row]) }, said: praise(before.slice(1 - SPAN), row, place === 1) };
}

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const middle = (list) => list.toSorted((a, b) => a - b)[list.length >> 1];
const rounds = (n) => `${n} ${n === 1 ? 'ronda' : 'rondas'}`;

/**
 * Algo cierto y bueno sobre cómo jugó: { big, rest }, con big destacado, o null si no hay nada que valga la pena. Nunca dice que jugó peor.
 * Quien ganó ya tiene su celebración: ahí se dice sólo lo que se sale de lo común.
 */
function praise(before, now, won) {
  if (before.length < FEW - 1) return null;
  const all = (i) => before.map((row) => row[i]), cups = now[CUP] !== null && all(CUP).every((x) => x !== null), much = won ? 2 : 1;
  if (cups ? now[CUP] > Math.max(...all(CUP)) : now[POINTS] < Math.min(...all(POINTS))) return { big: 'Tu mejor puntaje', rest: ` en ${before.length + 1} partidas como esta` };
  const usual = middle(all(CLOSED));
  if (now[CLOSED] >= Math.max(usual, mean(all(CLOSED))) + much) return { big: `Cerraste ${rounds(now[CLOSED])}`, rest: usual ? `. Sueles cerrar ${usual}` : ', más que de costumbre' };
  if (won) return null;
  const known = all(DOWN).filter((x) => x !== null);
  if (now[DOWN] !== null && known.length >= FEW - 1 && now[DOWN] >= Math.max(middle(known), mean(known)) + 1) return { big: `Te bajaste en ${rounds(now[DOWN])}`, rest: `. Sueles bajarte en ${middle(known)}` };
  const better = Math.floor(cups ? now[CUP] - mean(all(CUP)) : mean(all(POINTS)) - now[POINTS]);
  if (better < (cups ? 2 : 30)) return null;
  return { big: 'Mejor que de costumbre', rest: `: ${better} puntos ${cups ? 'más' : 'menos'}` };
}
