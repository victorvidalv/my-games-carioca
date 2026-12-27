// Tessa, la coach del Tour mundial: joven, alegre y la hincha número uno de quien juega. Decide qué dice y cuándo; los textos están en coach-lines.js y cities.js.
// Antes de cada fecha saluda, muestra la ciudad, avisa de los dos rivales y abre la libreta de su abuela; al terminar, cuenta cómo quedó todo; y al final, cierra el tour.
// Todo sale de lo que ya pasó (engine/league.js), de cómo juega cada rival (ai/styles.js) y de cada ciudad, así que siempre es cierto.
// No conoce la pantalla: devuelve una lista de { text, mood, about, cue }. mood: su expresión · about: de qué rival habla, para mostrarlo · cue: qué exclama en voz alta al empezar la línea (tessa/voice.js); a lo más dos por conversación.
// Con el mismo tour dice siempre lo mismo. En él no repite una frase, y de un tour a otro prefiere las que hace más tiempo no dice: l.heard las recuerda (heard()).
import { DATES, ME, dateOf, rivalsOf, standings, tablesOf } from '../engine/league.js';
import { createRng } from '../engine/rng.js';
import { CITIES } from './cities.js';
import * as LINES from './coach-lines.js';
import { Memory } from '../talk/memory.js';
import { WORDS, facts, fitsAll, mark, spoken } from '../talk/preview.js';

const { FIRST, ARRIVE, WATCH, ALSO, STAKE, OUTFIT, TIPS, RESULT, WARNED, LAST, TABLE, LEAVE, GOODBYE, MEMORY, LAST_PAGE, NEW_NOTEBOOK } = LINES;
const OUTFIT_ODDS = .7; // qué tan seguido comenta su ropa cuando estrena traje
const PAST_ODDS = .35; // y de un rival, cómo les fue en el tour anterior: con casi todos ya jugó

const WEARS = { abrigo: 'frio', calor: 'calor', lluvia: 'lluvia', gala: 'traje' };

const pts = (n) => (n > 0 ? `${n} ${n === 1 ? 'punto' : 'puntos'}` : null);
const known = (name) => (name.trim() && name.trim().toLowerCase() !== 'tú' ? name.trim() : null);
/** Una frase con un nombre o un número que no viene al caso no se puede decir. */
const sayable = (t, names) => [...t.matchAll(/\{(\w+)\}/g)].every((m) => names[m[1]]);
const named = (t) => t.includes('{tu}');

/** Lo que va diciendo en un tour. heard: lo que dijo en los anteriores. */
class Voice {
  last = null;
  constructor(heard) { this.memory = new Memory(heard); }
  /** first: entre las más frescas, prefiere éstas. */
  pick(lines, names, rng, first) {
    const line = this.memory.pick(lines.filter((t) => sayable(t, names)), rng, first);
    this.said = line;
    return line.replace(/\{(\w+)\}/g, (_, k) => names[k]).replace(/^[¡¿\s]*\p{L}/u, (c) => c.toUpperCase());
  }
  /** Lo mismo con pares [expresión, frase]. */
  say(pairs, names, rng, first) { const text = this.pick(pairs.map((x) => x[1]), names, rng, first); return { text, mood: pairs.find((x) => x[1] === this.said)[0] }; }
  /** La primera escena que calce y tenga algo que no haya dicho en este tour, y no sea lo mismo que la vez anterior. */
  scene(list, f, names, rng, first) {
    const can = (x) => x.lines.filter((t) => sayable(t, names)), able = list.filter((x) => fitsAll(x.when, f) && can(x).length), fresh = able.filter((x) => can(x).some((t) => !this.memory.now.has(t)));
    const x = fresh.find((y) => y.must || y !== this.last) ?? fresh[0] ?? able[0];
    this.last = x;
    return { ...x, text: this.pick(x.lines, names, rng, first) };
  }
}

/** Antes de una fecha exclama al llegar y una vez más: si estrena traje, por eso; si no, cada vez en otra parte. En las demás líneas sólo se lee. */
function aloud(lines, date) {
  const rest = lines.slice(1).filter((x, i, all) => x.cue && all.findIndex((y) => y.cue === x.cue) === i), one = rest.find((x) => Object.values(WEARS).includes(x.cue)) ?? rest[date % rest.length];
  return lines.map((x, i) => ({ ...x, cue: i === 0 || x === one ? x.cue : null }));
}

/** Los dos de una fecha, con sus hechos: antes quien más preocupa, que es quien va primero, quien viene en racha o, si no, quien va más arriba. */
function toWatch(l, date) {
  const two = rivalsOf(l, date).map((id) => ({ id, ...facts(l, id, date) })), weight = (f) => (f.leader ? 200 : 0) + (f.run >= 3 ? 100 : 0) - f.place;
  return date === 0 || weight(two[0]) === weight(two[1]) ? (createRng(mark(l) + date)() < .5 ? two : two.reverse()) : two.sort((a, b) => weight(b) - weight(a));
}
/** Todavía puede terminar entre los tres primeros, a falta de `left` fechas. */
const nearPodium = (table, points, left) => table[2].points - points <= 3 * left;

