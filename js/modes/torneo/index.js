// Torneo: duelos de a dos hasta la final (run.js). Aquí se le da lo que necesita de la app.
import { newSeed } from '../../engine/rng.js';
import { tournamentTally } from '../../engine/scoring.js';
import { createTournament } from '../../engine/tournament.js';
import { poolOf } from '../../rewards/guests.js';
import { showDebut } from '../../ui/guests.js';
import { loadMet, saveMet } from '../../save/storage.js';
import { TournamentRun } from './run.js';
import { MODE } from './save.js';

function open(desk, { tournament, game, ui }) {
  const { level } = tournament, tally = tournamentTally(tournament), me = desk.me();
  desk.wear({ level, tally });
  if (game) Object.assign(game.state.players[0], me); // pudo cambiarlos desde el inicio
  desk.show(new TournamentRun(desk.root, tournament, me, {
    save: desk.save,
    duel: (duel) => desk.ended(duel.state, duel.ranking),
    meet: (id) => saveMet([id, ...loadMet().filter((x) => x !== id)]),
    stake: () => desk.trophies.atStake(level, tally),
    over: () => desk.trophies.played(MODE),
    debut: (id) => { if (desk.trophies.debut(id, MODE)) showDebut(id, MODE); },
    reach: (n, final) => desk.trophies.duels(level, n, final),
    tessa: () => desk.company.wear,
    farewell: (how) => desk.company.farewell(how),
    celebrate: desk.celebrate,
    exit: (saved) => desk.exit(saved && 'Torneo guardado'),
    again: async () => { await desk.clear(); torneo.begin(desk); },
  }), game, ui);
}

export const torneo = {
  ask: { title: 'Nuevo torneo', going: 'el torneo que tienes' },
  begin(desk) {
    // Los recién abiertos llegan de a uno por torneo, y los demás esperan su turno.
    const { level, tally } = desk.settings, { ids, debuts: [debut, ...later] } = poolOf(MODE, desk.trophies.guests);
    open(desk, { tournament: { was: desk.trophies.reach[level], ...createTournament({ ids: ids.filter((id) => !later.includes(id)), level, tally, met: loadMet(), debut, seed: newSeed() }) } }); // was: hasta dónde había llegado en ese nivel
  },
  resume: open,
};
