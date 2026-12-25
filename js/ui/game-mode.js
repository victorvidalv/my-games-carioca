// Modo de la partida: cuántas rondas y cómo se puntúa. En el inicio es un solo botón; las opciones se abren al centro.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { segmented } from './segmented.js';
import { gameRounds, LENGTHS } from '../engine/rules.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { SIZE } from '../engine/tournament.js';

const MARK = { clasica: 'star', torneo: 'cup', invertido: 'steps', eliminatoria: 'bracket' };
const roundsOf = (length, scoring) => (byDuel(scoring) ? `${SIZE} jugadores` : `${gameRounds(length, scoring).length} rondas`);
/** Modos con sus rondas fijas: el largo no se elige. */
const FIXED = ['invertido', 'eliminatoria'];

/** Botón con lo elegido. onPick recibe { length } o { scoring }. */
export function modeButton(settings, onPick) {
  const button = h('button.opener.mode', { type: 'button', on: { click: () => ask() } });
  const paint = () => button.replaceChildren(icon(MARK[settings.scoring]), h('strong', {}, SCORING[settings.scoring].name), h('span', {}, roundsOf(settings.length, settings.scoring)));
  function ask() {
    const rule = h('p'), rounds = h('div.rounds');
    const explain = () => { const mode = SCORING[settings.scoring]; rule.textContent = mode.about ?? mode.rule; };
    // Si las rondas son fijas, el largo queda a la vista, pero bloqueado.
    const lengths = () => rounds.replaceChildren(FIXED.includes(settings.scoring)
      ? h('p.locked', {}, icon('lock'), h('strong', {}, byDuel(settings.scoring) ? `${roundsOf(null, settings.scoring)}, duelos a 3 rondas` : roundsOf(null, settings.scoring)))
      : segmented('length', 'Rondas', settings.length, Object.entries(LENGTHS).map(([id, l]) => ({ id, body: [h('strong', {}, roundsOf(id)), h('small', {}, l.name)] })), (length) => pick({ length })));
    const pick = (patch) => { onPick(patch); paint(); };
    explain();
    lengths();
    optionDialog('Modo de juego', button,
      segmented('scoring', 'Modo', settings.scoring, Object.entries(SCORING).map(([id, s]) => ({ id, body: [icon(MARK[id]), h('strong', {}, s.name)] })), (scoring) => { pick({ scoring }); explain(); lengths(); }),
      rounds, rule);
  }
  paint();
  return button;
}
