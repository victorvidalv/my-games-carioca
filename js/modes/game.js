// Una partida completa en la mesa, de la primera ronda al podio y la revancha. Es lo que Individual y Parejas tienen en común, y lo que queda para las partidas de antes.
import { Game } from '../engine/game.js';
import { newSeed } from '../engine/rng.js';
import { GAME_ROUNDS } from '../engine/rules.js';
import { CHARACTERS, getCharacter, nameRivals } from '../people/characters.js';

/** Una partida nueva con lo elegido en los ajustes: la persona y, en orden de turno, los puestos ocupados. cast: quiénes, si no son los de los ajustes. */
export function newGame(desk, cast = desk.settings.cast) {
  const { level, tally, scoring } = desk.settings;
  return Game.create({
    players: [{ ...desk.me(), cpu: false }, ...cast.filter(Boolean).map((id) => ({ name: getCharacter(id, scoring).name, cpu: true, level, character: id }))],
    rounds: [...GAME_ROUNDS], scoring, tally, seed: newSeed(),
  });
}
/** Otra con los mismos en los mismos puestos. */
export const sameAgain = ({ state: { players, scoring, tally } }) => Game.create({ players: players.map((p) => ({ ...p })), rounds: [...GAME_ROUNDS], scoring, tally, seed: newSeed() });

/** Pone la mesa. Table: la de ese modo. mark: lo que se guarda junto a la partida. award(downs): anota cómo terminó y devuelve lo que ganó (onFinish, table.js). again(): la revancha. tessa: si se asoma. kept: qué se dice al dejarla a medias. late(): si es de un evento y ya cerró; entonces no hay revancha ni queda guardada. mayExit(): pregunta antes de salir, si hace falta. */
export function playGame(desk, Table, game, { ui, tessa = false, mark = {}, award, again, kept = 'Partida guardada', late = () => false, mayExit }) {
  desk.show(new Table(desk.root, game, {
    ui, tessa, late, mayExit,
    onSave: (data) => desk.save(data && { ...data, ...mark }),
    onFinish: award,
    onExit: (saved) => desk.exit(saved && !late() && kept),
    onRematch: async () => { if (late()) return desk.exit(); await desk.clear(); again(); },
  }));
}

/** Sigue una guardada: la persona pudo cambiar su nombre o su avatar desde el inicio, y los personajes llevan los nombres de hoy. Si no se puede abrir, se descarta. */
export function resumeGame(desk, { game }, open) {
  try {
    // Partidas guardadas antes de que hubiera personajes: se les asigna uno a cada rival.
    game.state.players.filter((p) => p.cpu).forEach((p, i) => { p.character ||= CHARACTERS[i].id; });
    nameRivals(game.state);
    Object.assign(game.state.players[0], desk.me());
    open();
  } catch (error) {
    console.error(error);
    desk.save(null);
    desk.exit();
  }
}
