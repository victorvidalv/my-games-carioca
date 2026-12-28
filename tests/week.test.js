// La semana de eventos (js/week): qué toca cada día, a la hora de Chile.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clockAt, eventAt, nextEvent, WEEK } from '../js/week/calendar.js';

const chile = (day, hour, minute = 0) => Date.UTC(2027, 0, day, hour + 3, minute); // en enero, Chile va tres horas atrás

test('un evento el lunes, el miércoles, el jueves y el fin de semana; martes y viernes son de las cartas', () => {
  const week = Array.from({ length: 7 }, (_, i) => eventAt(chile(4 + i, 12))?.id ?? null); // el 4 de enero de 2027 es lunes
  assert.deepEqual(week, ['ruleta', null, 'llamada', 'trios', null, 'visita', 'gran']);
  assert.equal(new Set(Object.values(WEEK)).size, Object.keys(WEEK).length, 'nunca dos el mismo día');
});

test('el día termina a las 6 de la mañana: quien juega de madrugada sigue en el mismo evento', () => {
  assert.equal(eventAt(chile(4, 5, 59)).id, 'gran', 'para quien no se ha acostado, todavía es domingo');
  assert.equal(eventAt(chile(4, 6)).id, 'ruleta');
  assert.deepEqual(eventAt(chile(5, 2)), eventAt(chile(4, 20)));
  assert.equal(eventAt(chile(5, 6)), null);
});

test('cuál viene y cuánto falta', () => {
  const next = (day, hour = 12) => { const { id, days } = nextEvent(chile(day, hour)); return [id, days]; };
  assert.deepEqual([4, 5, 6, 7, 8, 9, 10].map((d) => next(d)), [['llamada', 2], ['llamada', 1], ['trios', 1], ['visita', 2], ['visita', 1], ['gran', 1], ['ruleta', 1]]);
  assert.deepEqual(next(5, 3), ['llamada', 2], 'de madrugada todavía es lunes');
});

test('la hora es la de Chile, con su cambio de horario', () => {
  assert.equal(clockAt(Date.UTC(2027, 0, 4, 11)).hour, 8);
  assert.equal(clockAt(Date.UTC(2027, 6, 5, 12)).hour, 8);
});
