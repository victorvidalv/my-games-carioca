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
const colorOf = (id) => STYLES[getTheme(id).style].color;

/** onPick recibe lo que cambia en los ajustes: el tema (playlist.js), { paused }, { queue } o { volume }. */
export function musicButton(settings, onPick) {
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

    const songs = THEMES.map((t) => h('label', {}, h('input', { type: 'radio', name: 'song', value: t.id, on: { change: () => sing(choose(settings, t.id)) } }), h('span', {}, t.name)));
    const styles = h('div.styles', { role: 'radiogroup', 'aria-label': 'Tema' }, Object.entries(STYLES).map(([id, style]) => h('div.style', { style: `--c:${style.color}` },
      h('h3', {}, style.name), songs.filter((_, i) => THEMES[i].style === id))));
    const player = h('div.player', {}, h('i.disc'), h('div.now', {}, title, kind),
      h('div.controls', {}, step('previous', 'Tema anterior', previous), toggle, step('next', 'Tema siguiente', () => sing(forward(settings)))),
      h('div.line', {}, now, bar, total), h('div.line', {}, icon('quiet'), volume, icon('loud')));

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
      songs[THEMES.indexOf(t)].firstChild.checked = true;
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
    show();
    const timer = setInterval(tick, 500), stop = onSong(show);
    dlg.addEventListener('close', () => { clearInterval(timer); stop(); });
  }
  paint();
  return button;
}
