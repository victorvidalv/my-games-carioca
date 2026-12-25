// Mazos: el clásico viene con el juego; los demás se abren con la suma de estrellas de todos los modos y sirven en cualquiera.
// Sólo cambian las figuras y el reverso: js/ui/deck-styles.js.
export const DECKS = [
  { id: 'clasico', name: 'Clásico', stars: 0, about: 'El naipe inglés de siempre', color: '#c3142d' },
  { id: 'caballeros', name: 'Caballeros', stars: 8, about: 'Reyes de armadura, damas y escuderos', color: '#1f4b99' },
  { id: 'nordicos', name: 'Nórdicos', stars: 20, about: 'La corte de los vikingos', color: '#5b6f86' },
  { id: 'samurai', name: 'Samuráis', stars: 40, about: 'Sogunes, damas de la corte y guerreros', color: '#a5182b' },
  { id: 'faraones', name: 'Faraones', stars: 70, about: 'Los reyes y reinas del antiguo Egipto', color: '#b9862a' },
];
export const isOpen = (deck, total) => total >= deck.stars;
/** El mazo pedido, o el clásico si no existe o todavía no se abre. */
export const openDeck = (id, total) => DECKS.find((d) => d.id === id && isOpen(d, total)) ?? DECKS[0];
/** Los que se abrieron al pasar de un total de estrellas a otro. */
export const newDecks = (before, after) => DECKS.filter((d) => !isOpen(d, before) && isOpen(d, after));
