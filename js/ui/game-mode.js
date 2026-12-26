// Modo de la partida: cómo se puntúa, cuántas rondas y qué tan difícil. En el inicio es un solo botón; las opciones se abren al centro.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { segmented } from './segmented.js';
import { gameRounds, LENGTHS } from '../engine/rules.js';
import { byDuel, SCORING } from '../engine/scoring.js';
import { SIZE } from '../engine/tournament.js';
import { LEVELS } from '../ai/levels.js';

const MARK = { clasica: 'star', torneo: 'cup', invertido: 'steps', eliminatoria: 'bracket' };
const roundsOf = (length, scoring) => (byDuel(scoring) ? `${SIZE} jugadores` : `${gameRounds(length, scoring).length} rondas`);
/** Modos con sus rondas fijas: el largo no se elige. */
const FIXED = ['invertido', 'eliminatoria'];
const levels = Object.keys(LEVELS);
/** Cuántas barras se encienden dice cuánto cuesta. */
const bars = (level) => h('i.bars', { 'aria-hidden': 'true' }, levels.map((_, i) => h('b', { class: i <= levels.indexOf(level) ? 'on' : '' })));

/** Una fila de la ventana: qué se elige y sus opciones. El selector ya lleva su nombre para los lectores de pantalla. */
const row = (label, control) => h('div.choice', {}, h('span.choice-name', { 'aria-hidden': 'true' }, label), control);
/** El nombre del modo; en pantallas angostas, el corto, para que los cuatro quepan en una fila. */
const nameOf = ({ name, short }) => (short ? h('strong', {}, h('b.full', {}, name), h('b.short', {}, short)) : h('strong', {}, name));

/** Botón con lo elegido. onPick recibe { scoring }, { length } o { level }; al cambiar de modo, los ajustes pasan a lo último elegido en él. stars(modo): cuántas estrellas hay ganadas ahí. */
export function modeButton(settings, onPick, stars) {
  const button = h('button.opener.mode', { type: 'button', on: { click: () => ask() } });
  const paint = () => button.replaceChildren(icon(MARK[settings.scoring]),
    h('span', {}, h('strong', {}, SCORING[settings.scoring].name), h('small', {}, `${roundsOf(settings.length, settings.scoring)} · ${LEVELS[settings.level].name}`)), bars(settings.level));
  function ask() {
    const rule = h('p'), rounds = h('div'), level = h('div');
    const pick = (patch) => { onPick(patch); paint(); };
    // Lo que depende del modo. Si las rondas son fijas, el largo queda a la vista, pero bloqueado.
    const show = () => {
      const mode = SCORING[settings.scoring];
      rule.textContent = mode.about ?? mode.rule;
      rounds.replaceChildren(FIXED.includes(settings.scoring)
        ? h('p.locked', {}, icon('lock'), h('strong', {}, byDuel(settings.scoring) ? `${roundsOf(null, settings.scoring)}, duelos a 3 y final a 5` : roundsOf(null, settings.scoring)))
        : segmented('length', 'Rondas', settings.length, Object.entries(LENGTHS).map(([id, l]) => ({ id, body: [h('strong', {}, roundsOf(id)), h('small', {}, l.name)] })), (length) => pick({ length })));
      level.replaceChildren(segmented('level', 'Nivel de los rivales', settings.level, levels.map((id) => ({ id, body: [bars(id), h('strong', {}, LEVELS[id].name)] })), (id) => pick({ level: id })));
    };
    show();
    optionDialog('Modo de juego', button,
      row('Modo', segmented('scoring', 'Modo', settings.scoring, Object.entries(SCORING).map(([id, s]) => ({ id, body: [icon(MARK[id]), nameOf(s), h('small', { 'aria-label': `${stars(id)} estrellas` }, icon('star'), String(stars(id)))] })), (scoring) => { pick({ scoring }); show(); })),
      rule, row('Rondas', rounds), row('Nivel', level));
  }
  paint();
  return button;
}
