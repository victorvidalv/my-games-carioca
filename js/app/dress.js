// Con qué se viste la pantalla: los personajes son los del modo, la mesa toma el color del nivel y cada modo tiene los suyos (css/base.css); el reverso de las cartas y la barra del sistema la siguen.
import { showMode } from './characters.js';
import { setBack, setDeck } from '../ui/deck.js';

const FELT = {
  clasica: { facil: '#1c3348', normal: '#0e3b2a', dificil: '#3b2940', experto: '#482425' },
  torneo: { facil: '#0d383c', normal: '#2f341b', dificil: '#2d2d4b', experto: '#422b19' },
  invertido: { facil: '#29343f', normal: '#3a3027', dificil: '#3a2d39', experto: '#48242f' },
  eliminatoria: { facil: '#0c2d4a', normal: '#182748', dificil: '#202245', experto: '#261d41' },
  calle: { facil: '#26323b', normal: '#2a2d38', dificil: '#312b3d', experto: '#3a2a30' },
};

export function dress({ level, scoring, deck }) {
  showMode(scoring);
  setDeck(deck);
  const root = document.documentElement;
  root.dataset.deck = deck;
  if (root.dataset.level === level && root.dataset.scoring === scoring) return;
  Object.assign(root.dataset, { level, scoring });
  setBack(level, scoring);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FELT[scoring][level]);
}
