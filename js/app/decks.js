// Mazos: el clásico viene con el juego; los demás se abren con la suma de estrellas de todos los modos y sirven en cualquiera.
// Sólo cambian las figuras y el reverso: js/ui/deck-styles.js.
export const DECKS = [
  { id: 'clasico', name: 'Clásico', stars: 0, about: 'El naipe inglés de siempre', color: '#c3142d' },
  { id: 'caballeros', name: 'Caballeros', stars: 8, about: 'Reyes de armadura, damas y escuderos', color: '#1f4b99' },
  { id: 'griegos', name: 'Griegos', stars: 14, about: 'Los dioses y héroes del Olimpo', color: '#2f7fb5' },
  { id: 'nordicos', name: 'Nórdicos', stars: 20, about: 'La corte de los vikingos', color: '#5b6f86' },
  { id: 'piratas', name: 'Piratas', stars: 30, about: 'Capitanes, corsarias y grumetes', color: '#2b2f3a' },
  { id: 'samurai', name: 'Samuráis', stars: 40, about: 'Sogunes, damas de la corte y guerreros', color: '#a5182b' },
  { id: 'sultanes', name: 'Sultanes', stars: 55, about: 'La corte de las mil y una noches', color: '#1b7f79' },
  { id: 'mayas', name: 'Mayas', stars: 75, about: 'Señores, reinas y guerreros de la selva', color: '#3f7d3a' },
  { id: 'faraones', name: 'Faraones', stars: 100, about: 'Los reyes y reinas del antiguo Egipto', color: '#b9862a' },
];
/** kept: los que ya se abrieron alguna vez (kept.js). */
export const isOpen = (deck, total, kept = []) => total >= deck.stars || kept.includes(deck.id);
/** El mazo pedido, o el clásico si no existe o todavía no se abre. */
export const openDeck = (id, total, kept) => DECKS.find((d) => d.id === id && isOpen(d, total, kept)) ?? DECKS[0];
/** Los que se abrieron al pasar de un total de estrellas a otro. */
export const newDecks = (before, after, kept) => DECKS.filter((d) => !isOpen(d, before, kept) && isOpen(d, after, kept));
