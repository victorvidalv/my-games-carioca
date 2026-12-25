// Modo de la partida: cuántas rondas y cómo se puntúa. En el inicio es un solo botón; las opciones se abren al centro.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { segmented } from './segmented.js';
import { gameRounds, LENGTHS } from '../engine/rules.js';
import { SCORING } from '../engine/scoring.js';

const MARK = { clasica: 'star', torneo: 'cup' };
const roundsOf = (id) => `${gameRounds(id).length} rondas`;

/** Botón con lo elegido. onPick recibe { length } o { scoring }. */
export function modeButton(settings, onPick) {
  const button = h('button.opener.mode', { type: 'button', on: { click: () => ask() } });
  const paint = () => button.replaceChildren(icon(MARK[settings.scoring]), h('strong', {}, SCORING[settings.scoring].name), h('span', {}, roundsOf(settings.length)));
  function ask() {
    const rule = h('p', {}, SCORING[settings.scoring].rule);
    const pick = (patch) => { onPick(patch); paint(); rule.textContent = SCORING[settings.scoring].rule; };
    optionDialog('Modo de juego', button,
      segmented('length', 'Rondas', settings.length, Object.entries(LENGTHS).map(([id, l]) => ({ id, body: [h('strong', {}, roundsOf(id)), h('small', {}, l.name)] })), (length) => pick({ length })),
      segmented('scoring', 'Puntuación', settings.scoring, Object.entries(SCORING).map(([id, s]) => ({ id, body: [icon(MARK[id]), h('strong', {}, s.name)] })), (scoring) => pick({ scoring })),
      rule);
  }
  paint();
  return button;
}
