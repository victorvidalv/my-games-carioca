// Con qué se viste la pantalla: cada modo tiene sus personajes y un solo color de mesa, sea cual sea el nivel (css/base.css); el reverso de las cartas y la barra del sistema la siguen.
import { showMode } from './characters.js';
import { setBack, setDeck } from '../ui/deck.js';

const FELT = { clasica: '#0e3b2a', torneo: '#043943', eliminatoria: '#182748', invertido: '#432c1e', calle: '#36293a', solitario: '#4b1f2a' };

export function dress({ scoring, deck }) {
  showMode(scoring);
  setDeck(deck);
  const root = document.documentElement;
  root.dataset.deck = deck;
  if (root.dataset.scoring === scoring) return;
  root.dataset.scoring = scoring;
  setBack(scoring);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FELT[scoring]);
}
