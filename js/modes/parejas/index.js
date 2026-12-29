// Parejas: la persona y una CPU contra otras dos, sin conexión. Se juega con las reglas de siempre y se cuenta de a dos (js/pairs).
// Hasta la 1.71 este lugar era el de la Copa, cada uno por su cuenta: de ahí vienen sus personajes, sus estrellas y su clave, `torneo`. La que haya quedado a medias se puede terminar.
import { PAIRS } from '../../engine/names.js';
import { TableController } from '../../table/table.js';
import { tallyOf } from '../../engine/scoring.js';
import { isVisitor } from '../../people/characters.js';
import { MATE_AT } from '../../save/setups.js';
import { TEAM_ABOUT, mateOf, sidesOf } from '../../pairs/teams.js';
import { TESSA_ID } from '../../tessa/index.js';
import { KEPT } from '../../week/calendar.js';
import { askLeave } from '../../week/ui/leave.js';
import { newGame, playGame, resumeGame, sameAgain } from '../game.js';
import { PairsTable } from './table.js';

const ID = PAIRS, MATE = mateOf(0);
export const withTessa = (state) => state?.scoring === ID && state.players?.[MATE]?.character === TESSA_ID;

/** Una partida nueva. Si hoy se eligió a Tessa, juega ella en vez de la pareja de siempre. */
function start(desk) {
  if (!desk.visit.seated) return newGame(desk);
  desk.visit.played();
  return newGame(desk, desk.settings.cast.with(MATE_AT, TESSA_ID));
}
/** La revancha, con los mismos. */
function again(desk, game) {
  if (withTessa(game.state)) desk.visit.played();
  return sameAgain(game);
}
/** Quiénes quedan elegidos para la próxima: los de esta partida. Tessa no, que está de visita: sigue la pareja que había, si no está ahora al frente. */
function castOf(desk, others) {
  const cast = others.map((p) => p.character), usual = desk.settings.modes[ID].cast[MATE_AT];
  return isVisitor(cast[MATE_AT], ID) ? cast.with(MATE_AT, cast.includes(usual) ? null : usual) : cast;
}

function open(desk, game, ui) {
  const { state } = game, others = state.players.slice(1), late = () => desk.visit.over;
  desk.wear({ cast: castOf(desk, others), level: others[0].level, tally: tallyOf(state) });
  playGame(desk, PairsTable, game, {
    ui, mark: { pairs: true },
    // Con Tessa es el evento del sábado: se acaba con su visita.
    ...(withTessa(state) && { kept: KEPT, late, mayExit: () => !late() || askLeave('esta partida se acaba y Tessa se despide') }),
    award: (down) => {
      const sides = sidesOf(state), of = (player) => sides.find((x) => x.players.includes(player)), seats = state.players.map((_, player) => ({ ...of(player), player }));
      return { said: desk.ended(state, seats, { mate: MATE, own: { down } }), stars: desk.trophies.win(ID, state, seats.map((x) => x.place)) }; // la pareja queda en el mismo lugar que la persona, así que las estrellas son de los rivales
    },
    again: () => open(desk, again(desk, game)),
  });
}

/** Una Copa de antes, en su mesa de siempre. La revancha ya es de a dos. */
function openOld(desk, game, ui) {
  desk.wear({ level: game.state.players[1].level });
  playGame(desk, TableController, game, {
    ui,
    award: () => ({ said: desk.ended(game.state, game.ranking), stars: desk.trophies.win(ID, game.state, game.places) }),
    again: () => parejas.begin(desk),
  });
}

export const parejas = {
  ask: { title: 'Nueva partida de a dos', going: 'la partida que tienes', about: TEAM_ABOUT },
  begin: (desk) => open(desk, start(desk)),
  resume: (desk, saved) => resumeGame(desk, saved, () => (saved.pairs ? open : openOld)(desk, saved.game, saved.ui)),
};
