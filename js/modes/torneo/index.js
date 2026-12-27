// Torneo: duelos de a dos hasta la final (run.js). Aquí se le da lo que necesita de la app.
import { newSeed } from '../../engine/rng.js';
import { cupTally } from '../../engine/scoring.js';
import { createTournament } from '../../engine/tournament.js';
import { rosterOf } from '../../app/characters.js';
import { loadMet, saveMet } from '../../app/storage.js';
import { TournamentRun } from './run.js';
import { MODE } from './save.js';

function open(desk, { tournament, game, ui }) {
  const { level } = tournament, tally = cupTally(tournament), me = desk.me();
  desk.wear({ level, tally });
  if (game) Object.assign(game.state.players[0], me); // pudo cambiarlos desde el inicio
  desk.show(new TournamentRun(desk.root, tournament, me, {
    save: desk.save,
    duel: (duel) => desk.ended(duel.state, duel.ranking),
    meet: (id) => saveMet([id, ...loadMet().filter((x) => x !== id)]),
    stake: () => desk.trophies.atStake(level, tally),
    reach: (n, final) => desk.trophies.duels(level, n, final),
    celebrate: desk.celebrate,
    exit: (saved) => desk.exit(saved && 'Torneo guardado'),
    again: async () => { await desk.clear(); torneo.begin(desk); },
  }), game, ui);
}

export const torneo = {
  ask: { title: 'Nuevo torneo', going: 'el torneo que tienes' },
  begin: (desk) => open(desk, { tournament: createTournament({ ids: rosterOf(MODE), level: desk.settings.level, tally: desk.settings.tally, met: loadMet(), seed: newSeed() }) }),
  resume: open,
};
