// Estrellas: una por rival y nivel, en tres colecciones aparte: doradas en la clásica, celestes en la copa y verdes en la invertida. Se gana terminando la partida en primer lugar, con ese rival detrás.
// El torneo tiene las suyas, violetas: una por nivel, por ganarlo entero.
import { LEVELS } from '../ai/levels.js';
import { STAGES } from '../engine/rules.js';
import { CHARACTERS, getCharacter } from './characters.js';

const LEVEL_IDS = Object.keys(LEVELS);
export const TOTAL_STARS = CHARACTERS.length * LEVEL_IDS.length;

/** Lo guardado puede venir incompleto o con algo que ya no existe: queda sólo lo válido. */
export const cleanStars = (saved) => Object.fromEntries(CHARACTERS.map(({ id }) => [id, LEVEL_IDS.filter((l) => Array.isArray(saved?.[id]) && saved[id].includes(l))]));

export const countStars = (stars) => Object.values(stars).reduce((n, levels) => n + levels.length, 0);
export const isMastered = (stars, id) => stars[id].length === LEVEL_IDS.length;

/** Estrellas que esta partida agrega a las que ya había: [{ id, name, level, levelName, mastered }]. places: lugar de cada uno; la persona es el jugador 0. */
export function newStars(stars, { players }, places) {
  if (places.some((t) => t < places[0])) return [];
  return players.flatMap((p, i) => {
    if (!p.cpu || places[i] <= places[0] || !LEVELS[p.level] || !stars[p.character] || stars[p.character].includes(p.level)) return [];
    return [{ id: p.character, name: getCharacter(p.character).name, level: p.level, levelName: LEVELS[p.level].name, mastered: stars[p.character].length === LEVEL_IDS.length - 1 }];
  });
}

export const addStars = (stars, won) => cleanStars(Object.fromEntries(Object.entries(stars).map(([id, levels]) => [id, [...levels, ...won.filter((w) => w.id === id).map((w) => w.level)]])));

// ── Torneo: { nivel: fases que se alcanzaron en el mejor intento } ───────
// 0 es sin jugar, 1 la primera ronda, 4 la final y 5 ganarlo, que es cuando hay estrella.
export const WON = STAGES.length + 1;
export const cleanReach = (saved) => Object.fromEntries(LEVEL_IDS.map((l) => [l, Number.isInteger(saved?.[l]) && saved[l] >= 0 && saved[l] <= WON ? saved[l] : 0]));
export const addReach = (reach, level, n) => ({ ...reach, [level]: Math.max(reach[level], n) });
export const reachStars = (reach) => Object.values(reach).filter((n) => n === WON).length;

// ── Suma de todos los modos ─────────────────────────────────────────────
/** Una estrella vale lo mismo en cualquier modo. stars: { modo: estrellas por rival }; reach: lo del torneo. */
export const totalStars = (stars, reach) => Object.values(stars).reduce((n, won) => n + countStars(won), 0) + reachStars(reach);