/**
 * Lo que dice antes de una fecha, de cinco a siete líneas: la llegada, su ropa si cambió, la ciudad, los dos rivales, la libreta y lo que está en juego.
 * nameOf(id) y playsOf(id): nombre y estilo de cada rival. Va recorriendo las fechas anteriores para no repetirse.
 */
export function brief(l, who, date = dateOf(l), voice = new Voice(l.heard)) {
  const { name, nameOf, playsOf } = who, tu = known(name), mine = date ? standings(l, date).find((r) => r.id === ME).form : [], again = Object.keys(l.before ?? {}).length > 0, second = l.tours > 0;
  let out = null;
  for (let d = 0; d <= date; d++) {
    const rng = createRng(mark(l) * 3 + d * 7919), two = toWatch(l, d), table = standings(l, d), city = CITIES[d], from = CITIES[d - 1], [f] = two;
    const names = { tu, ciudad: city.name, antes: from?.name, medio: from?.by, quedan: WORDS[DATES - d], racha: WORDS[f.meRun], sequia: WORDS[f.meDry] };
    let topic = null; // de los dos no cuenta lo mismo: que ganaron la fecha pasada, o cómo les fue contigo en el tour anterior
    const about = (f, all) => {
      const scenes = all.filter((x) => !(x.when.lastPlace && topic?.lastPlace) && !(x.when.past && x.when.past === topic?.past));
      const to = rivalsOf(l, d)[1] === f.id ? 'gives' : 'takes', tips = TIPS[playsOf(f.id)].filter((x) => !x.to || x.to === to).map((x) => x.t ?? x);
      const { text, mood, when } = voice.scene(scenes, { ...f, past: rng() < PAST_ODDS ? l.before?.[f.id] : null }, { ...names, quien: nameOf(f.id), n: WORDS[f.run >= 3 ? f.run : f.dry], lugar: `${f.place}º`, puntos: pts(f.gap) }, rng);
      topic = when;
      return { text: `${text} ${voice.pick(tips, names, rng)}`, mood, about: f.id, cue: ['alerta', 'nervios'].includes(mood) ? 'peligro' : 'consejo' };
    };
    const behind = f.meLeader ? 0 : table[0].points - f.mePoints;
    // De una racha, buena o mala, se habla cada tres fechas: a la tercera, a la sexta…
    const now = { again, second, played: d, last: f.last, meLeader: f.meLeader, meRun: f.meRun % 3 ? 0 : f.meRun, meDry: f.meDry % 3 ? 0 : f.meDry, reach: !f.meLeader && behind <= 2, inside: f.mePlace <= 3, podium: nearPodium(table, f.mePoints, 1), race: !f.meLeader && behind <= 4 };
    const page = d === 0 && second ? NEW_NOTEBOOK : city.page, change = city.wear && city.wear !== from?.wear, gala = f.last;
    out = [
      { ...(d ? voice.say(ARRIVE[mine[d - 1]], names, rng) : voice.scene(FIRST, now, names, rng, named)), cue: d || second ? 'llega' : 'soy' },
      change && (rng() < OUTFIT_ODDS || gala) && { text: voice.pick(OUTFIT[city.wear], names, rng), mood: 'traje', cue: WEARS[city.wear] },
      { ...voice.say(city.sight, names, rng), cue: 'ciudad' },
      about(two[0], WATCH), about(two[1], ALSO),
      page && { ...voice.say(page, names, rng), cue: 'libreta' },
      STAKE.some((x) => fitsAll(x.when, now)) && { ...voice.scene(STAKE, now, names, rng), cue: 'animo' },
    ].filter(Boolean).map(({ text, mood, about: id = null, cue }) => ({ text, mood, about: id, cue }));
  }
  return aloud(out, date);
}

/** Lo que pasó en la tabla con una fecha ya jugada, visto por la persona. */
export function changes(l, played) {
  const table = standings(l, played), at = table.findIndex((r) => r.id === ME), mine = table[at], before = played > 1 ? standings(l, played - 1) : null, left = DATES - played;
  const above = table[at - 1], below = table[at + 1], first = table[0], was = before?.find((r) => r.id === ME).place ?? null, top = before?.[0];
  return {
    played, left, alive: first.points - mine.points <= 3 * left, inside: mine.place <= 3, podium: nearPodium(table, mine.points, left), place: mine.place, even: above?.points === mine.points, was, up: was ? was - mine.place : 0,
    gap: first.points - mine.points, ahead: mine.points - below?.points, close: mine.points - below?.points,
    tie: mine.form.at(-1) === 1 && first.id !== ME && first.form.at(-1) === 1,
    fell: !!top && top.id !== ME && table.find((r) => r.id === top.id).form.at(-1) > 1, mine, above, below, first, top,
  };
}

