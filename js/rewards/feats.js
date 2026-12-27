// Los logros: cinco del torneo, con hasta dónde se ha llegado en cada nivel, cinco del tour y tres de Online, que además tiene estrellas por rival. Cada logro completo da una estrella.
import { CLASSIC, MODERN } from '../engine/names.js';
import { LEVELS } from '../ai/levels.js';
import { DATES } from '../engine/league.js';
import { goalOf, STAGES } from '../engine/rules.js';

const LEVEL_IDS = Object.keys(LEVELS);
const byLevel = (value) => Object.fromEntries(LEVEL_IDS.map((l) => [l, value(l)]));
const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

// ── Avance: { nivel: fases que se alcanzaron en el mejor intento } ──────
// 0 es sin jugar, 1 la primera ronda, 4 la final y 5 ganarlo.
export const WON = STAGES.length + 1;
export const cleanReach = (saved) => byLevel((l) => (whole(saved?.[l]) <= WON ? whole(saved?.[l]) : 0));
export const addReach = (reach, level, n) => ({ ...reach, [level]: Math.max(reach[level], n) });

// ── Lo que se ha ganado ─────────────────────────────────────────────────
//   { wins: { nivel: torneos ganados }, pure: { nivel: torneos con la final sin comodines }, sweeps: { nivel: finales ganadas sin perder una ronda }, before }
//   before: estrellas que ya daba el torneo cuando eran una por nivel (hasta la 1.49). Siguen contando en la suma mientras los logros no las alcancen.
export function cleanFeats(saved, reach) {
  const done = LEVEL_IDS.filter((l) => reach[l] === WON);
  const feats = {
    wins: byLevel((l) => Math.max(whole(saved?.wins?.[l]), done.includes(l) ? 1 : 0)),
    pure: byLevel((l) => whole(saved?.pure?.[l])),
    sweeps: byLevel((l) => whole(saved?.sweeps?.[l])),
    before: saved?.wins ? Math.min(whole(saved.before), TOTAL_FEATS) : done.length,
    league: cleanLeague(saved?.league),
    online: cleanOnline(saved?.online),
  };
  // En la 1.50 y la 1.51 bastaba una final 3–0 y no se guardaba en qué nivel. Se anota en los que ya se ganaron, desde el más difícil, y la estrella que dio se conserva.
  const loose = whole(saved?.sweeps);
  if (!loose) return feats;
  const before = Math.max(feats.before, countFeats(feats) + 1), known = some(feats.wins).slice(-loose);
  return { ...feats, sweeps: byLevel((l) => (known.includes(l) ? 1 : 0)), before };
}

/** Lo que cuenta de una final ganada, con las rondas de cada uno. El 3–0 sólo existe en Moderna: en Clásica no hay goal. jokers: comodines que puso cada uno en la mesa; no está si la partida viene de antes de la 1.50. */
export const readFinal = ({ goal, jokers }, [mine, theirs]) => ({ pure: jokers?.[0] === 0, sweep: mine === goalOf(STAGES.at(-1).rounds) && goal === mine && theirs === 0 });

/** Suma un torneo ganado. */
export const addWin = (feats, level, { pure, sweep }) => ({
  ...feats,
  wins: { ...feats.wins, [level]: feats.wins[level] + 1 },
  pure: { ...feats.pure, [level]: feats.pure[level] + (pure ? 1 : 0) },
  sweeps: { ...feats.sweeps, [level]: feats.sweeps[level] + (sweep ? 1 : 0) },
});

const some = (counts) => LEVEL_IDS.filter((l) => counts[l] > 0);
// levels: en cuáles ya está, si se pide uno por nivel · have: cuánto se lleva, si se cuenta · final: qué se juega al llegar a ella
const FEATS = [
  { id: 'cinco', name: 'Gana 5 torneos', about: 'En cualquier nivel', goal: 5, have: (f) => Object.values(f.wins).reduce((a, b) => a + b, 0) },
  { id: 'niveles', name: 'Gana en cada nivel', about: 'Un torneo en cada uno', levels: (f) => some(f.wins) },
  { id: 'experto', name: 'Gana 3 torneos en Experto', about: 'Los rivales más difíciles', goal: 3, have: (f) => f.wins.experto },
  { id: 'comodines', name: 'Final sin comodines', about: 'Una en cada nivel, sin bajarlos', levels: (f) => some(f.pure) },
  { id: 'invicto', name: 'Gana la final 3–0', about: 'Una en cada nivel, en Moderna', levels: (f) => some(f.sweeps) },
];
export const TOTAL_FEATS = FEATS.length;

