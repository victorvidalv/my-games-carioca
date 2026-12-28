// Tessa como compañía, los sábados: qué dice al recibir, cada vez que se vuelve al inicio, al terminar una partida y qué conversa. No conoce la pantalla, el guardado ni el reloj: se los entregan (app/company.js).
// Cada sábado tiene su historia (saturdays.js), que avanza con las partidas terminadas. Fuera de ella, sólo dice cosas ciertas sobre lo que pasó, y no repite una frase hasta haber dicho muchas otras.
//   Lo guardado: { heard: [frases dichas, de la más antigua a la más reciente], seen: { historia: qué sábado }, told: { historia: { r: lo que se contestó, d: qué sábado } },
//     day: el último sábado en que recibió, step: por cuál línea de la historia va, due: si se terminó una partida desde la última, tale: el sábado en que ya contó lo suyo, at: cuándo se tocó esto por última vez }
import { FAREWELL, TALKED, WELCOME } from './friend-lines.js';
import { NOTES, ODDS, REST } from './notes.js';
import { SATURDAYS } from './saturdays.js';

const KEEP = 60, FRESH = 24; // cuántas recuerda y cuántas tienen que pasar para repetir una
const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (x) => Number.isSafeInteger(x) && x >= 0;
const words = (x) => (Array.isArray(x) ? x.filter((t) => typeof t === 'string') : []);
const count = (x) => (isCount(x) ? x : 0);
const only = (map, ok) => Object.fromEntries(Object.entries(isMap(map) ? map : {}).filter(([, x]) => ok(x)));

export const cleanFriend = (saved) => ({
  heard: words(saved?.heard).slice(-KEEP),
  seen: only(saved?.seen, isCount),
  told: Object.fromEntries(Object.entries(only(saved?.told, (x) => isMap(x) && typeof x.r === 'string' && isCount(x.d))).map(([id, { r, d }]) => [id, { r, d }])),
  day: count(saved?.day), step: count(saved?.step), due: saved?.due === true, tale: count(saved?.tale), note: count(saved?.note), at: count(saved?.at),
});
/** Dos equipos: de cada historia queda lo más reciente, y el día sigue donde va más adelantado. */
export function joinFriends(a, b) {
  const [x, y] = [cleanFriend(a), cleanFriend(b)].sort((p, q) => p.at - q.at || p.heard.length - q.heard.length), told = { ...x.told }, seen = { ...x.seen };
  for (const [id, t] of Object.entries(y.told)) if (!told[id] || t.d >= told[id].d) told[id] = t;
  for (const [id, d] of Object.entries(y.seen)) seen[id] = Math.max(d, seen[id] ?? 0);
  const ahead = [x, y].sort((p, q) => q.day - p.day || q.step - p.step)[0];
  return { heard: [...new Set([...x.heard.filter((t) => !y.heard.includes(t)), ...y.heard])].slice(-KEEP), seen, told, day: ahead.day, step: ahead.step, due: ahead.due, tale: Math.max(x.tale, y.tale), note: Math.max(x.note, y.note), at: y.at };
}

/** Cuánto se conocen, por las partidas jugadas: 1, 2 o 3. No se muestra en ninguna parte: sólo cambia cómo habla. */
export const trustOf = (games) => (games < 15 ? 1 : games < 80 ? 2 : 3);

