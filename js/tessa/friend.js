// Tessa como compañía, en todo el juego y no sólo en el Tour: qué dice al recibir, al terminar una partida y qué conversa. No conoce la pantalla, el guardado ni el reloj: se los entregan (app/company.js).
// Dice siempre algo cierto, sobre lo que pasó de verdad, y no repite una frase hasta haber dicho muchas otras.
//   Lo guardado: { heard: [frases dichas, de la más antigua a la más reciente], told: { conversación: { r: lo que se contestó, d: qué día } }, back: [conversaciones ya recordadas], at: cuándo recibió la última vez }
import { FAREWELL, TALKED, TALKS, WELCOME } from './friend-lines.js';

const KEEP = 60, FRESH = 24; // cuántas recuerda y cuántas tienen que pasar para repetir una
const RECALL = 46; // lo que pesa acordarse de una conversación
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (x) => Number.isSafeInteger(x) && x >= 0;
const words = (x) => (Array.isArray(x) ? x.filter((t) => typeof t === 'string') : []);

export const cleanFriend = (saved) => ({
  heard: words(saved?.heard).slice(-KEEP),
  told: Object.fromEntries(Object.entries(isMap(saved?.told) ? saved.told : {}).filter(([, x]) => isMap(x) && typeof x.r === 'string' && isCount(x.d)).map(([id, { r, d }]) => [id, { r, d }])),
  back: words(saved?.back),
  at: isCount(saved?.at) ? saved.at : 0,
});
/** Dos equipos: de cada conversación queda la más reciente. */
export function joinFriends(a, b) {
  const [x, y] = [cleanFriend(a), cleanFriend(b)], [old, last] = x.at <= y.at ? [x, y] : [y, x], told = { ...x.told };
  for (const [id, t] of Object.entries(y.told)) if (!told[id] || t.d > told[id].d) told[id] = t;
  return { heard: [...new Set([...old.heard.filter((t) => !last.heard.includes(t)), ...last.heard])].slice(-KEEP), told, back: [...new Set([...x.back, ...y.back])], at: last.at };
}

/** Cuánto se conocen, por las partidas jugadas: 1, 2 o 3. No se muestra en ninguna parte: sólo cambia cómo habla. */
export const trustOf = (games) => (games < 15 ? 1 : games < 80 ? 2 : 3);

const fits = (when, f) => Object.entries(when).every(([k, want]) => (Array.isArray(want) ? f[k] >= want[0] && f[k] <= want[1] : typeof want === 'boolean' ? f[k] === want : f[k] === want));
const sayable = (text, names) => [...text.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]);
const fill = (text, names) => text.replace(/\{(\w+)\}/g, (_, k) => names[k]).replace(/^([¡¿\s]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());

/** La mejor que calce: { text, pose, line }. Las que llevan el nombre van una de cada tantas, no siempre. */
function choose(scenes, f, names, heard, rng) {
  const recent = heard.slice(-FRESH), found = scenes.filter((s) => fits(s.when, f)).map((s) => ({ s, lines: s.lines.filter((t) => sayable(t, names) && !recent.includes(t)) })).filter((x) => x.lines.length);
  const best = found.map((x) => ({ ...x, score: x.s.weight + rng() * 12 })).sort((a, b) => b.score - a.score)[0];
  if (!best) return null;
  const line = best.s.id === 'primera' ? best.lines[0] : best.lines[Math.floor(rng() * best.lines.length)];
  return { text: fill(line, names), pose: best.s.pose, line };
}
/** Si todo está fresco, lo que hace más tiempo no dice. */
function oldest(scenes, f, names, heard) {
  const [{ s, line }] = scenes.filter((x) => fits(x.when, f)).flatMap((x) => x.lines.filter((t) => sayable(t, names)).map((t) => ({ s: x, line: t }))).sort((a, b) => heard.lastIndexOf(a.line) - heard.lastIndexOf(b.line));
  return { text: fill(line, names), pose: s.pose, line };
}
const hear = (friend, line) => ({ ...friend, heard: [...friend.heard.filter((t) => t !== line), line].slice(-KEEP) });

/** Al abrir el juego. f: los hechos (app/company.js); names: lo que se puede nombrar. Devuelve { say: { text, pose }, friend } */
export function welcome(saved, f, names, now, rng = Math.random) {
  const friend = cleanFriend(saved), met = friend.heard.length > 0;
  // Lo que se le contó otro día vuelve una vez, y nunca el mismo día.
  const memories = TALKS.flatMap((t) => {
    const told = friend.told[t.id], reply = told && told.d < f.day && !friend.back.includes(t.id) && t.replies.find((r) => r.id === told.r);
    return reply ? [{ id: `recuerdo-${t.id}`, weight: RECALL, pose: 'confio', when: {}, lines: [reply.later], talk: t.id }] : [];
  });
  const say = choose([...WELCOME, ...memories], { ...f, met }, names, friend.heard, rng) ?? oldest(WELCOME, { ...f, met }, names, friend.heard), talk = memories.find((m) => m.lines[0] === say.line)?.talk;
  return { say, friend: { ...hear(friend, say.line), at: now, ...(talk && { back: [...friend.back, talk] }) } };
}

/** En el podio. */
export function farewell(saved, f, names, rng = Math.random) {
  const friend = cleanFriend(saved), say = choose(FAREWELL, f, names, friend.heard, rng);
  return say ? { say, friend: hear(friend, say.line) } : { say: null, friend };
}

/** Qué pregunta hoy, o null si ya conversaron. Primero lo que nunca ha preguntado; después, lo que se puede volver a preguntar. */
export function talkFor(saved, f) {
  const { told } = cleanFriend(saved);
  if (Object.values(told).some((x) => x.d === f.day)) return null;
  const able = TALKS.filter((t) => fits(t.when ?? {}, f));
  return able.find((t) => !told[t.id]) ?? able.find((t) => t.again) ?? null;
}
/** Se le contestó. */
export function tell(saved, id, reply, day) {
  const friend = cleanFriend(saved);
  return { ...friend, told: { ...friend.told, [id]: { r: reply, d: day } }, back: friend.back.filter((x) => x !== id) };
}
export const chat = (rng = Math.random) => TALKED[Math.floor(rng() * TALKED.length)];