/** Una lista de logros con su avance: [{ id, name, about, goal, have, done, levels }]. levels sólo está si se pide uno por nivel. */
const progress = (list, won) => list.map(({ id, name, about, ...x }) => {
  const levels = x.levels?.(won), goal = levels ? LEVEL_IDS.length : x.goal, have = Math.min(levels ? levels.length : x.have(won), goal);
  return { id, name, about, goal, have, done: have === goal, levels };
});
/** Lo que avanzó entre dos momentos de una misma lista: los logros, con los puntos que se prendieron en cada uno (`lit`, desde 0). */
function moved(had, now) {
  const dots = (x) => LEVEL_IDS.flatMap((l, i) => (x.levels.includes(l) ? [i] : []));
  return now.map((x, i) => ({ ...x, lit: x.levels ? dots(x).filter((d) => !dots(had[i]).includes(d)) : Array.from({ length: x.have - had[i].have }, (_, d) => had[i].have + d) })).filter((x) => x.lit.length);
}
/** Los cinco del torneo. */
export const listFeats = (feats) => progress(FEATS, feats);
/** Estrellas del torneo: una por logro completo. */
export const countFeats = (feats) => listFeats(feats).filter((x) => x.done).length;
/** Lo que aportan los logros a la suma de todos los modos: el torneo, nunca menos que lo que ya se tenía, el tour y Online. */
export const featStars = (feats) => Math.max(countFeats(feats), feats.before) + countLeague(feats) + countOnline(feats);
export const gains = (before, after) => moved(listFeats(before), listFeats(after));
/** Lo que se puede avanzar en la final que viene, además de ganarla. */
export function atStake(feats, level, tally) {
  const [, , , pure, sweep] = listFeats(feats);
  return [!pure.levels.includes(level) && 'sin comodines', tally !== CLASSIC && !sweep.levels.includes(level) && '3–0'].filter(Boolean);
}

// ── El tour ─────────────────────────────────────────────────────────────
//   { dates: fechas jugadas en el tour que llegó más lejos, streak: más fechas ganadas seguidas, best: { nivel: mejor lugar al terminar, 0 si no hay } }
const cleanLeague = (saved) => ({ dates: Math.min(whole(saved?.dates), DATES), streak: Math.min(whole(saved?.streak), DATES), best: byLevel((l) => whole(saved?.best?.[l])) });
const titles = ({ best }) => LEVEL_IDS.filter((l) => best[l] === 1);
const LEAGUE_FEATS = [
  { id: 'termina', name: 'Termina un tour', about: `Juega sus ${DATES} fechas`, goal: DATES, have: (f) => f.dates },
  { id: 'podio', name: 'Queda entre los 3 primeros', about: 'Al terminar el tour', goal: 1, have: (f) => +Object.values(f.best).some((p) => p >= 1 && p <= 3) },
  { id: 'racha', name: 'Gana 5 fechas seguidas', about: 'En un mismo tour', goal: 5, have: (f) => f.streak },
  { id: 'campeon', name: 'Gana el tour', about: 'Primer lugar, en cualquier nivel', goal: 1, have: (f) => +(titles(f).length > 0) },
  { id: 'coronas', name: 'Gana el tour en cada nivel', about: 'Un primer lugar en cada uno', levels: titles },
];
export const listLeague = (feats) => progress(LEAGUE_FEATS, feats.league);
export const countLeague = (feats) => listLeague(feats).filter((x) => x.done).length;
export const leagueGains = (before, after) => moved(listLeague(before), listLeague(after));
/** Después de cada fecha. form: el lugar que sacó la persona en cada una; place: el lugar final, o null si el tour sigue. */
export function addDate(feats, level, form, place = null) {
  let run = 0, streak = feats.league.streak;
  for (const p of form) { run = p === 1 ? run + 1 : 0; streak = Math.max(streak, run); }
  const { best, dates } = feats.league;
  return { ...feats, league: { dates: Math.max(dates, form.length), streak, best: place ? { ...best, [level]: Math.min(best[level] || place, place) } : best } };
}

// ── Online ──────────────────────────────────────────────────────────────
//   { games: partidas terminadas, pairs: ganadas de a dos, clasico y copa: ganadas en cada formato }. No dependen de que haya una CPU: con tres personas en la mesa de tres también cuentan.
const COUNTS = ['games', 'pairs', 'clasico', 'copa'];
const cleanOnline = (saved) => Object.fromEntries(COUNTS.map((k) => [k, whole(saved?.[k])]));
const ONLINE_FEATS = [
  { id: 'cuadra', name: 'Termina 5 partidas', about: 'Ganes o no, hasta el final', goal: 5, have: (f) => f.games },
  { id: 'dupla', name: 'Gana 3 de a dos', about: 'En la mesa de 2 contra 2', goal: 3, have: (f) => f.pairs },
  { id: 'formatos', name: 'Gana en Clásica y Moderna', about: 'Una partida en cada formato', goal: 2, have: (f) => Math.min(f.clasico, 1) + Math.min(f.copa, 1) },
];
export const listOnline = (feats) => progress(ONLINE_FEATS, feats.online);
export const countOnline = (feats) => listOnline(feats).filter((x) => x.done).length;
export const onlineGains = (before, after) => moved(listOnline(before), listOnline(after));
/** Una partida en línea terminada. pairs: era de a dos. tally: con qué formato. */
export function addOnline(feats, { won, pairs, tally }) {
  const { online: o } = feats, plus = (k, yes) => o[k] + (yes ? 1 : 0);
  return { ...feats, online: { games: o.games + 1, pairs: plus('pairs', won && pairs), clasico: plus('clasico', won && tally === CLASSIC), copa: plus('copa', won && tally === MODERN) } };
}