const fits = (when, f) => Object.entries(when).every(([k, want]) => (Array.isArray(want) ? f[k] >= want[0] && f[k] <= want[1] : f[k] === want));
const sayable = (text, names) => [...text.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]);
const fill = (text, names) => text.replace(/\{(\w+)\}/g, (_, k) => names[k]).replace(/^([¡¿\s]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());

/** La mejor que calce: { text, pose, line }; o null. recent: las que están muy frescas. */
function choose(scenes, f, names, recent, rng) {
  const found = scenes.filter((s) => fits(s.when, f)).map((s) => ({ s, lines: s.lines.filter((t) => sayable(t, names) && !recent.includes(t)) })).filter((x) => x.lines.length);
  const best = found.map((x) => ({ ...x, score: x.s.weight + rng() * 12 })).sort((a, b) => b.score - a.score)[0];
  if (!best) return null;
  const line = best.lines[Math.floor(rng() * best.lines.length)];
  return { text: fill(line, names), pose: best.s.pose, line };
}
const hear = (friend, line) => ({ ...friend, heard: [...friend.heard.filter((t) => t !== line), line].slice(-KEEP) });

// ── La historia del sábado ──

/** La que toca ese sábado: la que ya empezó, la primera que no se ha contado o la que hace más tiempo no se cuenta. f: los hechos, por si alguna pide algo (needs). */
export function storyOf(saved, day, f = {}) {
  const { seen } = cleanFriend(saved), able = SATURDAYS.filter((s) => !s.needs || f[s.needs]);
  return SATURDAYS.find((s) => seen[s.id] === day) ?? able.find((s) => !seen[s.id]) ?? [...able].sort((a, b) => seen[a.id] - seen[b.id])[0];
}
/** Lo que se acuerda del sábado anterior: lo que se le contestó o, si no se conversó, cómo siguió su historia. null la primera vez. */
function memory({ seen, told }, day) {
  const last = SATURDAYS.filter((s) => seen[s.id] && seen[s.id] < day).sort((a, b) => seen[b.id] - seen[a.id])[0];
  if (!last) return null;
  return (told[last.id]?.d === seen[last.id] && last.ask.replies.find((r) => r.id === told[last.id].r)?.later) || last.next;
}
/** Lo del día, en orden: el recuerdo, la llegada y lo que va pasando. */
const script = (friend, story, day) => [memory(friend, day), story.arrive, ...story.acts].filter(Boolean);
const MOOD_OF = ['confio', 'bravo', 'asombro', 'dedos', 'grito']; // su cara en cada línea de la historia

/** Se terminó una partida: la historia avanza la próxima vez que se vuelva al inicio. */
export const finished = (saved, now) => ({ ...cleanFriend(saved), due: true, at: now });

/** En el inicio. f.day: el sábado que es. Lo primero del día es la historia; si se vuelve sin haber terminado nada, algo sobre lo que ha pasado. Devuelve { say: { text, pose }, friend } */
export function welcome(saved, f, names, now, rng = Math.random) {
  let friend = cleanFriend(saved);
  const story = storyOf(friend, f.day, f);
  if (friend.day !== f.day) friend = { ...friend, day: f.day, step: 0, due: true };
  friend = { ...friend, seen: { ...friend.seen, [story.id]: f.day }, at: now };
  const lines = script(friend, story, f.day);
  if (friend.due && friend.step < lines.length) return { say: { text: lines[friend.step], pose: MOOD_OF[friend.step % MOOD_OF.length] }, friend: { ...friend, step: friend.step + 1, due: false } };
  const say = choose(WELCOME, f, names, friend.heard.slice(-FRESH), rng);
  return say ? { say, friend: hear({ ...friend, due: false }, say.line) } : { say: { text: '', pose: 'confio' }, friend };
}

/** Al terminar una partida, si está. */
export function farewell(saved, f, names, rng = Math.random) {
  const friend = cleanFriend(saved), say = choose(FAREWELL, f, names, friend.heard.slice(-FRESH), rng);
  return say ? { say, friend: hear(friend, say.line) } : { say: null, friend };
}
/** Al terminar una partida entre semana: a veces llega un mensaje. f.day: el día. */
export function noteFrom(saved, f, names, rng = Math.random) {
  const friend = cleanFriend(saved);
  if (friend.note === f.day || rng() >= ODDS) return { say: null, friend };
  const sent = friend.heard.filter((t) => NOTES.some((x) => x.lines.includes(t))), say = choose(NOTES, f, names, sent.slice(-REST), rng);
  return say ? { say: { ...say, away: true }, friend: { ...hear(friend, say.line), note: f.day } } : { say: null, friend };
}

// ── La conversación ──

/** El audio de lo que dice con su voz un sábado. part: 'ask', 'tale', 'bye' o el id de la respuesta que se le dio. */
export const voiceOf = (story, part) => `voice/s-${story.id}-${part}.m4a`;
const LATER = TALKED.map((text, i) => ({ text, file: `voice/s-sigo-${i + 1}.m4a` }));
/** Todo lo que se oye los sábados: [{ text, file }]. Los avisos llevan una exclamación suya (partner.js) y lo demás se lee. */
export const SATURDAY_LINES = [...SATURDAYS.flatMap((s) => [['ask', s.ask.text], ...s.ask.replies.map((r) => [r.id, r.back]), ['tale', s.tale], ['bye', s.bye]].map(([part, text]) => ({ text, file: voiceOf(s, part) }))), ...LATER];

/** Al tocarla: lo que pregunta hoy, { id, text, file, replies }, y cada respuesta con el audio de lo que ella contesta; si ya se le contestó, lo que cuenta, y después una frase corta: { text, file }. Siempre con friend. */
export function talk(saved, f, rng = Math.random) {
  const friend = cleanFriend(saved), story = storyOf(friend, f.day, f);
  if (friend.told[story.id]?.d !== f.day) return { id: story.id, text: story.ask.text, file: voiceOf(story, 'ask'), replies: story.ask.replies.map((r) => ({ ...r, file: voiceOf(story, r.id) })), friend };
  if (friend.tale !== f.day) return { text: story.tale, file: voiceOf(story, 'tale'), friend: { ...friend, tale: f.day } };
  return { ...LATER[Math.floor(rng() * LATER.length)], friend };
}
/** Se le contestó. */
export function tell(saved, id, reply, day, now) {
  const friend = cleanFriend(saved);
  return { ...friend, told: { ...friend.told, [id]: { r: reply, d: day } }, at: now };
}
