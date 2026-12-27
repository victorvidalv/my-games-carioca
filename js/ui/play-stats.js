// Cuánto juega alguien, en tres cifras: el tiempo, las partidas terminadas y la última vez. Las cuenta rewards/plays.js.
import { h } from './dom.js';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
/** El día: «hoy», «ayer», «26 de dic», «3 de ene de 2026» si fue otro año. */
export function dayOf(at, now = Date.now()) {
  const day = (t) => new Date(t).setHours(0, 0, 0, 0), days = Math.round((day(now) - day(at)) / 86400000), date = new Date(at);
  if (days < 1) return 'hoy';
  if (days < 2) return 'ayer';
  const year = date.getFullYear();
  return `${date.getDate()} de ${MONTHS[date.getMonth()]}${year === new Date(now).getFullYear() ? '' : ` de ${year}`}`;
}
const hour = (at) => { const date = new Date(at); return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`; };
const since = (at, now) => { const day = dayOf(at, now); return `desde ${day === 'hoy' || day === 'ayer' ? day : `el ${day}`}`; };

/** Un rato: «45 min», «3 h 5 min». */
export function spent(ms) {
  const minutes = Math.floor(ms / 60000), hours = Math.floor(minutes / 60);
  return [hours && `${hours} h`, (minutes % 60 || !hours) && `${minutes % 60} min`].filter(Boolean).join(' ');
}

/** { stats: [[nombre, valor]], note }. note dice desde cuándo se cuenta, si se jugó antes de eso. Lo que no viene es de alguien que sigue en una versión que no lo contaba. */
export function readStats({ games, since: from, time, timed, played }, now = Date.now()) {
  const counts = Number.isInteger(games), clocks = Number.isInteger(time), none = 'sin datos';
  const notes = [clocks && timed && ['tiempo', since(timed, now)], counts && from && ['partidas', since(from, now)]].filter(Boolean);
  const same = notes.length === 2 && notes[0][1] === notes[1][1];
  return {
    stats: [['Tiempo jugado', clocks ? spent(time) : none], ['Partidas', counts ? String(games) : none], ['Última vez', played ? `${dayOf(played, now)}, ${hour(played)}` : counts ? 'todavía no' : none]],
    note: !notes.length ? '' : same ? `Se cuenta ${notes[0][1]}` : `Se cuenta: ${notes.map((x) => x.join(' ')).join(' · ')}`,
  };
}

export function playStats(plays) {
  const { stats, note } = readStats(plays);
  return h('div.play-stats', {}, h('dl', {}, stats.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value)))), note && h('small', {}, note));
}
