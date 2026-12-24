// Personajes que pueden sentarse a la mesa. Imágenes en img/characters:
//   <id>.webp = busto con fondo transparente · <id>-head.webp = ícono cuadrado
export const CHARACTERS = [
  { id: 'vincent', name: 'Vincent', color: '#8a5a3c', level: 'dificil' },
  { id: 'scarlett', name: 'Scarlett', color: '#2f8a62', level: 'normal' },
  { id: 'winston', name: 'Winston', color: '#5a6aa8', level: 'experto' },
  { id: 'ruby', name: 'Ruby', color: '#a8476a', level: 'normal' },
  { id: 'charlie', name: 'Charlie', color: '#a98a55', level: 'facil' },
  { id: 'vivian', name: 'Vivian', color: '#7d78b8', level: 'dificil' },
];
export const MAX_RIVALS = 3;

// Avatares para quien juega, en img/players con los mismos dos archivos. No se sientan como rivales.
export const AVATARS = [
  { id: 'risa', label: 'Risa', color: '#9b7fd0' },
  { id: 'paja', label: 'Sombrero de paja', color: '#dd6a55' },
  { id: 'guino', label: 'Guiño', color: '#cda032' },
  { id: 'afro', label: 'Pelo afro', color: '#b9822f' },
  { id: 'rubia', label: 'Rubia con pañuelo', color: '#4b86b4' },
  { id: 'lentes', label: 'Lentes dorados', color: '#b8443c' },
  { id: 'rulos', label: 'Colorina', color: '#2f9270' },
  { id: 'ala', label: 'Sombrero negro', color: '#93507f' },
  { id: 'traje', label: 'Traje y corbata', color: '#5b8794' },
];
export const getAvatar = (id) => AVATARS.find((a) => a.id === id) ?? AVATARS[0];

/** Quien se sienta a la mesa, sea rival o la persona. */
export const getCharacter = (id) => CHARACTERS.find((c) => c.id === id) ?? AVATARS.find((a) => a.id === id);
const file = (id, end) => `img/${AVATARS.some((a) => a.id === id) ? 'players' : 'characters'}/${id}${end}.webp`;
export const portrait = (id) => file(id, '');
export const headshot = (id) => file(id, '-head');
