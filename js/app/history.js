// Últimas partidas terminadas, para que los rivales se acuerden: [{ you, rivals: [{ id, total }] }], la más reciente al final.
import { CHARACTERS } from './characters.js';

const KEEP = 3;
const known = (id) => CHARACTERS.some((c) => c.id === id);

export const cleanHistory = (saved) => (Array.isArray(saved) ? saved : [])
  .filter((g) => Number.isFinite(g?.you) && Array.isArray(g.rivals) && g.rivals.length && g.rivals.every((r) => known(r?.id) && Number.isFinite(r.total)))
  .slice(-KEEP);

export const addGame = (history, { players }, totals) =>
  cleanHistory([...history, { you: totals[0], rivals: players.map((p, i) => ({ id: p.character, total: totals[i] })).slice(1) }]);

/** Gana quien queda con menos puntos. `won` y `lostTo` exigen que no haya empate en el primer lugar. */
export function readGame(game) {
  const all = [game.you, ...game.rivals.map((r) => r.total)], best = Math.min(...all);
  const alone = all.filter((t) => t === best).length === 1;
  return {
    won: alone && game.you === best,
    lostTo: alone ? game.rivals.find((r) => r.total === best)?.id ?? null : null,
    place: 1 + all.filter((t) => t < game.you).length,
    size: all.length,
    behind: game.you - best,
    has: (id) => game.rivals.some((r) => r.id === id),
  };
}
