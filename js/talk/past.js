// Lo que los rivales saben de antes de sentarse: las últimas partidas de este modo (history.js), la hora y el día.
// Devuelve hechos que las escenas usan igual que los de la partida, vistos por quien habla.
import { INDIVIDUAL } from '../engine/names.js';
import { readGame } from '../save/history.js';
import { getCharacter } from '../people/characters.js';
import { scoringOf } from '../engine/scoring.js';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** De madrugada no se nombra el día: para quien juega sigue siendo «anoche». */
export function clock(when) {
  if (!when) return {};
  const hour = when.getHours();
  if (hour < 6) return { hour: 'late' };
  return { hour: hour < 12 ? 'morning' : hour < 20 ? 'afternoon' : 'night', day: DAYS[when.getDay()] };
}

/**
 * Qué recuerda ese personaje. met: cómo le fue a la persona la última vez que se enfrentaron ('beatMe' | 'lostToMe'). wasMate o wasFoe: si la última vez fueron pareja o rivales.
 * last: cómo le fue en la partida anterior si él estuvo ('close' | 'low'); heard: si no estuvo y se lo contaron ('won' | 'lost').
 * run: 'streak' si viene ganando seguido, 'drought' si hace tres que no gana. sum: sus puntos de la última, por haberlos visto ('seen') u oído ('told').
 */
export function recall(history, id, s) {
  const mode = scoringOf(s.scoring), saved = history.filter((g) => scoringOf(g.scoring) === mode);
  if (!saved.length) return {};
  const games = saved.map(readGame), last = games.at(-1), was = (g) => g.has(id) || g.mate === id, there = was(last), before = games.findLast(was), name = (x) => getCharacter(x, mode).name, out = {};
  if (before) out[before.mate === id ? 'wasMate' : 'wasFoe'] = true;
  if (out.wasFoe && before.won) out.met = 'beatMe';
  if (out.wasFoe && before.lostTo.includes(id)) out.met = 'lostToMe';
  if (there && last.size > 2) out.last = last.place === 2 && last.close ? 'close' : last.place === last.size ? 'low' : undefined;
  if (!there && last.won) {
    const names = saved.at(-1).rivals.map((r) => name(r.id));
    Object.assign(out, { heard: 'won', quien: names[0], dos: names.length > 1 ? `${names[0]} y ${names[1]}` : null });
  }
  if (!there && last.lostTo.length) Object.assign(out, { heard: 'lost', quien: name(last.lostTo[0]) });
  if (games.length > 1 && games.slice(-2).every((g) => g.won)) out.run = 'streak';
  if (games.length === 3 && games.every((g) => g.place > 1)) out.run = 'drought';
  // El puntaje sólo se compara entre partidas clásicas del mismo largo: en los otros modos importa otra cuenta.
  const { you, cups, rounds } = saved.at(-1);
  if (you > 1 && !cups && mode === INDIVIDUAL && rounds === s.rounds.length) Object.assign(out, { sum: there ? 'seen' : 'told', puntos: you });
  return out;
}
