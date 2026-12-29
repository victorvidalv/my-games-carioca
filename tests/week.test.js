// La semana de eventos (js/week): qué toca cada día, a la hora de Chile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clockAt, eventAt, inHours, isEarly, nextEvent, openOn, WEEK } from '../js/week/calendar.js';

const chile = (day, hour, minute = 0) => Date.UTC(2027, 0, day, hour + 3, minute); // en enero, Chile va tres horas atrás

test('un evento el lunes, el miércoles, el jueves y el fin de semana; martes y viernes son de las cartas', () => {
  const week = Array.from({ length: 7 }, (_, i) => eventAt(chile(4 + i, 12))?.id ?? null); // el 4 de enero de 2027 es lunes
  assert.deepEqual(week, ['ruleta', null, 'llamada', 'trios', null, 'visita', 'gran']);
  assert.equal(new Set(Object.values(WEEK)).size, Object.keys(WEEK).length, 'nunca dos el mismo día');
});

test('un evento está abierto de 8:00 a 23:00 de su día, y ni un minuto más', () => {
  const { id, day } = eventAt(chile(4, 12));
  assert.equal(id, 'ruleta');
  assert.deepEqual([[4, 0], [4, 7, 59], [4, 8], [4, 22, 59], [4, 23], [4, 23, 59], [5, 0], [5, 12], [11, 12]].map((x) => openOn(day, chile(...x))), [false, false, true, true, false, false, false, false, false]);
  assert.deepEqual([[4, 0], [4, 7, 59], [4, 8]].map((x) => isEarly(chile(...x))), [true, true, false]);
  assert.deepEqual([[4, 0, 30], [4, 23, 30], [5, 0, 30]].map((x) => eventAt(chile(...x))?.id ?? null), ['ruleta', 'ruleta', null], 'el día cambia a medianoche');
});

test('cuál viene y cuánto falta', () => {
  const next = (day, hour = 12) => { const { id, days } = nextEvent(chile(day, hour)); return [id, days]; };
  assert.deepEqual([4, 5, 6, 7, 8, 9, 10].map((d) => next(d)), [['llamada', 2], ['llamada', 1], ['trios', 1], ['visita', 2], ['visita', 1], ['gran', 1], ['ruleta', 1]]);
  assert.deepEqual([next(4, 23), next(5, 0)], [['llamada', 2], ['llamada', 1]]);
});

test('la hora es la de Chile, con su cambio de horario', () => {
  assert.equal(clockAt(Date.UTC(2027, 0, 4, 11)).hour, 8);
  assert.equal(clockAt(Date.UTC(2027, 6, 5, 12)).hour, 8);
  // La noche del 3 de abril de 2027 el reloj vuelve de las 24:00 a las 23:00: esa hora repetida ya está cerrada. La del 4 de septiembre salta de las 24:00 a la 1:00.
  assert.deepEqual([[3, 4, 1, 59], [3, 4, 2], [3, 4, 3, 30], [3, 4, 11, 59], [3, 4, 12]].map(([m, d, h, min = 0]) => inHours(Date.UTC(2027, m, d, h, min))), [true, false, false, false, true]);
  assert.deepEqual([[8, 5, 2, 59], [8, 5, 3], [8, 5, 10, 59], [8, 5, 11]].map(([m, d, h, min = 0]) => inHours(Date.UTC(2027, m, d, h, min))), [true, false, false, true]);
});
