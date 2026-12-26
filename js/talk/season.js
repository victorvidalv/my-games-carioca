// Lo que los rivales saben del tour mientras se juega una fecha: los puntos con que llegó cada uno y lo que pasaría si la partida terminara como va.
import { DATES, ME, POINTS, dateOf, rivalsOf, standings } from '../engine/league.js';
import { ranking } from '../engine/scoring.js';

/** Con qué llegan a la mesa los tres, en el orden de la mesa: { last: es la última fecha, seats: [{ points, top: va primero, run: fechas seguidas que viene ganando }] }. */
export function seasonOf(l) {
  const table = standings(l), alone = dateOf(l) > 0 && table[0].place < table[1].place;
  return {
    last: dateOf(l) === DATES - 1,
    seats: [ME, ...rivalsOf(l)].map((id) => { const r = table.find((x) => x.id === id), lost = r.form.findLastIndex((p) => p > 1); return { points: r.points, top: alone && r === table[0], run: r.form.length - 1 - lost }; }),
  };
}

/**
 * Los hechos para las escenas, vistos por quien habla, al empezar una ronda que no es la primera.
 * race: cómo quedaría con la persona si la partida terminara así: 'passYou' la pasa · 'youPass' lo pasa · 'even' iguales · 'behind' y 'ahead' a un punto.
 * top: quién va primero en el tour, 'me' o 'you', y cómo le va hoy en topNow (su lugar en la partida). fechas: las seguidas que lleva la persona, si hoy también va ganando.
 */
export function seasonFacts({ last, seats }, s, seat) {
  const table = ranking(s.scores, s.players.length, s.scoring), now = (p) => table.find((x) => x.player === p).place, then = (p) => seats[p].points + POINTS[now(p) - 1];
  const was = seats[seat].points - seats[0].points, gap = then(seat) - then(0), top = seats[seat].top ? 'me' : seats[0].top ? 'you' : undefined;
  return {
    lastDate: last, race: was <= 0 && gap > 0 ? 'passYou' : was >= 0 && gap < 0 ? 'youPass' : gap === 0 ? 'even' : gap === -1 ? 'behind' : gap === 1 ? 'ahead' : undefined,
    top, topNow: top && now(top === 'me' ? seat : 0), fechas: now(0) === 1 && table[1].place > 1 ? seats[0].run : 0,
  };
}
