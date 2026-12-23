// Aviso breve que no interrumpe.
import { h } from './dom.js';

export function toast(text, ms = 4500) {
  document.querySelector('.toast')?.remove();
  const el = h('div.toast', { role: 'status' }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}
