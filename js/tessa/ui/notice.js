// El aviso de Tessa al abrir el juego: el sábado, que está en la ciudad; el domingo, gracias o hasta la próxima.
import { playVoice } from '../../audio/index.js';
import { h } from '../../ui/dom.js';
import { noticeLines } from '../partner.js';
import { look } from '../poses.js';

const NOTICES = {
  today: { title: '¡Tessa está en tu ciudad!', text: 'Es sábado, y hoy puedes jugar con ella de pareja, en el modo Parejas.', mood: 'hola', go: 'Jugar con Tessa', close: 'Ahora no', voice: 'aqui' },
  thanks: { title: '¡Gracias por jugar ayer!', text: 'Lo pasé muy bien contigo. El próximo sábado vuelvo a pasar por tu ciudad.', mood: 'aplauso', close: '¡Nos vemos!', voice: 'gracias' },
  missed: { title: 'Ayer estuve en tu ciudad', text: 'No alcanzamos a jugar, ¡será para la próxima! El sábado vuelvo a pasar.', mood: 'despedida', close: '¡Nos vemos!', voice: 'el-sabado' },
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Lo que dice con su voz. what: el aviso, al cerrarlo, o 'go' si se va a jugar. El sábado, si se dice que no, no insiste. */
export function noticeVoice(what) {
  const key = what === 'go' ? 'vamos' : what === 'today' ? null : NOTICES[what].voice;
  if (key) playVoice(pick(noticeLines(key)).file);
}

/** what: 'today', 'thanks' o 'missed' (../visit.js). Resuelve true si se quiere jugar con ella ahora. */
export function showNotice(what) {
  const { title, text, mood, go, close, voice } = NOTICES[what];
  return new Promise((resolve) => {
    let play = false;
    const button = (label, kind, onClick) => h('button.btn.big', { type: 'button', class: kind, autofocus: kind === 'solid', on: { click: onClick } }, label);
    const dlg = h('dialog.visit-notice', { 'aria-label': title },
      h('div.visit-art', { 'aria-hidden': 'true' }, h('img', { src: look(mood), alt: '' })),
      h('div.visit-words', {}, h('h2', {}, title), h('p', {}, text),
        h('div.visit-actions', {}, go && button(go, 'solid', () => { play = true; dlg.close(); }), button(close, go ? 'soft' : 'solid', () => dlg.close()))));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(play); });
    document.body.append(dlg);
    dlg.showModal();
    if (what === 'today') playVoice(pick(noticeLines(voice)).file); // suena sólo si ya se había tocado la pantalla
  });
}
