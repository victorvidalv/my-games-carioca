// Quiénes hacen de CPU en la mesa, propuestos por el juego de quien abre la sala.
import { isOpen, ROAD } from '../../rewards/unlocks.js';
import { MODE } from './cast.js';

/**
 * now: los dos de la sala, el que juega siempre y el que se suma si queda otro puesto.
 * Queda quien está abierto y todavía no da su estrella en ese nivel; los demás se cambian por alguien que sí la dé, al azar. Si ya no falta nadie, sólo se cambia a quien no esté abierto.
 */
export function nextRivals(now, { stars, kept, level }, random = Math.random) {
  const open = ROAD[MODE].filter((id) => isOpen(id, MODE, stars, kept)), owes = (id) => !stars[id].includes(level), seats = [...now];
  const pick = (list) => list[Math.floor(random() * list.length)];
  seats.forEach((id, i) => {
    if (open.includes(id) && owes(id)) return;
    const free = open.filter((x) => !seats.includes(x)), better = free.filter(owes);
    if (better.length) seats[i] = pick(better); else if (!open.includes(id)) seats[i] = pick(free);
  });
  return seats;
}
