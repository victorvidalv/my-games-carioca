// Tema y volumen de la música.
import { h } from './dom.js';
import { icon } from './icons.js';
import { THEMES } from '../audio/themes.js';

export function musicControls(settings, onChange) {
  const update = (patch) => { Object.assign(settings, patch); onChange(settings); };
  const volume = h('input.slider', { type: 'range', min: 0, max: 1, step: .05, value: settings.volume, 'aria-label': 'Volumen de la música', on: { input: (e) => update({ volume: Number(e.target.value) }) } });
  const options = [...THEMES, { id: 'off', name: 'Sin música', kind: 'Sólo las cartas' }];
  return h('div.music', {},
    h('div.row', {}, icon('music'), h('span', {}, 'Volumen'), volume),
    h('div.tracks', { role: 'radiogroup', 'aria-label': 'Tema musical' }, options.map((t) => h('label', {},
        h('input', { type: 'radio', name: 'track', checked: settings.music === t.id, on: { change: () => update({ music: t.id }) } }),
        h('span', {}, h('b', {}, t.name), h('small', {}, t.kind))))));
}
