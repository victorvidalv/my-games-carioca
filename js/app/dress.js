// Con qué se viste la pantalla: cada modo tiene sus personajes y un solo color de mesa, sea cual sea el nivel (css/base.css); el reverso de las cartas y la barra del sistema la siguen.
import { INDIVIDUAL, ONLINE, PAIRS, SOLITAIRE, TOUR, TOURNAMENT } from '../engine/names.js';
import { showMode } from '../people/characters.js';
import { setBack, setDeck } from '../ui/deck.js';

export const FELTS = { [INDIVIDUAL]: '#0e3b2a', [PAIRS]: '#043943', [TOURNAMENT]: '#182748', [TOUR]: '#432c1e', [ONLINE]: '#36293a', [SOLITAIRE]: '#4b1f2a' };

export function dress({ scoring, deck }) {
  showMode(scoring);
  setDeck(deck);
  const root = document.documentElement;
  root.dataset.deck = deck;
  if (root.dataset.scoring === scoring) return;
  root.dataset.scoring = scoring;
  setBack(scoring);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FELTS[scoring]);
}
