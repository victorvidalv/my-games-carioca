// Cartas: { id, rank: 1..13 (0 = comodín), suit: 0..3 (-1 = comodín), joker }
export const SUITS = [
  { name: 'picas', symbol: '♠\uFE0E', color: 'black' },
  { name: 'corazones', symbol: '♥\uFE0E', color: 'red' },
  { name: 'tréboles', symbol: '♣\uFE0E', color: 'black' },
  { name: 'diamantes', symbol: '♦\uFE0E', color: 'red' },
];
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RANK_NAMES = { 1: 'As', 11: 'Jota', 12: 'Reina', 13: 'Rey' };

export const rankLabel = (rank) => RANKS[rank];
export const colorOf = (suit) => (suit % 2 ? 'red' : 'black');

/** Dos mazos ingleses + 4 comodines = 108 cartas. */
export function createDeck(decks = 2, jokersPerDeck = 2) {
  const cards = [];
  for (let d = 0; d < decks; d++) {
    for (let suit = 0; suit < 4; suit++)
      for (let rank = 1; rank <= 13; rank++)
        cards.push({ id: cards.length, rank, suit, joker: false });
    for (let j = 0; j < jokersPerDeck; j++)
      cards.push({ id: cards.length, rank: 0, suit: -1, joker: true });
  }
  return cards;
}

/** Tipo de carta 0..51, o 52 para el comodín (dos copias comparten tipo). */
export const cardKey = (c) => (c.joker ? 52 : c.suit * 13 + c.rank - 1);
export const keyToCard = (key) =>
  key === 52
    ? { id: -1, rank: 0, suit: -1, joker: true }
    : { id: -1, rank: (key % 13) + 1, suit: Math.floor(key / 13), joker: false };

export function cardName(c) {
  if (c.joker) return 'Comodín';
  return `${RANK_NAMES[c.rank] ?? c.rank} de ${SUITS[c.suit].name}`;
}

export function sortCards(cards, mode = 'suit') {
  const by = mode === 'suit'
    ? (a, b) => a.suit - b.suit || a.rank - b.rank
    : (a, b) => a.rank - b.rank || a.suit - b.suit;
  return cards.slice().sort((a, b) => a.joker - b.joker || by(a, b) || a.id - b.id);
}
