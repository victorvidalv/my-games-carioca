// Tour mundial: quince fechas con su tabla (run.js). Aquí se le da lo que necesita de la app.
// Hasta la 1.52 este lugar era el de la Copa invertida: la que haya quedado a medias se puede terminar, y después viene un tour.
import { TableController } from '../../table/table.js';
import { newSeed } from '../../engine/rng.js';
import { tourTally } from '../../engine/scoring.js';
import { poolOf } from '../../rewards/guests.js';
import { showDebut } from '../../ui/guests.js';
import { playGame, resumeGame } from '../game.js';
import { LeagueRun } from './run.js';
import { MODE, newLeague } from './save.js';

function open(desk, { league, game, ui, step }) {
  const me = desk.me();
  desk.wear({ level: league.level, tally: tourTally(league) });
  if (game) Object.assign(game.state.players[0], me); // pudo cambiarlos desde el inicio
  desk.show(new LeagueRun(desk.root, league, me, {
    save: desk.save,
    match: (date, down) => desk.ended(date.state, date.ranking, { own: { down } }),
    best: () => desk.trophies.feats.league.best[league.level],
    remember: desk.remember,
    date: (l) => { desk.trophies.played(MODE); return desk.trophies.date(l); },
    debut: async (ids) => { for (const id of ids) if (desk.trophies.debut(id, MODE)) await showDebut(id, MODE); },
    celebrate: desk.celebrate,
    exit: (saved) => desk.exit(saved && 'Tour guardado'),
    again: async (l) => { await desk.clear(); tour.begin(desk, { league: l }); },
  }), game, ui, step);
}

function openOld(desk, game, ui) {
  desk.wear({ level: game.state.players[1].level });
  playGame(desk, TableController, game, {
    ui,
    award: () => ({ said: desk.ended(game.state, game.ranking), stars: desk.trophies.win(MODE, game.state, game.places) }),
    again: () => tour.begin(desk),
  });
}

export const tour = {
  ask: { title: 'Nuevo tour', going: 'el tour que tienes' },
  begin(desk, last) {
    const { level, tally, name } = desk.settings;
    open(desk, { league: newLeague({ level, tally }, last?.league ?? null, newSeed(), name, poolOf(MODE, desk.trophies.guests), desk.album()) });
  },
  resume: (desk, saved) => (saved.league ? open(desk, saved) : resumeGame(desk, saved, () => openOld(desk, saved.game, saved.ui))),
};
