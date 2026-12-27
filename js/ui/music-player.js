// Música: en el inicio es un solo botón con lo que suena; el reproductor se abre al centro, con los temas ordenados por estilo.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { segmented } from './segmented.js';
import { STYLES, THEMES, getTheme } from '../audio/songs.js';
import { back, choose, forward } from '../audio/playlist.js';
import { onSong, seekSong, songTime } from '../audio/index.js';

const QUEUE = { todos: 'Todos al azar', estilo: 'Este estilo', tema: 'Repetir tema' };
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const games = (n) => (n === 1 ? '1 partida' : `${n} partidas`);
const colorOf = (id) => STYLES[getTheme(id).style].color;

/** onPick recibe lo que cambia en los ajustes: el tema (playlist.js), { paused }, { queue } o { volume }. next: cuántas partidas faltan para que se abra otro, o null. */
export function musicButton(settings, onPick, next = null) {
  const disc = h('i.disc'), name = h('strong');
  const button = h('button.opener.song', { type: 'button', on: { click: () => ask() } }, disc, name);
  const paint = () => {
    const { name: title } = getTheme(settings.music);
    button.style.setProperty('--c', colorOf(settings.music));
    button.classList.toggle('paused', settings.paused);
    button.setAttribute('aria-label', `Música: ${title}${settings.paused ? ', en pausa' : ''}`);
    name.textContent = title;
  };
  const off = onSong(() => (button.isConnected ? paint() : off()));

  function ask() {
    const title = h('strong'), kind = h('span'), now = h('time'), total = h('time');
    const toggle = h('button.btn.round-btn.play', { type: 'button', on: { click: () => pick({ paused: !settings.paused }) } });
    const step = (name, label, go) => h('button.btn.round-btn', { type: 'button', 'aria-label': label, on: { click: go } }, icon(name));
    const slider = (label, props, on) => h('input.slider', { type: 'range', min: 0, 'aria-label': label, ...props, on });
    const fill = (el) => el.style.setProperty('--v', `${100 * el.value / el.max}%`);

    let dragging = false; // mientras se arrastra, el tiempo no vuelve a su lugar
    const bar = slider('Avance del tema', { max: 1, step: 1 }, {
      input: () => { dragging = true; now.textContent = clock(bar.value); fill(bar); },
      change: () => { dragging = false; seekSong(Number(bar.value)); tick(); },
    });
    const volume = slider('Volumen de la música', { max: 1, step: .05 }, { input: () => { fill(volume); onPick({ volume: Number(volume.value) }); } });
    volume.value = settings.volume; // el valor se fija después del mínimo, el máximo y el paso
    fill(volume);

    const genre = h('small');
    let current, browsing;
    const list = h('div.tracks', { role: 'group' });
    const tabs = Object.entries(STYLES).map(([id, style]) => h('button.genre', {
      type: 'button', 'data-style': id, style: `--accent:${style.color}`, on: { click: () => browse(id) },
    }, style.name));
    const styles = h('div.styles', {}, h('div.genres', { role: 'group', 'aria-label': 'Explorar por estilo' }, tabs), list);
    function browse(style) {
      browsing = style;
      tabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab.dataset.style === style)));
      list.setAttribute('aria-label', STYLES[style].name);
      list.style.setProperty('--accent', STYLES[style].color);
      const all = THEMES.filter((t) => t.style === style), tracks = all.filter((t) => settings.open.includes(t.id)), shut = all.length - tracks.length;
      list.replaceChildren(...tracks.map((t, i) => h('button.track', {
        type: 'button', 'data-song': t.id,
        on: { click: () => {
          if (settings.music === t.id) pick({ paused: !settings.paused });
          else sing(choose(settings, t.id));
        } },
      }, h('span.track-no'),
      h('span.track-info', {}, h('strong', {}, t.name), h('small', {}, t.kind)), h('time', {}, clock(t.seconds)))),
      ...(shut ? [h('p.to-come', {}, h('strong', {}, `${shut === 1 ? '1 canción' : `${shut} canciones`} de ${STYLES[style].name} por abrir`), next && h('small', {}, `La próxima canción llega en ${games(next)}`))] : []));
      list.scrollTop = 0;
      highlight();
    }
    function highlight() {
      for (const [i, row] of [...list.querySelectorAll('.track')].entries()) {
        const active = row.dataset.song === settings.music;
        row.setAttribute('aria-current', String(active));
        if (active) row.setAttribute('aria-label', `${settings.paused ? 'Tocar' : 'Pausar'} ${getTheme(settings.music).name}`);
        else row.removeAttribute('aria-label');
        if (active) row.firstChild.replaceChildren(icon(settings.paused ? 'play' : 'pause'));
        else row.firstChild.textContent = String(i + 1).padStart(2, '0');
      }
    }
    const player = h('div.player', {}, h('i.disc'), h('div.now', {}, genre, title, kind),
      h('div.controls', {}, step('previous', 'Tema anterior', previous), toggle, step('next', 'Tema siguiente', () => sing(forward(settings)))),
      h('div.line', {}, now, bar, total), h('div.line.volume', {}, icon('quiet'), volume, icon('loud')));

    function tick() {
      if (dragging) return;
      const time = songTime();
      bar.max = time.total;
      bar.value = time.at;
      fill(bar);
      now.textContent = clock(time.at);
      total.textContent = clock(time.total);
    }
    const show = () => {
      const t = getTheme(settings.music);
      title.textContent = t.name;
      kind.textContent = t.kind;
      player.style.setProperty('--c', colorOf(t.id));
      dlg.classList.toggle('paused', settings.paused);
      toggle.replaceChildren(icon(settings.paused ? 'play' : 'pause'));
      toggle.setAttribute('aria-label', settings.paused ? 'Tocar' : 'Pausar');
      genre.textContent = STYLES[t.style].name;
      if (current !== t.id) {
        if (browsing !== t.style && (!current || browsing === getTheme(current).style)) browse(t.style);
        current = t.id;
        list.querySelector(`[data-song="${t.id}"]`)?.scrollIntoView({ block: 'nearest' });
      }
      highlight();
      tick();
    };
    function pick(patch) { onPick(patch); paint(); show(); }
    function sing(patch) { pick({ ...patch, paused: false }); }
    /** Si no ha sonado otro antes, el actual vuelve a empezar. */
    function previous() {
      const patch = back(settings);
      if (!patch) seekSong(0);
      sing(patch);
    }

    const dlg = optionDialog('Música', button, player, styles,
      segmented('queue', 'Al terminar un tema', settings.queue, Object.entries(QUEUE).map(([id, name]) => ({ id, body: h('strong', {}, name) })), (queue) => pick({ queue })));
    dlg.classList.add('music');
    dlg.querySelector('h2').append(h('small', {}, next ? `${settings.open.length} de ${THEMES.length} canciones · otra en ${games(next)}` : `${THEMES.length} canciones`));
    show();
    const timer = setInterval(tick, 500), stop = onSong(show);
    dlg.addEventListener('close', () => { clearInterval(timer); stop(); });
  }
  paint();
  return button;
}
