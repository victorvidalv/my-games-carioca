// Lo único que se pregunta al empezar algo nuevo: la dificultad.
import { h } from './dom.js';
import { LEVELS } from '../ai/levels.js';

const levels = Object.keys(LEVELS);
/** Cuántas barras se encienden dice cuánto cuesta. */
const bars = (level) => h('i.bars', { 'aria-hidden': 'true' }, levels.map((_, i) => h('b', { class: i <= levels.indexOf(level) ? 'on' : '' })));

/**
 * Devuelve el nivel elegido, o null si se arrepiente. title: «Nuevo tour». rule: de qué se trata el modo.
 * going: lo que hay a medias y se perdería ({ what: 'el tour que tienes', where: 'Fácil · Fecha 6, El Cairo' }) o null.
 * Sin nada a medias, tocar el nivel empieza; si lo hay, primero se confirma.
 */
export function askLevel({ title, rule, going }) {
  return new Promise((resolve) => {
    let choice = null, picked = null;
    const start = (level) => { choice = level; dlg.close(); };
    const erase = going && h('button.btn.danger.big', { type: 'button', disabled: true, on: { click: () => start(picked) } }, 'Borrar y empezar');
    const pick = (level, button) => {
      if (!going) return start(level);
      picked = level;
      for (const b of row.children) b.setAttribute('aria-pressed', String(b === button));
      erase.disabled = false;
      erase.textContent = `Borrar y empezar en ${LEVELS[level].name}`;
    };
    const row = h('div.levels', { role: 'group', 'aria-label': 'Dificultad' }, levels.map((id) => {
      const button = h('button', { type: 'button', on: { click: () => pick(id, button) } }, bars(id), h('strong', {}, LEVELS[id].name));
      return button;
    }));
    const dlg = h('dialog.dlg-options.ask-level', { 'aria-label': title }, h('h2', {}, title), h('p', {}, rule),
      h('h3', {}, '¿En qué dificultad?'), row,
      going && h('p.lose', {}, h('span', {}, `Se perderá ${going.what}: `, h('b', {}, going.where))),
      h('div.ask-actions', {}, h('button.btn.soft.big', { type: 'button', on: { click: () => dlg.close() } }, 'Cancelar'), erase));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { dlg.remove(); resolve(choice); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
