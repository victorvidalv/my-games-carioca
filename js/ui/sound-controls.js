// Música, efectos y voz: los mismos controles en el inicio y dentro de la partida.
import { h } from './dom.js';
import { icon } from './icons.js';
import { THEMES } from '../audio/themes.js';

export function soundControls(settings, onChange) {
  const update = (patch) => { Object.assign(settings, patch); onChange(settings); };
  const volume = h('input.slider', { type: 'range', min: 0, max: 1, step: .05, value: settings.volume, 'aria-label': 'Volumen de la música', on: { input: (e) => update({ volume: Number(e.target.value) }) } });
  const options = [...THEMES, { id: 'off', name: 'Sin música' }];
  return h('div.sound-controls', {},
    h('label.row', {}, icon('sound'), h('span', {}, 'Efectos de cartas'),
      h('input.switch', { type: 'checkbox', role: 'switch', checked: settings.sound, on: { change: (e) => update({ sound: e.target.checked }) } })),
    h('label.row', {}, icon('voice'), h('span', {}, 'Voz que anuncia'),
      h('input.switch', { type: 'checkbox', role: 'switch', checked: settings.voice, on: { change: (e) => update({ voice: e.target.checked }) } })),
    h('div.music', {},
      h('div.row', {}, icon('music'), h('span', {}, 'Música'), volume),
      h('div.tracks', { role: 'radiogroup', 'aria-label': 'Tema musical' }, options.map((t) => h('label', {},
        h('input', { type: 'radio', name: 'track', checked: settings.music === t.id, on: { change: () => update({ music: t.id }) } }),
        h('span', {}, t.name))))));
}
