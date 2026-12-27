// Junta el avance de este equipo con el que está en línea, sin que nadie pierda.
//   Lo que sólo suma (estrellas, logros, lo que ya se abrió, lo jugado) se junta siempre: nunca baja.
//   Lo demás: si cambió en un solo lado, queda ese. Si cambió en los dos, se elige.
// Qué es cada cosa, y cómo se junta o se elige, lo dice su ficha (parts.js). Para saber qué cambió se guarda una huella de cada parte de la última vez que quedaron iguales (sumsOf).
import { ours, PARTS, SETTINGS } from './parts.js';

/** Ajustes de cada equipo: no se juntan ni cuentan como un cambio. */
const OWN = ['at', 'paused', 'volume', 'music', 'round', 'known', 'open', 'queue'];

/** El mismo texto para el mismo contenido, venga en el orden que venga. */
const text = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
const sum = (x) => { let n = 2166136261; for (const c of text(x)) n = Math.imul(n ^ c.codePointAt(0), 16777619); return (n >>> 0).toString(36); };

/** El avance en partes: cada clave es una, salvo los ajustes, que van uno por uno. */
function split(data) {
  const { [SETTINGS]: settings = {}, ...rest } = data;
  return new Map([...Object.entries(rest), ...Object.entries(settings).filter(([k]) => !OWN.includes(k)).map(([k, v]) => [`${SETTINGS}/${k}`, v])]);
}
export const sumsOf = (data) => Object.fromEntries([...split(data)].map(([part, value]) => [part, sum(value)]));
const sameSums = (a, b) => text(a) === text(b);
/** ¿Cambió algo desde esas huellas? */
export const isChanged = (data, sums) => !sameSums(sumsOf(data), sums ?? {});

/** mine y theirs: el avance de aquí y el de allá, ya revisados (progress.js). sums: huellas de la última vez que fueron iguales, o null si es la primera. */
export function mergeProgress(mine, theirs, sums) {
  const [a, b] = [split(mine), split(theirs)], out = {}, settings = {};
  const old = (part) => (sums && Object.hasOwn(sums, part) ? sums[part] : undefined);
  const now = (part, side) => (side.has(part) ? sum(side.get(part)) : undefined);
  for (const part of new Set([...a.keys(), ...b.keys()])) {
    const [x, y] = [a.get(part), b.get(part)];
    const { join, pick = ours, alone } = PARTS[part] ?? {}; // los ajustes, de a uno, no tienen ficha
    let value;
    if (now(part, a) === now(part, b)) value = x;
    else if (join) value = alone || (x !== undefined && y !== undefined) ? join(x, y, a, b) : x ?? y;
    else if (sums && now(part, a) === old(part)) value = y; // aquí no cambió: manda lo de allá, también si ya no está
    else if (sums && now(part, b) === old(part)) value = x;
    else value = pick(x, y, !sums);
    if (value === undefined) continue;
    if (part.startsWith(`${SETTINGS}/`)) settings[part.slice(SETTINGS.length + 1)] = value; else out[part] = value;
  }
  for (const k of OWN) { const value = mine[SETTINGS]?.[k] ?? theirs[SETTINGS]?.[k]; if (value !== undefined) settings[k] = value; }
  return Object.keys(settings).length ? { [SETTINGS]: settings, ...out } : out;
}
