// Lo que está más cerca de abrirse, para que siempre haya una meta a la vista: la próxima canción, el próximo personaje, el próximo mazo y la medalla que va más avanzada.
import { DECKS } from './decks.js';
import { APART } from '../people/skins.js';
import { countStars } from './stars.js';
import { modeName, nextIn, ROAD } from './unlocks.js';

const missing = (n, one, many) => (n === 1 ? `Falta 1 ${one}` : `Faltan ${n} ${many}`);

/** [{ kind: 'song' | 'rival' | 'deck' | 'medal', title, note, part: qué parte se lleva, si se sabe, y mode, deck o challenge, según de qué se trate }] */
export function nextUp({ trophies, nextSong, songPart, challenges }) {
  const { stars, kept, total } = trophies, out = [];
  if (nextSong) out.push({ kind: 'song', title: 'Otra canción', note: nextSong === 1 ? 'Termina 1 partida' : `Termina ${nextSong} partidas`, part: songPart });
  const modes = Object.keys(ROAD).filter((mode) => !APART.includes(mode) || countStars(stars[mode])); // Online se propone sólo a quien ya lo juega
  const [rival] = modes.map((mode) => ({ mode, left: nextIn(mode, stars[mode], kept) })).filter((x) => x.left).sort((a, b) => a.left - b.left);
  if (rival) out.push({ kind: 'rival', mode: rival.mode, title: 'Otro personaje', note: `${missing(rival.left, 'estrella', 'estrellas')} en ${modeName(rival.mode)}` });
  const deck = DECKS.find((d) => !kept.mazos.includes(d.id));
  if (deck) out.push({ kind: 'deck', deck: deck.id, title: `Mazo ${deck.name}`, note: missing(deck.stars - total, 'estrella', 'estrellas'), part: total / deck.stars });
  const [medal] = challenges.filter((c) => !c.done).sort((a, b) => b.have / b.goal - a.have / a.goal);
  if (medal) out.push({ kind: 'medal', challenge: medal, title: medal.name, note: `${medal.have} de ${medal.goal}`, part: medal.have / medal.goal });
  return out;
}
