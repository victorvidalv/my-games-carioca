// Qué suena después. Se reparte como un mazo: el grupo se baraja, cada tema sale una vez y sólo al
// agotarse se vuelve a barajar. El grupo son todos los temas o, si se elige, un estilo.
// Todo va en los ajustes: `music`, el tema actual; `queue`, qué sigue al terminar ('todos', 'estilo' o
// 'tema', el mismo), y `round`: { left: lo que falta por oír en cada grupo, past: lo ya oído }.
// `open` son los temas que ya se abrieron (app/songbook.js): sólo esos se barajan. Sin él, todos.
// Aquí nada se modifica: cada función devuelve lo que cambia en los ajustes, o null si no hay a qué pasar.
import { shuffle } from '../engine/rng.js';
import { STYLES, THEMES, getTheme } from './songs.js';

export const QUEUES = ['todos', 'estilo', 'tema'];
const ALL = 'todos', PAST = THEMES.length;
const isOpen = ({ open }, id) => !!getTheme(id) && (!open || open.includes(id));
const songsOf = (s, group) => THEMES.filter((t) => (group === ALL || t.style === group) && isOpen(s, t.id)).map((t) => t.id);
const groupOf = ({ music, queue }) => (queue === 'estilo' && getTheme(music)?.style) || ALL;

/** Baraja un grupo. Lo último que se oyó no abre la vuelta nueva: se reserva el último cuarto de la lista. */
function deal(s, group, heard, random) {
  const songs = songsOf(s, group), few = Math.floor(songs.length / 4);
  const recent = heard.filter((id) => songs.includes(id)).slice(-few);
  const fresh = shuffle(songs.filter((id) => !recent.includes(id)), random);
  return [...fresh.slice(0, few), ...shuffle([...fresh.slice(few), ...new Set(recent)], random)];
}

const heardBy = ({ music, round }) => [...round?.past ?? [], music].filter(getTheme);
/** Lo que falta de un grupo. Si recién se elige, parte una vuelta que cuenta el tema que está sonando. */
const leftOf = (s, group, random) => s.round?.left[group] ?? deal(s, group, heardBy(s), random).filter((id) => id !== s.music);

/** Pone un tema: sale de todos los grupos en que faltaba, y el grupo que se agota se baraja de nuevo. */
function put(s, id, past, random) {
  const heard = [...past, id], groups = new Set([...Object.keys(s.round?.left ?? {}), groupOf(s)]);
  const left = Object.fromEntries([...groups].map((group) => {
    const rest = leftOf(s, group, random).filter((x) => x !== id);
    return [group, rest.length ? rest : deal(s, group, heard, random)];
  }));
  return { music: id, at: 0, round: { left, past: past.slice(-PAST) } };
}

export const choose = (s, id, random = Math.random) => put(s, id, heardBy(s), random);

/** El siguiente. can: qué temas se pueden tocar; sin internet, sólo los guardados. Los que no, siguen pendientes. */
export function forward(s, { can = () => true, random = Math.random } = {}) {
  const ok = (id) => id !== s.music && can(id), group = groupOf(s);
  // Si faltan descargas, barajar una vez los disponibles y conservar esa
  // vuelta junto a los pendientes. Al recuperar la red tienen prioridad.
  for (const key of new Set([group, ALL])) {
    const pending = leftOf(s, key, random);
    const ready = pending.find(ok);
    if (ready) return choose(s, ready, random);
    const available = deal(s, key, heardBy(s), random).filter(can);
    const id = available.find(ok);
    if (!id) continue;
    const patch = choose(s, id, random);
    patch.round.left[key] = [...new Set([...pending, ...available])].filter(x => x !== id);
    return patch;
  }
  return null;
}

/** El anterior que sonó. El actual queda primero en la fila, para volver a él. */
export function back(s, random = Math.random) {
  const past = s.round?.past ?? [], id = past.at(-1);
  if (!id) return null;
  const patch = put(s, id, past.slice(0, -1), random), { left } = patch.round;
  for (const group of Object.keys(left)) if (songsOf(s, group).includes(s.music)) left[group] = [s.music, ...left[group].filter((x) => x !== s.music)];
  return patch;
}

/** Los temas que se abren, o los que trae una versión nueva, entran a las vueltas que ya iban a medias, sin esperar a que terminen. `known`: los que había la última vez. */
function addNew(s, random) {
  const { left, past } = s.round, known = Array.isArray(s.known) ? s.known : [...Object.values(left).flat(), ...past, s.music];
  for (const group of Object.keys(left)) {
    const added = songsOf(s, group).filter((id) => id !== s.music && !known.includes(id));
    if (added.length) left[group] = shuffle([...left[group], ...added], random);
  }
  s.known = songsOf(s, ALL);
}

/** Se abrieron temas: lo que cambia para que entren a la vuelta que va. */
export function openMore(s, open, random = Math.random) {
  const next = { ...s, open, round: { ...s.round, left: { ...s.round.left } } };
  addNew(next, random);
  return { open, known: next.known, round: next.round };
}

/** Al abrir: revisa lo guardado y, si no hay un tema, sortea el primero. */
export function cleanMusic(s, random = Math.random) {
  // Hasta la 1.30 se partía dentro de un estilo sin haberlo elegido: ahora, si no se pide otra cosa, suenan todos.
  // Si retiramos el tema guardado, mantener el estilo elegido y volver a 0.
  if (s.queue === 'estilo' && s.round && !getTheme(s.music)) {
    const replacement = { carta: 'domingo', nieve: 'semilla', abrazo: 'ronda', promesa: 'dalia', vals: 'parasol',
      orilla: 'trebol', lucero: 'girasol', medianoche: 'paseo', penumbra: 'mantel', copa: 'miel', rio: 'rueda', ambar: 'suerte' };
    if (Object.hasOwn(replacement, s.music)) {
      s.music = replacement[s.music];
      s.at = 0;
    }
  }
  const old = !s.round && s.queue === 'estilo';
  if (old || !QUEUES.includes(s.queue)) s.queue = ALL;
  if (!isOpen(s, s.music)) s.music = null; // hasta la 1.74 estaban todos abiertos
  const known = (list) => [...new Set(Array.isArray(list) ? list.filter((id) => isOpen(s, id)) : [])];
  const left = Object.entries(s.round?.left ?? {}).filter(([group]) => group === ALL || Object.hasOwn(STYLES, group))
    .map(([group, list]) => [group, known(list).filter((id) => songsOf(s, group).includes(id))]).filter(([, list]) => list.length);
  s.round = { left: Object.fromEntries(left), past: Array.isArray(s.round?.past) ? s.round.past.filter((id) => isOpen(s, id)) : [] };
  addNew(s, random);
  s.at = Number.isFinite(s.at) ? s.at : 0;
  if (old || !getTheme(s.music)) Object.assign(s, forward(s, { random }));
}
