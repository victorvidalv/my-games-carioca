// Cómo se nombra a los equipos y cómo se cuenta el resultado. La persona es siempre el puesto 0, y su compañero el 2.
import { count, signed } from '../../../ui/points.js';

/** «Tú y Ana», o los nombres de los dos. */
export const teamName = (players, side) => side.map((i) => (i === 0 ? 'Tú' : players[i].name)).join(' y ');
export const isOurs = ({ players }) => players.includes(0);

/** Cómo le fue al equipo de la persona. sides: teams.js, sidesOf. */
export function outcome(sides) {
  const tie = sides[1].place === 1, won = tie || isOurs(sides[0]);
  return { won, how: tie ? 'tie' : won ? 'win' : 'lose', tiebreak: !tie && sides[0].cup !== null && sides[0].cup === sides[1].cup };
}

/** Lo que se lee al terminar la partida: { title, line }. */
export function verdict(players, sides) {
  const { how, tiebreak } = outcome(sides), [first, second] = sides, others = teamName(players, sides.find((x) => !isOurs(x)).players), cup = first.cup !== null;
  const gap = first.cup > second.cup ? count(first.cup - second.cup, ' de copa') : count(second.total - first.total);
  const title = how === 'tie' ? '¡Empate!' : how === 'win' ? (cup ? '¡Tu equipo ganó la copa!' : '¡Ganó tu equipo!') : `Ganan ${others}`;
  const line = how === 'tie' ? `Los dos equipos terminan con ${cup ? `${count(first.cup, ' de copa')} y ` : ''}${count(first.total)}`
    : tiebreak ? `Empate a ${signed(first.cup)}. ${how === 'win' ? 'Ganan ustedes' : 'Se la llevan'} por las cartas: ${first.total} contra ${count(second.total)}`
      : how === 'win' ? `Le sacaron ${gap} de ventaja a ${others}` : `Tu equipo quedó a ${gap}`;
  return { title, line };
}
