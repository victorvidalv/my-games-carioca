// Estrellas: una por rival y nivel, en tres colecciones aparte: doradas en la clásica, celestes en torneo y verdes en el invertido. Se gana terminando la partida en primer lugar, con ese rival detrás.
import { LEVELS } from '../ai/levels.js';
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
