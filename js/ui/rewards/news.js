// Al terminar una partida: una sola ventana con lo que se ganó. Arriba el premio grande, si toca uno, un personaje o una canción; después cuánto subió el nivel y qué viene. Sin novedades no hay ventana: basta un aviso corto en el inicio (home-note.js).
import { h } from '../dom.js';
import { icon } from '../icons.js';
import { confetti } from '../finale.js';
import { onSong, play } from '../../audio/index.js';
import { getTheme, STYLES as MUSIC } from '../../audio/songs.js';
import { STYLES } from '../../ai/styles.js';
import { getCharacter, portrait } from '../../people/characters.js';
import { levelOf } from '../../rewards/level.js';
import { EVERY } from '../../rewards/steady.js';
import { byLeague } from '../../engine/scoring.js';
import { crest } from './crest.js';
import { giftArt, lastMedal } from './art.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ROWS = 3, STEP_MS = 420, FILL_MS = 800;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Qué viene, en una línea: { icon, text } ───────────────────────────────

const later = (waits) => (waits === 'song' ? { icon: 'note', text: 'En tu próxima partida te espera una canción nueva' } : { icon: 'people', text: 'En tu próxima partida conocerás a alguien más' });
const soon = (n) => ({ icon: 'note', text: n === 1 ? 'Con 1 partida más se abre otra canción' : `Con ${n} partidas más se abre otra canción` });
/** Los del Torneo y del Tour: se presentan cuando toca jugar contra ellos. */
const coming = (rivals) => {
  const [tour, cup] = [true, false].map((yes) => rivals.filter(({ mode }) => byLeague(mode) === yes).length), next = !tour ? 'tu próximo torneo' : !cup ? 'tu próximo tour' : 'el Torneo y en el Tour';
  return { icon: 'people', text: rivals.length === 1 ? `Un rival nuevo te espera en ${next}` : `${rivals.length} rivales nuevos te esperan en ${next}` };
};
/** El desafío que quedó más cerca de su medalla. */
const near = (moved) => { const [x] = moved.toSorted((a, b) => b.challenge.have / b.challenge.goal - a.challenge.have / a.challenge.goal); return x && { icon: x.challenge.icon, text: `${x.challenge.name}: ${x.challenge.have} de ${x.challenge.goal}` }; };

/** Una estrella por seguir jugando, la que llegó y la que falta poco para que llegue. */
const steady = { icon: 'star', text: `Una estrella más, por terminar ${EVERY} partidas` }, almost = { icon: 'star', text: 'Con 1 partida más ganas una estrella' };

const SOON = 3; // desde cuántas partidas antes se anuncia una canción
/** Lo que se dice cuando no hay nada que celebrar; null si no hay de qué avisar. news: app/rewards.js, celebration. nextSong y nextStar: cuántas partidas faltan. */
export function noteOf({ rivals, waits, progress }, { nextSong, nextStar }) {
  if (progress?.steady) return steady;
  if (rivals.length) return coming(rivals);
  if (waits) return later(waits);
  if (nextSong && nextSong <= SOON) return soon(nextSong);
  if (nextStar === 1) return almost;
  return near(progress?.moved ?? []) ?? (nextSong ? soon(nextSong) : null);
}

// ── El premio grande ──────────────────────────────────────────────────────

function peopleHero(people) {
  const all = people.map(({ mode, id }) => ({ ...getCharacter(id, mode), art: portrait(id, mode) })), [one] = all;
  if (all.length === 1) return h('div.hero', { style: `--c:${one.color}` }, h('img', { src: one.art, alt: '' }), h('div', {}, h('p.eyebrow', {}, '¡Nuevo personaje!'), h('h2', {}, one.name), h('p', {}, 'Su estilo: «', h('b', {}, STYLES[one.plays].name), '»')));
  return h('div.hero.many', {}, h('p.eyebrow', {}, `¡${all.length} personajes nuevos!`), h('ul.newcomers', {}, all.map((c) => h('li', { style: `--c:${c.color}` }, h('img', { src: c.art, alt: '' }), h('strong', {}, c.name)))));
}

/** El disco sale de su funda y se puede escuchar ahí mismo. */
function songHero(id, { settings, listen }) {
  const song = getTheme(id), style = MUSIC[song.style];
  const button = h('button.btn.listen', { type: 'button', on: { click: () => { listen(); paint(); } } });
  const el = h('div.hero.tune', { style: `--c:${style.color}` },
    h('div.record', { 'aria-hidden': 'true' }, h('i.disc'), h('div.sleeve', {}, h('small', {}, style.name), h('strong', {}, song.name), icon('note'))),
    h('div', {}, h('p.eyebrow', {}, '¡Canción nueva!'), h('h2', {}, song.name), h('p', {}, song.kind), button));
  const paint = () => {
    const on = settings.music === id && !settings.paused;
    el.classList.toggle('playing', on);
    button.disabled = on;
    button.replaceChildren(...(on ? [h('span.beats', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), 'Sonando'] : [icon('play'), 'Escuchar']));
  };
  paint();
  return { el, off: onSong(paint) };
}

