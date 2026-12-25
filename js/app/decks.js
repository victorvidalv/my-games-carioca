// Mazos: el clásico viene con el juego; los demás se abren con la suma de estrellas de todos los modos y sirven en cualquiera.
// Sólo cambia cómo se ven las cartas. El dibujo de cada uno está en js/ui/deck-styles.js.
export const DECKS = [
  { id: 'clasico', name: 'Clásico', stars: 0, about: 'El naipe inglés de siempre', color: '#c3142d' },
  { id: 'porcelana', name: 'Porcelana', stars: 8, about: 'Pintado a mano en azul cobalto', color: '#2f5cc0' },
  { id: 'austral', name: 'Austral', stars: 20, about: 'La corte de los animales del sur', color: '#b5341a' },
  { id: 'gala', name: 'Gran Gala', stars: 40, about: 'Lujo de los años veinte', color: '#0d5a41' },
  { id: 'medianoche', name: 'Medianoche', stars: 70, about: 'Oro y estrellas sobre la noche', color: '#cda14a' },
];
export const isOpen = (deck, total) => total >= deck.stars;
/** El mazo pedido, o el clásico si no existe o todavía no se abre. */
export const openDeck = (id, total) => DECKS.find((d) => d.id === id && isOpen(d, total)) ?? DECKS[0];
/** Los que se abrieron al pasar de un total de estrellas a otro. */
export const newDecks = (before, after) => DECKS.filter((d) => !isOpen(d, before) && isOpen(d, after));
