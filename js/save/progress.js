// El avance que llega de afuera: se revisa antes de usarlo, porque puede venir dañado, a medias o de otra versión.
// Lo que no se puede leer se descarta, igual que hace el juego al abrir; lo demás queda tal como venía, y lo ponen al día los mismos que leen lo guardado.
import { byDuel, byLeague } from '../engine/scoring.js';
import { soloSummary } from '../modes/solitario/feats.js';
import { ongoing } from '../modes/tour/save.js';
import { getAvatar } from '../people/characters.js';
import { cleanClaims, fillClaims } from '../rewards/claims.js';
import { cleanFeats, cleanReach, countFeats, TOTAL_FEATS } from '../rewards/feats.js';
import { listChallenges, medalStars, readFacts } from '../rewards/medals.js';
import { readPlays } from '../rewards/plays.js';
import { cleanStars, totalStars } from '../rewards/stars.js';
import { bridge, steadyStars } from '../rewards/steady.js';
import { isMap } from './check.js';
import { CLAIMS, DEEDS, FEATS, GAME_KEYS, KEPT, KEYS, PARTS, PLAYS, SETTINGS, SOLO, STAR_KEYS } from './parts.js';
import { openSave } from './saves.js';

const APP = 'carioca';

/** ¿La versión a es más nueva que la b? '1.60' lo es más que '1.9'. */
export function isNewer(a, b) {
  const [[a1, a2], [b1, b2]] = [a, b].map((v) => v.split('.').map(Number));
  return a1 - b1 > 0 || (a1 === b1 && a2 > b2);
}

/** Deja sólo lo que se puede usar. */
export const cleanProgress = (data) => Object.fromEntries(KEYS.filter((key) => Object.hasOwn(data, key)).map((key) => [key, PARTS[key].clean(data[key])]).filter(([, value]) => value !== undefined && value !== null));

/** Lo que se sube: { app, version, data }. */
export const pack = (data, version) => ({ app: APP, version, data });
/** Lo que se baja: { data } listo para usar, o { trouble }: 'nuevo' si viene de una versión que este equipo todavía no tiene, 'ajeno' si no es de este juego. */
export function unpack(box, version) {
  if (!isMap(box) || box.app !== APP || !/^\d{1,4}\.\d{1,5}$/.test(box.version) || !isMap(box.data)) return { trouble: 'ajeno' };
  return isNewer(box.version, version) ? { trouble: 'nuevo' } : { data: cleanProgress(box.data) };
}

/** ¿Ya hay algo que valga la pena guardar en línea? Los ajustes solos no. */
export const hasPlayed = (data) => KEYS.some((key) => PARTS[key].played?.(data[key]));

/**
 * Cómo va alguien, en pocas palabras: { name, avatar, stars, lines, games, since, time, timed, played }. name es '' si no se ha puesto uno; los cinco últimos son los de plays.js.
 * Lo ven los demás. El solitario del día es de cada persona: si lo resuelve, aquí no se dice.
 */
export function describeProgress(data) {
  const stars = Object.fromEntries(Object.entries(STAR_KEYS).filter(([, id]) => !byDuel(id)).map(([key, id]) => [id, cleanStars(data[key], id)]));
  const duel = Object.keys(STAR_KEYS).find((key) => byDuel(STAR_KEYS[key])), feats = cleanFeats(data[FEATS], cleanReach(data[duel]));
  const tour = Object.keys(GAME_KEYS).find((key) => byLeague(GAME_KEYS[key])), now = ongoing(openSave(GAME_KEYS[tour], data[tour]));
  const solo = soloSummary(data[SOLO]), facts = { stars, feats, deeds: data[DEEDS], plays: data[PLAYS], days: solo.streak }, { played } = readFacts(facts);
  const { ganadas, ajuste } = fillClaims(cleanClaims(data[CLAIMS]), { ...facts, ajuste: bridge(data[KEPT]?.mazos, played) }), medals = listChallenges(readFacts(facts), ganadas);
  const { name } = data[SETTINGS] ?? {};
  return {
    name: typeof name === 'string' && name !== 'Tú' ? name.trim().slice(0, 20) : '',
    avatar: getAvatar(data[SETTINGS]?.avatar).id,
    stars: totalStars(stars, feats) + medalStars(medals) + steadyStars(played) + ajuste + solo.stars,
    lines: [now ? `Tour: fecha ${now.date}, ${now.city}${now.date > 1 ? `, va ${now.place}º` : ''}` : 'Sin tour en curso', `Torneo: ${countFeats(feats)} de ${TOTAL_FEATS} logros`, ...(solo.won > 0 ? [`Solitario: ${solo.won} ${solo.won === 1 ? 'ganado' : 'ganados'}`] : [])],
    ...readPlays(data[PLAYS]),
  };
}