// ── La ventana ────────────────────────────────────────────────────────────

const row = ({ challenge: c, from, medal }) => h('li', { class: medal ? 'won' : '', style: `--from:${medal ? 0 : from / c.goal};--to:${medal ? 1 : c.have / c.goal}` },
  medal ? giftArt() : lastMedal(c),
  h('div', {}, h('strong', {}, c.name), h('small', {}, medal ? `Medalla de ${medal.metal.name.toLowerCase()} por abrir` : c.about), h('span.reward-bar')),
  medal ? icon('check') : h('b', {}, String(c.have), h('small', {}, `/${c.goal}`)));

/** news: app/rewards.js, celebration. nextSong: cuántas partidas faltan para otra canción. settings: los ajustes, que aquí sólo se leen. listen(id): toca una canción. Se resuelve al cerrar. */
export function showNews({ prize, progress, rivals, waits }, { nextSong, settings, listen }) {
  const { stars = null, moved = [], prizes = 0 } = progress ?? {}, before = stars && levelOf(stars.from), after = stars && levelOf(stars.to), gained = stars ? stars.to - stars.from : 0, up = !!stars && after.level > before.level;
  const song = prize?.song ? songHero(prize.song, { settings, listen: () => listen(prize.song) }) : null, hero = song?.el ?? (prize ? peopleHero(prize.people) : null);
  // Con un premio grande lo demás va en una línea. Sin él, primero las medallas ganadas y después lo que va más cerca de completarse
  const rows = hero ? [] : moved.toSorted((a, b) => !!b.medal - !!a.medal || b.challenge.have / b.challenge.goal - a.challenge.have / a.challenge.goal).slice(0, ROWS).map(row);
  const next = waits ? later(waits) : rivals.length ? coming(rivals) : nextSong && nextSong <= SOON ? soon(nextSong) : null;
  return new Promise((resolve) => {
    const ring = stars && crest(before), title = up ? `¡Subiste al nivel ${after.level}!` : gained ? (gained === 1 ? '¡Una estrella más!' : `¡${gained} estrellas más!`) : `Nivel ${after?.level}`;
    const line = after?.to ? `${after.left === 1 ? 'Falta 1 estrella' : `Faltan ${after.left} estrellas`} para el nivel ${after.level + 1}` : 'Estás en el nivel más alto';
    const extra = [
      prizes > 0 && h('p.gift-line', {}, icon('gift'), h('span', {}, prizes === 1 ? 'Tienes un premio por abrir en Premios' : `Tienes ${prizes} premios por abrir en Premios`)),
      next && h('p', {}, icon(next.icon), h('span', {}, next.text)),
    ];
    const dlg = h('dialog.progress', { 'aria-label': 'Lo que ganaste' }, hero,
      stars && h('div.progress-level', {}, ring.el, h('div', {}, h('h2', {}, title), h('p', {}, gained > 0 && h('span.plus', {}, icon('star'), `+${gained}`), h('span', {}, up && after.title !== before.title ? `Ahora eres ${after.title}` : line)))),
      rows.length > 0 && h('ul.moves', {}, rows), h('div.progress-next', {}, extra),
      h('button.btn.solid.big.onward', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, 'Continuar', icon('play')));
    dlg.addEventListener('close', () => { song?.off(); dlg.remove(); resolve(); });
    document.body.append(dlg);
    dlg.showModal();
    run();

    /** De a uno: el nivel, cada desafío y lo que viene. Al cerrar antes, no pasa nada: ya está todo guardado. */
    async function run() {
      const quick = calm.matches, still = () => dlg.isConnected, steps = [...rows, ...extra.filter(Boolean), dlg.querySelector('.onward')];
      if (hero) play('win');
      if (quick) { ring?.show(after); dlg.classList.add('ready'); steps.forEach((x) => x.classList.add('in')); return; }
      if (hero) dlg.prepend(confetti(30));
      await wait(hero ? 700 : 350);
      if (up && still()) { ring.show({ ...before, part: 1 }); await wait(FILL_MS); }
      if (!still()) return;
      if (up) ring.el.classList.add('up');
      if (up && !hero) dlg.prepend(confetti(30));
      if (gained && !hero) play(up ? 'win' : 'settle');
      ring?.show(after);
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
