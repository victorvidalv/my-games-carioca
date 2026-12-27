// Parejas: la persona y una CPU contra otras dos, sin conexión. Se juega con las reglas de siempre y se cuenta de a dos (js/pairs).
// Hasta la 1.71 este lugar era el de la Copa, cada uno por su cuenta: de ahí vienen sus personajes, sus estrellas y su clave, `torneo`. La que haya quedado a medias se puede terminar.
import { TableController } from '../../app/table.js';
import { tallyOf } from '../../engine/scoring.js';
import { TEAM_ABOUT, mateOf, sidesOf } from '../../pairs/teams.js';
import { newGame, playGame, resumeGame, sameAgain } from '../game.js';
import { PairsTable } from './table.js';

const ID = 'torneo', MATE = mateOf(0);

function open(desk, game, ui) {
  const { state } = game, others = state.players.slice(1);
  desk.wear({ cast: others.map((p) => p.character), level: others[0].level, tally: tallyOf(state) });
  playGame(desk, PairsTable, game, {
    ui, mark: { pairs: true },
    award: () => {
      const sides = sidesOf(state), of = (player) => sides.find((x) => x.players.includes(player)), seats = state.players.map((_, player) => ({ ...of(player), player }));
      desk.ended(state, seats, MATE);
      return desk.trophies.win(ID, state, seats.map((x) => x.place)); // la pareja queda en el mismo lugar que la persona, así que las estrellas son de los rivales
    },
    again: () => open(desk, sameAgain(game)),
  });
}

/** Una Copa de antes, en su mesa de siempre. La revancha ya es de a dos. */
function openOld(desk, game, ui) {
  desk.wear({ level: game.state.players[1].level });
  playGame(desk, TableController, game, {
    ui,
    award: () => { desk.ended(game.state, game.ranking); return desk.trophies.win(ID, game.state, game.places); },
    again: () => parejas.begin(desk),
  });
}

export const parejas = {
  ask: { title: 'Nueva partida de a dos', going: 'la partida que tienes', about: TEAM_ABOUT },
  begin: (desk) => open(desk, newGame(desk)),
  resume: (desk, saved) => resumeGame(desk, saved, () => (saved.pairs ? open : openOld)(desk, saved.game, saved.ui)),
};