const PLACE_CUE = { 1: 'gana', 2: 'segundo', 3: 'tercero' };
const AFTER = { 1: ['gana', 'aplauso', 'megafono'], 2: ['pulgar'], 3: ['animo'] };
/** Lo que dice al terminar una fecha, la última jugada si no se dice otra: cómo salió, qué pasó con el rival de quien avisó y cómo queda la tabla. */
export function review(l, { name, nameOf }, played = dateOf(l), voice = new Voice(l.heard)) {
  const tu = known(name);
  let out = null;
  for (let n = 1; n <= played; n++) {
    const rng = createRng(mark(l) * 5 + n * 6151), f = changes(l, n), id = (r) => (r && r.id !== ME ? nameOf(r.id) : null), place = f.mine.form.at(-1), feared = toWatch(l, n - 1)[0].id;
    const names = {
      tu, ciudad: CITIES[n - 1].name, lider: id(f.first), detras: id(f.below), ventaja: pts(f.ahead), falta: pts(f.gap), delante: id(f.above), arriba: f.above && pts(f.above.points - f.mine.points), caido: id(f.top), lugar: `${f.place}º`,
      n: String(Math.abs(f.up)), left: f.left > 1 && WORDS[f.left], quien: nameOf(feared),
    };
    if (n === DATES) { out = [{ text: voice.pick(LAST[place], names, rng), mood: AFTER[place][0], about: null, cue: PLACE_CUE[place] }]; break; }
    const mates = tablesOf(l, n - 1)[0].filter((x) => x.id !== ME), theirs = mates.find((x) => x.id === feared).place, shared = place === 1 && mates.some((x) => x.place === 1);
    const how = voice.pick(RESULT[shared ? 'tie' : place], names, rng), warned = voice.say(WARNED[place === theirs ? 'tied' : place < theirs ? 'won' : 'lost'], names, rng), what = voice.scene(TABLE, f, names, rng);
    // La cara de la tabla: ir primero, los nervios de una apretada o, si no, la libreta.
    out = [{ text: how, mood: AFTER[place][n % AFTER[place].length], about: null, cue: shared ? 'segundo' : PLACE_CUE[place] }, { ...warned, about: feared }, { text: what.text, mood: what.mood ?? (f.place === 1 ? 'punta' : what.calm ? 'libreta' : 'nervios'), about: null }];
  }
  return out;
}

/** Lo que dice camino a la ciudad que viene. */
export function onTheWay(l, { name }, date = dateOf(l), voice = new Voice(l.heard)) {
  let out = null;
  for (let d = 1; d <= date; d++) out = voice.say(LEAVE, { tu: known(name), ciudad: CITIES[d - 1].name, siguiente: CITIES[d].name, medio: CITIES[d - 1].by }, createRng(mark(l) * 11 + d * 4447));
  return out;
}

/** Con qué cierra el tour: cómo terminó, un recuerdo y la última página de la libreta. */
export function goodbye(l, { name, nameOf }, voice = new Voice(l.heard)) {
  const f = changes(l, DATES), rng = createRng(mark(l) * 7), first = f.mine.form.indexOf(1), wins = f.mine.wins, second = l.tours > 0;
  const names = { tu: known(name), lider: f.first.id === ME ? null : nameOf(f.first.id), lugar: `${f.place}º`, n: String(wins), primera: CITIES[first]?.name };
  return [voice.scene(GOODBYE, f, names, rng), voice.scene(MEMORY, { wins }, names, rng), voice.scene(LAST_PAGE, { second }, names, rng, named)].map(({ text, mood }, i) => ({ text, mood, about: null, cue: i ? null : f.place === 1 ? 'campeon' : f.place <= 3 ? 'segundo' : null }));
}

/** Lo que se dijo hasta donde llegó un tour, sumado a lo de los anteriores: es el `heard` del próximo. Va de lo más antiguo a lo más reciente. */
export function heard(l, who) {
  const over = dateOf(l) === DATES, last = over ? DATES - 1 : dateOf(l), voices = [new Voice(l.heard), new Voice(l.heard), new Voice(l.heard), new Voice(l.heard)];
  brief(l, who, last, voices[0]);
  if (dateOf(l)) review(l, who, dateOf(l), voices[1]);
  if (last) onTheWay(l, who, last, voices[2]);
  if (over) goodbye(l, who, voices[3]);
  return Memory.join(l.heard, [...voices.flatMap((v) => [...v.memory.now]), ...spoken(l, who.name, last)]);
}

/** Cómo le fue a la persona con cada rival en un tour: 'won' si quedó antes que él en su mesa, 'lost' si quedó después. */
export const meetings = (l) => Object.fromEntries(Array.from({ length: dateOf(l) }, (_, d) => tablesOf(l, d)[0]).flatMap((t) => {
  const me = t.find((x) => x.id === ME);
  return t.filter((x) => x.id !== ME && x.place !== me.place).map((x) => [x.id, me.place < x.place ? 'won' : 'lost']);
}));
