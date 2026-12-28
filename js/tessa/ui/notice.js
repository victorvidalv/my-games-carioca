// Los avisos de Tessa en el inicio: el sábado, que está en la ciudad y, a las 23:00, que se tiene que ir; el domingo, una línea de cómo llegó o hasta la próxima.
import { playVoice } from '../../audio/index.js';
import { h } from '../../ui/dom.js';
import { noticeLines } from '../partner.js';
import { look } from '../poses.js';

// story: la del sábado (js/tessa/saturdays.js), que pone la ropa y las palabras.
const NOTICES = {
  today: (story) => ({ title: '¡Tessa está en tu ciudad!', text: story.notice, mood: 'hola', go: 'Jugar de pareja con ella', close: 'Elegir otra mesa', voice: 'aqui' }),
  bye: (story) => ({ title: 'Me tengo que ir', text: story.bye, mood: 'despedida', close: '¡Hasta el sábado, Tessa!', voice: 'el-sabado' }),
  home: (story) => ({ title: '¡Ya llegué!', text: `${story.home} Gracias por lo de ayer.`, mood: 'aplauso', close: '¡Nos vemos!', voice: 'gracias' }),
  thanks: () => ({ title: '¡Gracias por jugar ayer!', text: 'Tuve que partir a las once y me faltó el abrazo. Te lo debo para el sábado.', mood: 'aplauso', close: '¡Nos vemos!', voice: 'gracias' }),
  missed: () => ({ title: 'Ayer estuve en tu ciudad', text: 'No alcanzamos a jugar, ¡será para la próxima! El sábado vuelvo a pasar.', mood: 'despedida', close: '¡Nos vemos!', voice: 'el-sabado' }),
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Lo que dice con su voz. what: el aviso, al cerrarlo, o 'go' si se va a jugar. El sábado, si se dice que no, no insiste. */
export function noticeVoice(what) {
  const key = what === 'go' ? 'vamos' : { home: 'gracias', thanks: 'gracias', missed: 'el-sabado' }[what];
  if (key) playVoice(pick(noticeLines(key)).file);
}

/** what: cuál (../visit.js). Resuelve true si se quiere jugar con ella ahora. */
export function showNotice(what, story) {
  const { title, text, mood, go, close, voice } = NOTICES[what](story), { wear } = story;
  return new Promise((resolve) => {
    let play = false;
    const button = (label, kind, onClick) => h('button.btn.big', { type: 'button', class: kind, autofocus: kind === 'solid', on: { click: onClick } }, label);
    const dlg = h(`dialog.visit-notice.${what}`, { 'aria-label': title },
      h('div.visit-art', { 'aria-hidden': 'true' }, h('img', { src: look(mood, wear), alt: '' })),
      h('div.visit-words', {}, h('h2', {}, title), h('p', {}, text),
        h('div.visit-actions', {}, go && button(go, 'solid', () => { play = true; dlg.close(); }), button(close, go ? 'soft' : 'solid', () => dlg.close()))));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(play); });
    document.body.append(dlg);
    dlg.showModal();
    if (what === 'today' || what === 'bye') playVoice(pick(noticeLines(voice)).file); // suena sólo si ya se había tocado la pantalla
  });
}
