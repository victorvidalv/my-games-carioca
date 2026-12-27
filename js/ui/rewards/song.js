// Una canción recién abierta: el disco sale de su funda y se puede escuchar ahí mismo.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { confetti } from '../finale.js';
import { onSong } from '../../audio/index.js';
import { getTheme, STYLES } from '../../audio/songs.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** settings: los ajustes, que aquí sólo se leen. listen(): la toca. left: cuántas partidas faltan para la próxima, o null. Se resuelve al cerrar. */
export function showSong(id, { settings, listen, left }) {
  const song = getTheme(id), style = STYLES[song.style];
  return new Promise((resolve) => {
    const button = h('button.btn.big.listen', { type: 'button', autofocus: true, on: { click: () => { listen(); paint(); } } });
    const paint = () => {
      const on = settings.music === id && !settings.paused;
      dlg.classList.toggle('playing', on);
      button.disabled = on;
      button.replaceChildren(...(on ? [h('span.beats', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), 'Sonando'] : [icon('play'), 'Escuchar']));
    };
    const dlg = h('dialog.new-song', { 'aria-label': `Canción nueva: ${song.name}`, style: `--c:${style.color}` },
      h('p.eyebrow', {}, '¡Canción nueva!'),
      h('div.record', { 'aria-hidden': 'true' }, h('i.disc'), h('div.sleeve', {}, h('small', {}, style.name), h('strong', {}, song.name), icon('note'))),
      h('h2', {}, song.name), h('p', {}, song.kind), button,
      h('p.note', {}, `Ya suena entre tus canciones.${left ? ` La próxima, en ${left === 1 ? '1 partida' : `${left} partidas`}.` : ' ¡Las tienes todas!'}`),
      h('button.btn.soft.big', { type: 'button', on: { click: () => dlg.close() } }, 'Seguir'));
    if (!calm.matches) dlg.prepend(confetti(24));
    paint();
    const off = onSong(paint);
    dlg.addEventListener('close', () => { off(); dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
