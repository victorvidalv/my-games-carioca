// Los equipos en la sala, antes de empezar: quién queda con quién. El resto de la sala (../room.js) no cambia.
import { h } from '../../../ui/dom.js';

/** Lo que se dice de cada puntaje al elegirlo. */
export const TEAM_ABOUT = { clasica: 'Gana el equipo que termina con menos puntos', torneo: '+1 por ronda ganada, −1 por cada 100 puntos del equipo' };

/** line: la mesa en orden de turno, partiendo por quien mira (protocol.js). chair(quién) → su silla. */
export const pairs = (line, chair) => [['Tu equipo', 0, 2], ['El otro equipo', 1, 3]].map(([name, a, b]) => h('div.pair-up', {}, h('h3', {}, name), h('div.chairs.two', {}, chair(line[a]), chair(line[b]))));

/** Con quién puede jugar quien abrió la sala: { title, value, options: [{ id, name }] }, o null si todavía no hay a quién elegir. id es lo que pide setup.mate. */
export function mateChoice({ line, seats }) {
  const host = seats.findIndex((x) => x.host), at = line.indexOf(host), value = line[(at + 2) % line.length];
  if (seats.length < 2) return null;
  return {
    title: host === 0 ? 'Con quién juegas' : `Con quién juega ${seats[host].name}`,
    value: typeof value === 'number' ? value : 'cpu',
    options: [...seats.flatMap((x, id) => (id === host ? [] : [{ id, name: id === 0 ? 'Contigo' : x.name }])), { id: 'cpu', name: 'Una CPU' }],
  };
}
