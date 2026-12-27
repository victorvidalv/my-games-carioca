// El botón del inicio que lleva a los logros y premios: el nivel de quien juega y, si hay premios por abrir, cuántos.
import { h } from '../dom.js';
import { crest } from './crest.js';

/** rewards: app/rewards.js. onOpen(el botón, qué hacer cuando algo cambie ahí). */
export function rewardsButton(rewards, onOpen) {
  const ring = crest(rewards.level), badge = h('span.badge');
  const button = h('button.opener.level', { type: 'button', on: { click: () => onOpen(button, paint) } }, ring.el, h('strong', {}, 'Logros'), badge);
  function paint() {
    const { level, waiting: { count } } = rewards;
    ring.show(level);
    badge.hidden = !count;
    badge.textContent = String(count);
    button.setAttribute('aria-label', `Logros y premios. Nivel ${level.level}${count ? `, ${count === 1 ? '1 premio' : `${count} premios`} por abrir` : ''}`);
  }
  paint();
  return button;
}
