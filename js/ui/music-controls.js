// Volumen y melodía: una lista de discos; el que suena gira y mueve sus barras.
import { h } from './dom.js';
import { icon } from './icons.js';
import { THEMES } from '../audio/themes.js';

const LABELS = { bossa: '#e2a13b', orilla: '#3fa7a0', llovizna: '#6d8fc7', cafe: '#b5713f', siesta: '#d98a6a', bolero: '#4a6fc0', noche: '#7d6bc0', salon: '#c9505a', vals: '#b56aa0', tango: '#a83a3a' };

export function musicControls(settings, onChange) {
  const update = (patch) => { Object.assign(settings, patch); onChange(settings); };
  const fill = (el) => el.style.setProperty('--v', `${el.value * 100}%`);
  const volume = h('input.slider', { type: 'range', min: 0, max: 1, step: .05, value: settings.volume, 'aria-label': 'Volumen de la música',
    on: { input: (e) => { fill(e.target); update({ volume: Number(e.target.value) }); } } });
  volume.value = settings.volume; // el valor se fija después del mínimo, el máximo y el paso
  fill(volume);
  const track = (id, art, words) => h('label', {}, h('input', { type: 'radio', name: 'track', checked: settings.music === id, on: { change: () => update({ music: id }) } }),
    h('span', {}, art, h('div', {}, words), id !== 'off' && h('i.playing', { 'aria-hidden': 'true' }, h('b'), h('b'), h('b'), h('b'))));
  return h('div.music', {},
    h('div.volume', {}, icon('quiet'), volume, icon('loud')),
    h('div.tracks', { role: 'radiogroup', 'aria-label': 'Melodía' },
      THEMES.map((t) => track(t.id, h('i.disc', { style: `--c:${LABELS[t.id] ?? '#d9a93a'}` }), [h('strong', {}, t.name), h('small', {}, t.kind)])),
      track('off', h('i.disc.silent', {}, icon('mute')), h('strong', {}, 'Sin música'))));
}
