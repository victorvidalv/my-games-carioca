// Los desafíos largos y sus medallas: ocho, con bronce, plata y oro cada uno.
// Se calculan de lo que ya está guardado. La medalla que se abrió queda anotada (claims.js), así que se conserva aunque después se pida más.
import { countFeats, countLeague } from './feats.js';
import { LEVELS } from '../ai/levels.js';
import { SCORING } from '../engine/scoring.js';

export const METALS = [{ id: 'bronce', name: 'Bronce' }, { id: 'plata', name: 'Plata' }, { id: 'oro', name: 'Oro' }];
/** Los modos que cuentan para ganar en todos: los que se juegan sin conexión, para que se pueda completar sin depender de nadie. */
const MODES = Object.keys(SCORING);
const HARDEST = Object.keys(LEVELS).at(-1);
const levels = (stars) => Object.values(stars).flatMap((won) => Object.values(won)); // los niveles en que se le ganó a cada rival, en cada modo
const times = (n) => (n === 1 ? 'una vez' : `${n} veces`);

// facts: { played, wins, won, best, stars, feats }. asks: lo que pide cada medalla; about lo cuenta. have: cuánto se lleva; goal: de cuánto, si no es lo mismo que se pide.
const CHALLENGES = [
  { id: 'mesa', icon: 'cards', name: 'Siempre en la mesa', asks: [25, 100, 250], about: (n) => `Termina ${n} partidas, ganes o pierdas`, have: (f) => f.played },
  { id: 'triunfos', icon: 'cup', name: 'Mano ganadora', asks: [10, 50, 150], about: (n) => `Gana ${n} partidas en cualquier modo`, have: (f) => f.won },
  { id: 'racha', icon: 'flame', name: 'En racha', asks: [3, 5, 8], about: (n) => `Gana ${n} partidas seguidas`, have: (f) => f.best },
  { id: 'rivales', icon: 'people', name: 'Caras conocidas', asks: [10, 20, 36], about: (n) => `Véncele a ${n} rivales distintos`, have: (f) => levels(f.stars).filter((x) => x.length).length },
  { id: 'dominio', icon: 'crown', name: 'Sin misterios', asks: [1, 8, 20], about: (n) => (n === 1 ? 'Véncele a un rival en los cuatro niveles' : `Véncele a ${n} rivales en los cuatro niveles`), have: (f) => levels(f.stars).filter((x) => x.length === Object.keys(LEVELS).length).length },
  { id: 'experto', icon: 'star', name: 'Mesa de expertos', asks: [3, 12, 30], about: (n) => `Véncele a ${n} rivales en ${LEVELS[HARDEST].name}`, have: (f) => levels(f.stars).filter((x) => x.includes(HARDEST)).length },
  { id: 'modos', icon: 'compass', name: 'De todo un poco', asks: [1, 5, 15], about: (n) => `Gana ${times(n)} en ${new Intl.ListFormat('es').format(MODES.map((id) => SCORING[id].short ?? SCORING[id].name))}`, have: (f, n) => MODES.reduce((sum, id) => sum + Math.min(f.wins[id] ?? 0, n), 0), goal: (n) => n * MODES.length },
  { id: 'logros', icon: 'globe', name: 'Torneos y viajes', asks: [2, 5, 8], about: (n) => `Completa ${n} logros del Torneo y del Tour`, have: (f) => countFeats(f.feats) + countLeague(f.feats) },
];
export const TOTAL_MEDALS = CHALLENGES.length * METALS.length;
const medalId = (id, i) => `${id}-${METALS[i].id}`;

/**
 * Cada desafío con su avance: { id, icon, name, won: medallas ganadas, 0 a 3, medals: [{ id, metal, about, won }], about, have, goal, done }.
 * have y goal son los de la medalla que sigue o, con las tres, los de la última. opened: las que ya se abrieron.
 */
export const listChallenges = (facts, opened = []) => CHALLENGES.map(({ id, icon, name, asks, about, have, goal = (n) => n }) => {
  const won = Math.max(asks.filter((n) => have(facts, n) >= goal(n)).length, ...METALS.map((_, i) => (opened.includes(medalId(id, i)) ? i + 1 : 0))), at = Math.min(won, asks.length - 1), n = asks[at];
  return {
    id, icon, name, won, done: won === asks.length, about: about(n), goal: goal(n), have: won === asks.length ? goal(n) : Math.min(have(facts, n), goal(n)),
    medals: asks.map((x, i) => ({ id: medalId(id, i), metal: METALS[i], about: about(x), won: i < won })),
  };
});
