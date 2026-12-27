// Individual: cada uno por su cuenta, contra uno, dos o tres rivales, por puntos o por copas. Es la mesa de siempre (js/app/table.js), sin nada propio.
import { TableController } from '../../app/table.js';
import { seatCast } from '../../app/characters.js';
import { tallyOf } from '../../engine/scoring.js';
import { newGame, playGame, resumeGame, sameAgain } from '../game.js';

const ID = 'clasica';

function open(desk, game, ui) {
  const rivals = game.state.players.slice(1);
  desk.wear({ cast: seatCast(desk.settings.modes[ID].cast, rivals.map((p) => p.character)), level: rivals[0].level, tally: tallyOf(game.state) });
  playGame(desk, TableController, game, {
    ui,
    award: () => { desk.ended(game.state, game.ranking); return desk.trophies.win(ID, game.state, game.places); },
    again: () => open(desk, sameAgain(game)),
  });
}

export const individual = {
  ask: { title: 'Nueva partida', going: 'la partida que tienes', tally: true },
  begin: (desk) => open(desk, newGame(desk)),
  resume: (desk, saved) => resumeGame(desk, saved, () => open(desk, saved.game, saved.ui)),
};
