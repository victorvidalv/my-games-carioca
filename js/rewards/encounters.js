// Cuántas veces ha jugado la persona con cada rival: { by: { equipo: { modo: { personaje: [jugadas, ganadas] } } } }. Ganadas, por la persona.
// Quien fue su pareja va aparte, con un «+» delante: ahí ganaron juntos.
// Cada equipo cuenta sólo las suyas, como en plays.js: así al juntar dos no se suma dos veces la misma. Se cuenta desde la versión que lo trajo; lo de antes no se sabe.
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;

const isPair = (x) => Array.isArray(x) && x.length === 2 && x.every(isCount) && x[0] > 0 && x[1] <= x[0];
const mapOf = (value, key, clean) => Object.fromEntries(Object.entries(isMap(value) ? value : {}).filter(([k]) => key.test(k)).map(([k, x]) => [k, clean(x)]).filter(([, x]) => x && Object.keys(x).length));
export const cleanEncounters = (saved) => ({ by: mapOf(saved?.by, /^\w{1,20}$/, (modes) => mapOf(modes, /^[a-z]{1,20}$/, (people) => mapOf(people, /^\+?[\w-]{1,30}$/, (x) => (isPair(x) ? x : null)))) });

/** Terminó una partida del modo en este equipo. rivals: con quiénes; mate: quién fue su pareja, o null. */
export function addEncounter(saved, device, mode, { rivals, mate = null, won }) {
  const { by } = cleanEncounters(saved), mine = by[device] ?? {}, people = { ...mine[mode] };
  for (const id of [...rivals, ...(mate ? [`+${mate}`] : [])]) { const [played, wins] = people[id] ?? [0, 0]; people[id] = [played + 1, wins + (won ? 1 : 0)]; }
  return { by: { ...by, [device]: { ...mine, [mode]: people } } };
}

const each = (a = {}, b = {}, fn) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, fn(a[k], b[k])]));
/** De cada equipo y cada quien queda lo más nuevo, que ya trae lo anterior. */
export const joinEncounters = (a, b) => ({ by: each(cleanEncounters(a).by, cleanEncounters(b).by, (x, y) => each(x, y, (p, q) => each(p, q, (m, n) => ((m?.[0] ?? 0) >= (n?.[0] ?? 0) ? m : n)))) });
