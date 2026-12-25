// Últimas partidas terminadas, para que los rivales se acuerden: [{ you, rounds, scoring, rivals: [{ id, total }], cups }], la más reciente al final.
// rounds: cuántas rondas tuvo; los puntajes sólo se comparan entre partidas del mismo largo.
// scoring: el modo, porque en cada uno el mismo id es otra persona. Hasta la 1.26 no se guardaba y todos eran los de la clásica.
// cups: puntos de copa de todos, la persona primero, o rondas ganadas si fue un duelo del torneo; no está si la partida fue clásica.
import { CHARACTERS } from './characters.js';
import { rank, scoringOf } from '../engine/scoring.js';

const KEEP = 3;
const known = (id) => CHARACTERS.some((c) => c.id === id);

export const cleanHistory = (saved) => (Array.isArray(saved) ? saved : [])
  .filter((g) => Number.isFinite(g?.you) && Array.isArray(g.rivals) && g.rivals.length && g.rivals.every((r) => known(r?.id) && Number.isFinite(r.total)))
  .map((g) => ({ ...g, scoring: scoringOf(g.scoring) }))
  .map(({ cups, ...g }) => (Array.isArray(cups) && cups.length === g.rivals.length + 1 && cups.every(Number.isFinite) ? { ...g, cups } : g))
  .slice(-KEEP);

/** results: la tabla de posiciones de la partida (Game.ranking). */
export function addGame(history, { players, rounds, scoring }, results) {
  const seat = players.map((_, i) => results.find((x) => x.player === i)), totals = seat.map((x) => x.total);
  return cleanHistory([...history, { you: totals[0], rounds: rounds?.length, scoring, cups: seat.map((x) => x.cup ?? x.wins), rivals: players.map((p, i) => ({ id: p.character, total: totals[i] })).slice(1) }]);
}

/** `won` y `lostTo` exigen que no haya empate en el primer lugar. `close`: qué tan cerca quedó del primero. */
export function readGame(game) {
  const table = rank([game.you, ...game.rivals.map((r) => r.total)].map((total, i) => ({ id: game.rivals[i - 1]?.id ?? null, me: !i, total, cup: game.cups?.[i] ?? null })));
  const [first, next] = table, mine = table.find((x) => x.me), alone = next.place > 1;
  return {
    won: alone && first.me,
    lostTo: alone ? first.id : null,
    place: mine.place,
    size: table.length,
    close: game.cups ? first.cup - mine.cup <= 1 : mine.total - first.total <= 40,
    scoring: game.scoring,
    /** ¿Estuvo esta persona? El mismo id en otro modo es alguien distinto. */
    has: (id, scoring) => scoringOf(scoring) === scoringOf(game.scoring) && game.rivals.some((r) => r.id === id),
  };
}
