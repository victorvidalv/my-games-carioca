// La puerta de un minievento: Luisa lo presenta, se ve de qué se trata y contra quién, y a jugar. Se abre sólo si se toca el evento del día.
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { LEVELS } from '../../ai/levels.js';
import { getCharacter, headshot } from '../../people/characters.js';
import { hushVoice, playVoice } from '../../audio/index.js';
import { TO } from '../calendar.js';
import { EVENTS } from '../events.js';
import { LEVEL, MODE } from '../cast.js';

/** Un rival, con la cara que tendrá en la mesa, aunque en el inicio esté abierto otro modo. */
function rival(id) {
  const { name, color } = getCharacter(id, MODE);
  return h('li', {}, h('span.avatar', { style: `--c:${color}`, 'aria-hidden': 'true' }, h('img', { src: headshot(id, MODE), alt: '' })), h('strong', {}, name));
}

/** door: { art, text, note, foes, lead, past } (../index.js). Resuelve true si se quiere jugar ahora. */
export function showDoor(id, { art, text, note = `En ${LEVELS[LEVEL].name}. Gana quien termina con menos puntos, y hay una sola revancha.`, foes, lead, past }) {
  return new Promise((resolve) => {
    let yes = false;
    const dlg = h('dialog.event-door', { 'aria-label': EVENTS[id].name, class: id },
      h('div.event-art', {}, art),
      h('div.event-side', {}, h('h2', {}, EVENTS[id].name), h('p.lead', {}, lead.text), h('p', {}, text), past.length > 0 && h('p.event-past', {}, icon('ribbon'), h('span', {}, past.map((x) => h('span', {}, x)))),
        h('div.event-foes', {}, foes.length > 0 && h('ul', {}, foes.map(rival)), h('p.note', {}, `${note} Se juega hoy, hasta las ${TO}:00.`)),
        h('div.event-actions', {}, h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => { yes = true; dlg.close(); } } }, 'Jugar'), h('button.btn.soft.big', { type: 'button', on: { click: () => dlg.close() } }, 'Ahora no'))));
    dlg.addEventListener('close', () => { hushVoice(); dlg.remove(); resolve(yes); });
    document.body.append(dlg);
    dlg.showModal();
    playVoice(lead.file);
  });
}
