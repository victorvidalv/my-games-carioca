// Cómo se dice el marcador de un duelo en cada formato: en Moderna son las rondas de cada uno; en Clásica, sus puntos, y gana el menor.
import { CLASSIC } from '../../engine/names.js';
import { tournamentTally } from '../../engine/scoring.js';
import { count, versus } from '../../ui/points.js';

export const isClassic = (tournament) => tournamentTally(tournament) === CLASSIC;
/** Lo que sigue a «Le ganaste a Ana» o a «Ana te ganó», con lo del ganador primero. */
export const beat = (tournament, [winner, loser]) => (!isClassic(tournament) ? ` ${versus(winner, loser)}` : winner === loser ? ` por más rondas ganadas, tras empatar a ${count(winner)}` : `, ${count(winner)} contra ${loser}`);
