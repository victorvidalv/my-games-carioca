// Qué hora y qué día valen para cada comentario del reloj, escrito aparte del motor. c.when: la hora del aparato.
const hours = (from, to) => (s, x, e, c) => c.when.getHours() >= from && c.when.getHours() < to;
const day = (n) => (s, x, e, c) => c.when.getDay() === n && c.when.getHours() >= 6;
export const CLOCK = { timeLate: hours(0, 6), timeMorning: hours(6, 12), timeAfternoon: hours(12, 20), timeNight: hours(20, 24), daySunday: day(0), dayMonday: day(1), dayTuesday: day(2), dayWednesday: day(3), dayThursday: day(4), dayFriday: day(5), daySaturday: day(6) };
