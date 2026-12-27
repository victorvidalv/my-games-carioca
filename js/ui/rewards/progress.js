// Al volver al inicio después de jugar: cuánto se avanzó. Las estrellas llenan el nivel, suben los desafíos y se dice qué viene.
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { confetti } from '../finale.js';
import { play } from '../../audio/index.js';
import { levelOf } from '../../app/level.js';
import { crest } from './crest.js';
import { giftArt, lastMedal } from './art.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ROWS = 3, STEP_MS = 420, FILL_MS = 800;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const row = ({ challenge: c, from, medal }) => h('li', { class: medal ? 'won' : '', style: `--from:${medal ? 0 : from / c.goal};--to:${medal ? 1 : c.have / c.goal}` },
  medal ? giftArt() : lastMedal(c),
  h('div', {}, h('strong', {}, c.name), h('small', {}, medal ? `Medalla de ${medal.metal.name.toLowerCase()} por abrir` : c.about), h('span.reward-bar')),
  medal ? icon('check') : h('b', {}, String(c.have), h('small', {}, `/${c.goal}`)));

/** progress: app/rewards.js, takeProgress. Se resuelve al cerrar. */
export function showProgress({ stars, moved, nextSong, prizes }) {
  const before = levelOf(stars.from), after = levelOf(stars.to), gained = stars.to - stars.from, up = after.level > before.level;
  // Primero las medallas ganadas y después lo que va más cerca de completarse
  const rows = moved.toSorted((a, b) => !!b.medal - !!a.medal || b.challenge.have / b.challenge.goal - a.challenge.have / a.challenge.goal).slice(0, ROWS).map(row);
  return new Promise((resolve) => {
    const ring = crest(before), title = h('h2', {}, up ? `¡Subiste al nivel ${after.level}!` : gained ? (gained === 1 ? '¡Una estrella más!' : `¡${gained} estrellas más!`) : 'Vas avanzando');
    const line = after.to ? `${after.left === 1 ? 'Falta 1 estrella' : `Faltan ${after.left} estrellas`} para el nivel ${after.level + 1}` : 'Estás en el nivel más alto';
    const extra = [
      prizes > 0 && h('p.gift-line', {}, icon('gift'), prizes === 1 ? 'Tienes un premio por abrir en Logros' : `Tienes ${prizes} premios por abrir en Logros`),
      nextSong && h('p.song-line', {}, icon('note'), nextSong === 1 ? 'Con 1 partida más se abre otra canción' : `Con ${nextSong} partidas más se abre otra canción`),
    ];
    const dlg = h('dialog.progress', { 'aria-label': 'Lo que avanzaste' },
      h('div.progress-level', {}, ring.el, h('div', {}, title, h('p', {}, gained > 0 && h('span.plus', {}, icon('star'), `+${gained}`), up ? after.title === before.title ? line : `Ahora eres ${after.title}` : line))),
      rows.length > 0 && h('ul', {}, rows), h('div.progress-next', {}, extra),
      h('button.btn.solid.big.onward', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Continuar', icon('play')));
    dlg.addEventListener('close', () => { dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
    run();

    /** De a uno: el nivel, cada desafío y lo que viene. Al cerrar antes, no pasa nada: ya está todo guardado. */
    async function run() {
      const quick = calm.matches, still = () => dlg.isConnected, steps = [...rows, ...extra.filter(Boolean), dlg.querySelector('.onward')];
      if (quick) { ring.show(after); dlg.classList.add('ready'); steps.forEach((x) => x.classList.add('in')); return; }
      await wait(350);
      if (up && still()) { ring.show({ ...before, part: 1 }); await wait(FILL_MS); }
      if (!still()) return;
      if (up) { ring.el.classList.add('up'); dlg.prepend(confetti(30)); }
      if (gained) play(up ? 'win' : 'settle');
      ring.show(after);
      dlg.classList.add('ready');
      for (const [i, x] of steps.entries()) {
        await wait(STEP_MS);
        if (!still()) return;
        x.classList.add('in');
        if (rows.includes(x)) play('count', { step: i * 3 });
      }
    }
  });
}
