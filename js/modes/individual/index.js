// Individual: cada uno por su cuenta, contra uno, dos o tres rivales, en Clásica o en Moderna. Es la mesa de siempre, con Tessa al lado los sábados (js/tessa/ui/peek.js).
import { INDIVIDUAL } from '../../engine/names.js';
import { seatCast } from '../../people/characters.js';
import { tallyOf } from '../../engine/scoring.js';
import { newGame, playGame, resumeGame, sameAgain } from '../game.js';
import { tessaSays } from '../../table/announcer.js';
import { TableController } from '../../table/table.js';
import { withTessa } from '../../tessa/ui/peek.js';

const ID = INDIVIDUAL, IndividualTable = withTessa(TableController, tessaSays);

function open(desk, game, ui) {
  const rivals = game.state.players.slice(1);
  desk.wear({ cast: seatCast(desk.settings.modes[ID].cast, rivals.map((p) => p.character)), level: rivals[0].level, tally: tallyOf(game.state) });
  playGame(desk, IndividualTable, game, {
    ui, tessa: desk.company.wear,
    award: (down) => { const bye = desk.farewell(game.state, game.ranking); const said = desk.ended(game.state, game.ranking, { own: { down } }), stars = desk.trophies.win(ID, game.state, game.places); return { said, stars, tessa: bye(said) }; },
    again: () => open(desk, sameAgain(game)),
  });
}

export const individual = {
  ask: { title: 'Nueva partida', going: 'la partida que tienes' },
  begin: (desk) => open(desk, newGame(desk)),
  resume: (desk, saved) => resumeGame(desk, saved, () => open(desk, saved.game, saved.ui)),
};
