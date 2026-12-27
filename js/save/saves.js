// Lo que queda a medias en cada modo: leerlo y decir en qué va. No conoce la pantalla.
import { Game } from '../engine/game.js';
import { byDuel, byLeague, tournamentTally, TALLIES, tallyOf, tourTally } from '../engine/scoring.js';
import { LEVELS } from '../ai/levels.js';
import { stageOf } from '../engine/tournament.js';
import { readSaved as readTournament, describe as describeTournament } from '../modes/torneo/save.js';
import { readSaved as readLeague, describe as describeLeague, ongoing, tripOf } from '../modes/tour/save.js';
import { inPairs } from './setups.js';

/**
 * Lo guardado de un modo: { game, ui }, y también tournament, league o pairs. null si no hay o no se puede leer.
 * Hay partidas de antes que siguen en su lugar y se terminan como se empezaron: en el tour, una copa invertida (hasta la 1.52), sin league;
 * en Parejas, una partida de cada uno por su cuenta (la Copa, hasta la 1.71), sin pairs.
 */
export function openSave(scoring, data) {
  if (byDuel(scoring)) return readTournament(data);
  if (byLeague(scoring) && data?.league) return readLeague(data);
  try {
    if (!data) return null;
    const game = Game.restore(data.state);
    return { game, ui: data.ui, ...(inPairs(scoring) && data.pairs === true && game.state.players.length === 4 && { pairs: true }) };
  } catch { return null; }
}

/** Con qué nivel y formato se juega algo guardado. */
export const setupIn = ({ league, tournament, game }) => {
  const level = (league ?? tournament)?.level ?? game.state.players.find((p) => p.cpu)?.level;
  return { level: Object.hasOwn(LEVELS, level) ? level : 'normal', tally: league ? tourTally(league) : tournament ? tournamentTally(tournament) : tallyOf(game.state) };
};

const stamp = (text) => { let n = 7; for (const c of text) n = Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0; return n.toString(36); };
/** De qué tour o torneo es una partida, y en qué fecha o fase va, desde 1: { run, step }. {} si no es de ninguno. Sirve para saber hasta dónde se llega (journal.js). */
export function legOf({ league, tournament }) {
  if (league) { const { id, form } = tripOf({ league }); return { run: id, step: form.length + 1 }; }
  return tournament ? { run: stamp(tournament.slots[0].join()), step: stageOf(tournament) + 1 } : {};
}

/** Lo que se dice de algo guardado: { label, faces }, y lines si conviene en dos líneas. null si es un tour que ya terminó. */
export function summary(saved) {
  const { level, tally } = setupIn(saved), how = `${LEVELS[level].name} · ${TALLIES[tally].name}`;
  const told = (how, where, faces) => ({ label: [how, where].join(' · '), lines: [how, where], faces });
  if (saved.tournament) {
    const { where, rival } = describeTournament(saved);
    return told(how, where, [rival]);
  }
  if (saved.league) {
    const now = ongoing(saved);
    return now && told(how, `Fecha\u00a0${now.date}, ${now.city}`, describeLeague(saved).rivals);
  }
  const { scoring, roundIndex, rounds, players } = saved.game.state, alone = inPairs(scoring) && !saved.pairs;
  return told(`${how}${alone ? ' de antes' : ''}`, `Ronda ${roundIndex + 1} de ${rounds.length}`, players.filter((p) => p.cpu));
}
