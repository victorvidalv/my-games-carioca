// Individual: cada uno por su cuenta, contra uno, dos o tres rivales, en Clásica o en Moderna. Es la mesa de siempre (js/table/table.js), sin nada propio.
import { INDIVIDUAL } from '../../engine/names.js';
import { TableController } from '../../table/table.js';
import { seatCast } from '../../people/characters.js';
import { tallyOf } from '../../engine/scoring.js';
import { newGame, playGame, resumeGame, sameAgain } from '../game.js';

const ID = INDIVIDUAL;

function open(desk, game, ui) {
  const rivals = game.state.players.slice(1);
  desk.wear({ cast: seatCast(desk.settings.modes[ID].cast, rivals.map((p) => p.character)), level: rivals[0].level, tally: tallyOf(game.state) });
  playGame(desk, TableController, game, {
    ui,
    award: (down) => ({ said: desk.ended(game.state, game.ranking, { own: { down } }), stars: desk.trophies.win(ID, game.state, game.places) }),
    again: () => open(desk, sameAgain(game)),
  });
}

export const individual = {
  ask: { title: 'Nueva partida', going: 'la partida que tienes' },
  begin: (desk) => open(desk, newGame(desk)),
  resume: (desk, saved) => resumeGame(desk, saved, () => open(desk, saved.game, saved.ui)),
};
