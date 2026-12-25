// Mazos: el clásico viene con el juego; los demás se abren con la suma de estrellas de todos los modos y sirven en cualquiera.
// Sólo cambia cómo se ven las cartas. El dibujo de cada uno está en js/ui/deck-styles.js.
export const DECKS = [
  { id: 'clasico', name: 'Clásico', stars: 0, about: 'El naipe inglés de siempre', color: '#c3142d' },
  { id: 'marfil', name: 'Marfil', stars: 8, about: 'Papel cálido, tinta café y reverso burdeos', color: '#7d2233' },
  { id: 'indigo', name: 'Índigo', stars: 20, about: 'Papel celeste, tinta azul y toques de plata', color: '#1d3a78' },
  { id: 'esmeralda', name: 'Esmeralda', stars: 40, about: 'Papel verde claro, tinta verde y filo dorado', color: '#0f5a41' },
  { id: 'onix', name: 'Ónix', stars: 70, about: 'Papel blanco con borde negro y oro', color: '#8a6a24' },
];
export const isOpen = (deck, total) => total >= deck.stars;
/** El mazo pedido, o el clásico si no existe o todavía no se abre. */
export const openDeck = (id, total) => DECKS.find((d) => d.id === id && isOpen(d, total)) ?? DECKS[0];
/** Los que se abrieron al pasar de un total de estrellas a otro. */
export const newDecks = (before, after) => DECKS.filter((d) => !isOpen(d, before) && isOpen(d, after));
