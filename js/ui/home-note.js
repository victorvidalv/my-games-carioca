// Aviso corto del inicio: dice qué viene, no pide nada y se va solo. Va bajo «Jugar», en el lugar del segundo botón; si ese lugar está ocupado, bajo el lema o, mientras dura, en el lugar de lo que dice Tessa.
import { h } from './dom.js';
import { icon } from './icons.js';

const STAY_MS = 6000, LEAVE_MS = 400;

/** note: { icon, text }. */
export function homeNote(root, note) {
  const cover = root.querySelector('.menu .cover');
  if (!cover) return;
  const el = h('p.home-note', { role: 'status' }, icon(note.icon), h('span', {}, note.text)), go = cover.querySelector('.go:not([hidden])'), hers = cover.querySelector('.tessa-hi');
  if (go?.children.length === 1) go.append(el); else if (hers) hers.append(el); else cover.querySelector('.motto').after(el);
  setTimeout(() => el.classList.add('leaving'), STAY_MS);
  setTimeout(() => el.remove(), STAY_MS + LEAVE_MS);
}
