// Tessa como compañía, en pantalla: el saludo del inicio, que al tocarlo abre una conversación corta, y su lugar en el podio.
import { playVoice } from '../../audio/index.js';
import { h } from '../../ui/dom.js';
import { look, pose } from '../poses.js';
import { tessaLines } from '../voice.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const exclaim = (occasion) => playVoice(pick(tessaLines(occasion)).file);

/** Va donde está el lema del inicio, sin tapar ni mover los botones. company: js/app/company.js. null si no se la conoce. */
export function greetingBar(company) {
  const say = company.greeting();
  if (!say) return null;
  const words = h('span', {}, say.text), bar = h('button.tessa-hi', { type: 'button', class: say.text ? '' : 'quiet', 'aria-label': say.text ? `Tessa: ${say.text}` : 'Conversar con Tessa' }, h('img', { src: pose(say.pose), alt: '' }), words);
  if (!say.text) words.textContent = 'Conversar';
  bar.addEventListener('click', () => { exclaim('llega'); openTalk(company, bar); });
  return bar;
}

/** Sólo se abre si se la toca. Una pregunta, tres respuestas y lo que ella contesta. */
function openTalk(company, opener) {
  const talk = company.talk(), text = h('p', { role: 'status' }, talk.text), face = h('img', { src: look(talk.replies ? 'hola' : 'pulgar'), alt: 'Tessa' });
  const close = (label) => h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, label);
  const answers = h('div.tessa-answers', {}, talk.replies ? talk.replies.map((r) => h('button.btn.soft.big', { type: 'button', on: { click: () => {
    company.answer(talk.id, r.id);
    text.textContent = r.back;
    face.src = look(r.mood ?? 'pulgar');
    answers.replaceChildren(close('¡A jugar!'));
  } } }, r.text)) : close('¡A jugar!'));
  const dlg = h('dialog.tessa-talk', { 'aria-label': 'Conversación con Tessa' }, h('div.visit-art', { 'aria-hidden': 'true' }, face), h('div.visit-words', {}, text, answers));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { dlg.remove(); opener.focus({ preventScroll: true, focusVisible: false }); });
  document.body.append(dlg);
  dlg.showModal();
}

/** En el podio, junto a los botones. say: { text, pose } o null. */
export const farewellLine = (say) => !!say && h('p.tessa-bye', {}, h('img', { src: pose(say.pose), alt: 'Tessa' }), h('span', {}, say.text));
