// Personajes que pueden sentarse a la mesa. Imágenes en img/characters:
//   <id>.webp = busto con fondo transparente · <id>-head.webp = ícono cuadrado
// Estos son los de Individual. En los demás modos cada id es otra persona (skins.js). plays: a qué juega (js/ai/styles.js).
import { INDIVIDUAL } from '../engine/names.js';
import { APART, INVITED, SKINS, VISITORS } from './skins.js';

export const CHARACTERS = [
  { id: 'vincent', name: 'Vincent', color: '#8a5a3c', plays: 'bloquea' },
  { id: 'scarlett', name: 'Scarlett', color: '#2f8a62', plays: 'arriesga' },
  { id: 'winston', name: 'Winston', color: '#5a6aa8', plays: 'espera' },
  { id: 'ruby', name: 'Ruby', color: '#a8476a', plays: 'corre' },
  { id: 'charlie', name: 'Charlie', color: '#a98a55', plays: 'curiosea' },
  { id: 'vivian', name: 'Vivian', color: '#7d78b8', plays: 'calcula' },
  { id: 'damian', name: 'Damian', color: '#c2a05a', plays: 'remata' },
  { id: 'naomi', name: 'Naomi', color: '#b4694a', plays: 'disimula' },
  { id: 'rusty', name: 'Rusty', color: '#4f8f8a', plays: 'aligera' },
  { id: 'morgan', name: 'Morgan', color: '#a98bb0', plays: 'espera' },
  { id: 'marcus', name: 'Marcus', color: '#c98a4b', plays: 'bloquea' },
  { id: 'ginger', name: 'Ginger', color: '#5c93b8', plays: 'remata' },
  { id: 'grace', name: 'Grace', color: '#9c4f5c', plays: 'arriesga' },
  { id: 'audrey', name: 'Audrey', color: '#6f9a76', plays: 'disimula' },
  { id: 'daisy', name: 'Daisy', color: '#cf8a6d', plays: 'improvisa' },
  { id: 'johnny', name: 'Johnny', color: '#5b7fae', plays: 'corre' },
  { id: 'arthur', name: 'Arthur', color: '#7f8f5a', plays: 'calcula' },
  { id: 'oliver', name: 'Oliver', color: '#5f7f9f', plays: 'curiosea' },
];
export const MAX_RIVALS = 3;

const guests = (scoring) => (Object.hasOwn(INVITED, scoring) ? INVITED[scoring] : {});
const visitors = (scoring) => (Object.hasOwn(VISITORS, scoring) ? VISITORS[scoring] : {});
/** ¿Está de visita en ese modo? */
export const isVisitor = (id, scoring) => Object.hasOwn(visitors(scoring), id);
/** Los ids de los que sólo existen en un modo. */
export const guestsOf = (scoring) => Object.keys(guests(scoring));
/** Los ids de quienes pueden tocar en un modo: los 18 de siempre y los que sólo existen ahí. */
export const rosterOf = (scoring) => [...CHARACTERS.map((c) => c.id), ...guestsOf(scoring)];
/** Los ids de aquellos a quienes se les ganan estrellas en un modo: los 18 de siempre, u otros 18 si el modo sólo tiene invitados. */
export const starredIn = (mode) => (APART.includes(mode) ? guestsOf(mode) : CHARACTERS.map((c) => c.id));

/** Los puestos de la mesa: siempre MAX_RIVALS, cada uno con un personaje o null (nadie). Sin repetidos y con al menos un rival. */
export function cleanCast(saved) {
  const seats = Array.from({ length: MAX_RIVALS }, (_, i) => {
    const id = Array.isArray(saved) ? saved[i] : null;
    return CHARACTERS.some((c) => c.id === id) && saved.indexOf(id) === i ? id : null;
  });
  return seats.some(Boolean) ? seats : ['scarlett', 'charlie', null];
}

/** Puestos para los rivales de una partida: si ya eran los elegidos se respeta dónde estaba cada uno. */
export function seatCast(cast, ids) {
  const now = cast.filter(Boolean);
  return now.length === ids.length && now.every((id, i) => id === ids[i]) ? cast : cleanCast(ids);
}

// Avatares para quien juega, en img/players con los mismos dos archivos. No se sientan como rivales.
// El primero es el de quien no ha elegido.
export const AVATARS = [
  { id: 'risa', label: 'Risa', color: '#9b7fd0' },
  { id: 'chaleco', label: 'Chaleco negro', color: '#4fa3a5' },
  { id: 'paja', label: 'Sombrero de paja', color: '#dd6a55' },
  { id: 'barba', label: 'Pelado con barba', color: '#5f86b0' },
  { id: 'guino', label: 'Guiño', color: '#cda032' },
  { id: 'jockey', label: 'Jockey azul', color: '#4f9a86' },
  { id: 'canoso', label: 'Canoso', color: '#8a6fa0' },
  { id: 'afro', label: 'Pelo afro', color: '#b9822f' },
  { id: 'colorin', label: 'Barba colorina', color: '#5f9466' },
  { id: 'rubia', label: 'Rubia con pañuelo', color: '#4b86b4' },
  { id: 'trenzas', label: 'Lentes morados', color: '#c9973f' },
  { id: 'lentes', label: 'Lentes dorados', color: '#b8443c' },
  { id: 'rulos', label: 'Colorina', color: '#2f9270' },
  { id: 'rubio', label: 'Rubio', color: '#4f82a8' },
  { id: 'ala', label: 'Sombrero negro', color: '#93507f' },
  { id: 'corbata', label: 'Corbata roja', color: '#8f9a5a' },
  { id: 'traje', label: 'Traje y corbata', color: '#5b8794' },
  { id: 'bigote', label: 'Bigote y flores', color: '#cf7355' },
];
export const getAvatar = (id) => AVATARS.find((a) => a.id === id) ?? AVATARS[0];

// Modo que se ve en pantalla: decide quién es cada rival cuando no se pide uno en particular.
let shown = INDIVIDUAL;
export const showMode = (scoring) => { shown = scoring; };
const skinOf = (id, scoring) => ({ ...(Object.hasOwn(SKINS, scoring) ? SKINS[scoring] : {}), ...guests(scoring), ...visitors(scoring) })[id];

/** Quien se sienta a la mesa, sea rival o la persona. El nombre, el color y la forma de jugar de un rival dependen del modo. */
export const getCharacter = (id, scoring = shown) => {
  const c = CHARACTERS.find((x) => x.id === id) ?? AVATARS.find((a) => a.id === id) ?? (Object.hasOwn(guests(scoring), id) || isVisitor(id, scoring) ? { id } : undefined);
  return c && { ...c, ...skinOf(id, scoring) };
};
const file = (id, end, scoring) => `img/${AVATARS.some((a) => a.id === id) ? 'players' : 'characters'}/${skinOf(id, scoring) ? `${scoring}/` : ''}${id}${end}.webp`;
export const portrait = (id, scoring = shown) => file(id, '', scoring);
export const headshot = (id, scoring = shown) => file(id, '-head', scoring);

/** Una partida guardada trae los nombres de cuando se empezó: les pone los de su modo. */
export function nameRivals({ players, scoring }) {
  for (const p of players) if (p.cpu && p.character) p.name = getCharacter(p.character, scoring)?.name ?? p.name;
}
