// Lo que la persona ha hecho en cada evento: cuántas veces ganó y su mejor puntaje. No da premios, no se pierde por faltar un día y nunca dice que jugó peor.
// Es uno solo para todos, también para la partida a la distancia con Tessa. No conoce la pantalla, el guardado ni el reloj, y las palabras de cada evento son suyas (EVENTS, events.js).
//   Lo guardado: { [evento]: { [partida]: [1 si ganó, puntos] } }; en los que cuentan hasta dónde se llegó (far), en vez de puntos, cuánto faltó: 0 si ganó. Siempre, mientras menos, mejor. partida: su día, contado de corrido, con «r» al final si fue la revancha. Con eso, juntar dos equipos no cuenta nada dos veces.
import { EVENTS } from './events.js';

const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const isGame = ([key, row]) => /^[1-9]\d{0,6}r?$/.test(key) && Array.isArray(row) && row.length === 2 && (row[0] === 0 || row[0] === 1) && Number.isSafeInteger(row[1]) && row[1] >= 0;
const IDS = Object.keys(EVENTS).filter((id) => EVENTS[id].wins);

/** Lo guardado, o lo que se entienda de él. */
export const cleanPast = (saved) => Object.fromEntries(IDS.filter((id) => isMap(saved) && isMap(saved[id])).map((id) => [id, Object.fromEntries(Object.entries(saved[id]).filter(isGame))]).filter(([, games]) => Object.keys(games).length));
/** De dos resultados de la misma partida, jugada sin conexión en dos equipos, el mejor. */
const better = (a, b) => ((b[0] - a[0] || a[1] - b[1]) > 0 ? b : a);
export function joinPast(a, b) {
  const [x, y] = [cleanPast(a), cleanPast(b)], join = (p = {}, q = {}) => Object.fromEntries([...new Set([...Object.keys(p), ...Object.keys(q)])].map((k) => [k, p[k] && q[k] ? better(p[k], q[k]) : p[k] ?? q[k]]));
  return Object.fromEntries(IDS.filter((id) => x[id] || y[id]).map((id) => [id, join(x[id], y[id])]));
}

const points = (n) => `${n} ${n === 1 ? 'punto' : 'puntos'}`;
/** Cuántas jugó, cuántas ganó y con cuántos puntos la mejor. */
const sum = (games = {}) => { const rows = Object.values(games); return { games: rows.length, wins: rows.filter((x) => x[0]).length, best: Math.min(...rows.map((x) => x[1])) }; };

export class Past {
  /** load() y save(historial): lo guardado. */
  constructor(from) { this.from = from; }
  #of(id) { return sum(cleanPast(this.from.load())[id]); }

  /** Lo que se cuenta al entrar: una lista, vacía si todavía no hay nada que contar. El mejor puntaje, desde que hay con qué compararlo. */
  lines(id) {
    const { games, wins, best } = this.#of(id), { wins: say, scored, far, top } = EVENTS[id];
    return [wins > 0 && say(wins), !wins && far?.[best] && `${top}: ${far[best]}`, scored && games > 1 && `Tu mejor puntaje: ${points(best)}`].filter(Boolean);
  }
  /** Cuántas ha ganado. */
  wins(id) { return this.#of(id).wins; }
  /** Anota una partida terminada. Devuelve qué decir al final: { big, rest }, siempre bueno y cierto, o null. */
  add(id, { day, again, won, points: mine }) {
    const key = `${day}${again ? 'r' : ''}`, row = [won ? 1 : 0, mine], before = this.#of(id), all = cleanPast(this.from.load()), { first, wins, scored, far, top } = EVENTS[id];
    this.from.save({ ...all, [id]: { ...all[id], [key]: all[id]?.[key] ? better(all[id][key], row) : row } });
    const now = this.#of(id), best = scored && before.games > 0 && mine < before.best;
    if (won) return { big: now.wins === 1 ? first : wins(now.wins), rest: best ? `, y hoy hiciste tu mejor puntaje: ${mine}` : '' };
    if (!now.wins && far?.[mine] && mine < before.best) return { big: before.games ? 'Lo más lejos que has llegado' : 'Llegaste lejos', rest: `: ${far[mine]}` };
    if (!now.wins && far?.[now.best]) return { big: top, rest: `: ${far[now.best]}` };
    if (best) return { big: 'Tu mejor puntaje', rest: `, en ${now.games} partidas: ${points(mine)}` };
    return now.wins ? { big: wins(now.wins), rest: '' } : null;
  }
}
