// La puerta de un minievento: de qué se trata, contra quién y a jugar. Se abre sólo si se toca el evento del día.
import { h } from '../../ui/dom.js';
import { avatar } from '../../ui/card-view.js';
import { getCharacter, headshot } from '../../people/characters.js';
import { EVENTS } from '../events.js';
import { MODE } from '../cast.js';

/** Los rivales, con la cara que tendrán en la mesa, aunque en el inicio esté abierto otro modo. */
const face = (p) => (p.mine ? avatar(p) : h('span.avatar', { style: `--c:${getCharacter(p.character, MODE).color}`, 'aria-hidden': 'true' }, h('img', { src: headshot(p.character, MODE), alt: '' })));

/** door: { art, text, foes, points } (../index.js). me: la persona. Resuelve true si se quiere jugar ahora. */
export function showDoor(id, { art, text, foes, points }, me) {
  return new Promise((resolve) => {
    let yes = false;
    const people = [me, ...foes.map((character) => ({ character, name: getCharacter(character, MODE).name }))].map((p, i) => ({ ...p, points: points?.[i], mine: !i }));
    const dlg = h('dialog.event-door', { 'aria-label': EVENTS[id].name, class: id },
      h('div.event-art', {}, art),
      h('div.event-side', {}, h('small', {}, 'Evento del día'), h('h2', {}, EVENTS[id].name), h('p', {}, text),
        h('ul.event-people', {}, people.filter((p) => points || !p.mine).sort((a, b) => (points ? a.points - b.points : 0)).map((p) => h('li', { class: p.mine ? 'you' : '' }, face(p), h('strong', {}, p.mine ? 'Tú' : p.name), points && h('b', {}, String(p.points))))),
        h('p.note', {}, 'Gana quien termina con menos puntos.'),
        h('div.event-actions', {}, h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => { yes = true; dlg.close(); } } }, 'Jugar'), h('button.btn.soft.big', { type: 'button', on: { click: () => dlg.close() } }, 'Ahora no'))));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(yes); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
