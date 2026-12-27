// Los desafíos largos y sus medallas: nueve, con bronce, plata y oro cada uno.
// Se calculan de lo que ya está guardado. La medalla que se gana queda anotada (claims.js), así que se conserva aunque después se pida más.
import { countFeats, countLeague } from './feats.js';
import { readDeeds } from './deeds.js';
import { readPlays } from './plays.js';
import { LEVELS } from '../ai/levels.js';
import { SCORING } from '../engine/scoring.js';

/** stars: las estrellas que da cada una, para el nivel y los mazos. Los personajes de cada modo se abren sólo con las que se ganan ahí. */
export const METALS = [{ id: 'bronce', name: 'Bronce', stars: 1 }, { id: 'plata', name: 'Plata', stars: 2 }, { id: 'oro', name: 'Oro', stars: 3 }];
/** Los modos que cuentan para ganar en todos: los que se juegan sin conexión, para que se pueda completar sin depender de nadie. */
const MODES = Object.keys(SCORING);
const HARDEST = Object.keys(LEVELS).at(-1);
const levels = (stars) => Object.values(stars).flatMap((won) => Object.values(won)); // los niveles en que se le ganó a cada rival, en cada modo
const times = (n) => (n === 1 ? 'una vez' : `${n} veces`);

// facts: { played, wins, won, best, stars, feats, days }. asks: lo que pide cada medalla; about lo cuenta. have: cuánto se lleva; goal: de cuánto, si no es lo mismo que se pide.
const CHALLENGES = [
  { id: 'mesa', icon: 'cards', name: 'Siempre en la mesa', asks: [25, 150, 600], about: (n) => `Termina ${n} partidas, ganes o pierdas`, have: (f) => f.played },
  { id: 'triunfos', icon: 'cup', name: 'Mano ganadora', asks: [10, 75, 250], about: (n) => `Gana ${n} partidas en cualquier modo`, have: (f) => f.won },
  { id: 'racha', icon: 'flame', name: 'En racha', asks: [3, 5, 8], about: (n) => `Gana ${n} partidas seguidas`, have: (f) => f.best },
  { id: 'rivales', icon: 'people', name: 'Caras conocidas', asks: [10, 20, 36], about: (n) => `Véncele a ${n} rivales distintos`, have: (f) => levels(f.stars).filter((x) => x.length).length },
  { id: 'dominio', icon: 'crown', name: 'Sin misterios', asks: [1, 8, 20], about: (n) => (n === 1 ? 'Véncele a un rival en los cuatro niveles' : `Véncele a ${n} rivales en los cuatro niveles`), have: (f) => levels(f.stars).filter((x) => x.length === Object.keys(LEVELS).length).length },
  { id: 'experto', icon: 'star', name: 'Mesa de expertos', asks: [3, 12, 30], about: (n) => `Véncele a ${n} rivales en ${LEVELS[HARDEST].name}`, have: (f) => levels(f.stars).filter((x) => x.includes(HARDEST)).length },
  { id: 'modos', icon: 'compass', name: 'De todo un poco', asks: [1, 8, 25], about: (n) => `Gana ${times(n)} en ${new Intl.ListFormat('es').format(MODES.map((id) => SCORING[id].short ?? SCORING[id].name))}`, have: (f, n) => MODES.reduce((sum, id) => sum + Math.min(f.wins[id] ?? 0, n), 0), goal: (n) => n * MODES.length },
  { id: 'dias', icon: 'calendar', name: 'Cita diaria', asks: [3, 7, 30], about: (n) => `Resuelve el solitario del día ${n} días seguidos`, have: (f) => f.days },
  { id: 'logros', icon: 'globe', name: 'Torneos y viajes', asks: [2, 5, 8], about: (n) => `Completa ${n} logros del Torneo y del Tour`, have: (f) => countFeats(f.feats) + countLeague(f.feats) },
];
/** Lo que se pedía hasta la 1.85, en los que subieron: la medalla que se ganó con esos números se conserva. */
const OLD_ASKS = { mesa: [25, 100, 250], triunfos: [10, 50, 150], modos: [1, 5, 15] };
export const TOTAL_MEDALS = CHALLENGES.length * METALS.length;
const medalId = (id, i) => `${id}-${METALS[i].id}`;

/**
 * Cada desafío con su avance: { id, icon, name, won: medallas ganadas, 0 a 3, medals: [{ id, metal, about, won }], about, have, goal, done }.
 * have y goal son los de la medalla que sigue o, con las tres, los de la última. had: las que ya se ganaron, pida lo que se pida ahora.
 */
export const listChallenges = (facts, had = []) => CHALLENGES.map(({ id, icon, name, asks, about, have, goal = (n) => n }) => {
  const won = Math.max(asks.filter((n) => have(facts, n) >= goal(n)).length, ...METALS.map((_, i) => (had.includes(medalId(id, i)) ? i + 1 : 0))), at = Math.min(won, asks.length - 1), n = asks[at];
  return {
    id, icon, name, won, done: won === asks.length, about: about(n), goal: goal(n), have: won === asks.length ? goal(n) : Math.min(have(facts, n), goal(n)),
    medals: asks.map((x, i) => ({ id: medalId(id, i), metal: METALS[i], about: about(x), won: i < won })),
  };
});

/** Las que se tienen, por su id. */
export const wonMedals = (challenges) => challenges.flatMap((c) => c.medals).filter((m) => m.won).map((m) => m.id);
/** Las estrellas que dan. */
export const medalStars = (challenges) => challenges.flatMap((c) => c.medals).reduce((n, m) => n + (m.won ? m.metal.stars : 0), 0);

/** Los desafíos según lo guardado. deeds y plays: tal como están (deeds.js, plays.js). days: la mejor racha del solitario del día. */
export function readFacts({ stars, feats, deeds, plays, days = 0 }) {
  const { games, ...rest } = readDeeds(deeds);
  return { ...rest, stars, feats, days, played: Math.max(games, readPlays(plays).games) };
}
/** Las que se habían ganado con lo que se pedía antes de que se anotaran. */
export const oldMedals = (facts) => CHALLENGES.flatMap(({ id, asks, have, goal = (n) => n }) => (OLD_ASKS[id] ?? asks).flatMap((n, i) => (have(facts, n) >= goal(n) ? [medalId(id, i)] : [])));
