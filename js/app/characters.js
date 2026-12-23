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
export const getCharacter = (id) => CHARACTERS.find((c) => c.id === id);
export const portrait = (id) => `img/characters/${id}.webp`;
export const headshot = (id) => `img/characters/${id}-head.webp`;
