// Últimas partidas terminadas, para que los rivales se acuerden: [{ you, rounds, scoring, rivals: [{ id, total }], cups, mate }], la más reciente al final.
// rounds: cuántas rondas tuvo; los puntajes sólo se comparan entre partidas del mismo largo.
// scoring: el modo, porque en cada uno el mismo id es otra persona. Hasta la 1.26 no se guardaba y todos eran los de Individual.
// cups: los puntos de Moderna de todos, la persona primero, o las rondas ganadas si fue un duelo; no está si se jugó en Clásica.
// mate: con quién jugó la persona, si fue de a dos. Ahí los rivales son los otros dos, y los puntos de cada uno son los de su equipo.
import { isVisitor, rosterOf } from '../people/characters.js';
import { rank, scoringOf } from '../engine/scoring.js';

const KEEP = 3; // por modo
const known = (id, scoring) => rosterOf(scoringOf(scoring)).includes(id) || isVisitor(id, scoringOf(scoring));

export const cleanHistory = (saved) => (Array.isArray(saved) ? saved : [])
  .filter((g) => Number.isFinite(g?.you) && Array.isArray(g.rivals) && g.rivals.length && g.rivals.every((r) => known(r?.id, g.scoring) && Number.isFinite(r.total)))
  .filter((g) => g.mate === undefined || (known(g.mate, g.scoring) && g.rivals.length === 2))
  .map((g) => ({ ...g, scoring: scoringOf(g.scoring) }))
  .map(({ cups, ...g }) => (Array.isArray(cups) && cups.length === g.rivals.length + 1 && cups.every(Number.isFinite) ? { ...g, cups } : g))
  .filter((g, i, all) => all.slice(i + 1).filter((x) => x.scoring === g.scoring).length < KEEP);

/** results: la tabla de posiciones, [{ player, total, cup o wins }]; de a dos, con los puntos del equipo en cada uno. mate: el puesto de la pareja de la persona, o null. */
export function addGame(history, { players, rounds, scoring }, results, mate = null) {
  const seats = players.map((_, i) => i).filter((i) => i !== mate), of = (i) => results.find((x) => x.player === i);
  return cleanHistory([...history, {
    you: of(0).total, rounds: rounds?.length, scoring, cups: seats.map((i) => of(i).cup ?? of(i).wins),
    rivals: seats.slice(1).map((i) => ({ id: players[i].character, total: of(i).total })), ...(mate !== null && { mate: players[mate].character }),
  }]);
}

/** won y lostTo (los ids de quienes le ganaron) exigen que no haya empate en el primer lugar. close: qué tan cerca quedó del primero. size: cuántos competían; de a dos son dos. */
export function readGame({ you, rivals, cups, scoring, mate = null }) {
  const row = (ids, total, i) => ({ ids, me: !i, total, cup: cups?.[i] ?? null });
  const table = rank([row([], you, 0), ...(mate ? [row(rivals.map((r) => r.id), rivals[0].total, 1)] : rivals.map((r, i) => row([r.id], r.total, i + 1)))]);
  const [first, next] = table, mine = table.find((x) => x.me), alone = next.place > 1;
  return {
    won: alone && first.me,
    lostTo: alone ? first.ids : [],
    place: mine.place,
    size: table.length,
    close: cups ? first.cup - mine.cup <= 1 : mine.total - first.total <= 40,
    scoring, mate,
    has: (id) => rivals.some((r) => r.id === id),
  };
}
