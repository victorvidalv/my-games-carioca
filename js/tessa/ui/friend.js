// Tessa como compañía, en pantalla: los sábados, su lugar en el inicio, que al tocarlo abre una conversación corta; y lo que dice al terminar una partida.
import { hushVoice, playVoice } from '../../audio/index.js';
import { h } from '../../ui/dom.js';
import { look, pose } from '../poses.js';

/** Va donde está el lema del inicio, sin tapar ni mover los botones. company: js/app/company.js. null si no está. */
export function greetingBar(company) {
  const say = company.greeting();
  if (!say) return null;
  const words = h('span', {}, say.text), bar = h('button.tessa-hi', { type: 'button', class: say.text ? '' : 'quiet', 'aria-label': say.text ? `Tessa: ${say.text}` : 'Conversar con Tessa' }, h('img', { src: pose(say.pose, say.wear), alt: '' }), words);
  if (!say.text) words.textContent = 'Conversar';
  bar.addEventListener('click', () => openTalk(company, bar));
  return bar;
}

/** En ese mismo lugar, los días sin evento: lo que deja dicho (company.quiet), o null. Se lee; si habla de una carta, tocarla abre el buzón. */
export function quietBar(say, onLetters) {
  if (!say) return null;
  const body = [h('img', { src: pose(say.pose), alt: 'Tessa' }), h('span', {}, say.text)];
  return say.kind === 'carta' ? h('button.tessa-hi', { type: 'button', on: { click: onLetters } }, body) : h('p.tessa-hi', {}, body);
}

/** Sólo se abre si se la toca. Una pregunta, tres respuestas y lo que ella contesta, todo con su voz. Al cerrar, se calla. */
function openTalk(company, opener) {
  const talk = company.talk(), { wear } = company, text = h('p', { role: 'status' }, talk.text), face = h('img', { src: look(talk.replies ? 'hola' : 'pulgar', wear), alt: 'Tessa' });
  const close = (label) => h('button.btn.solid.big', { type: 'button', autofocus: true, on: { click: () => dlg.close() } }, label);
  const answers = h('div.tessa-answers', {}, talk.replies ? talk.replies.map((r) => h('button.btn.soft.big', { type: 'button', on: { click: () => {
    company.answer(talk.id, r.id);
    text.textContent = r.back;
    playVoice(r.file);
    face.src = look(r.mood, wear);
    answers.replaceChildren(close('¡A jugar!'));
  } } }, r.text)) : close('¡A jugar!'));
  const dlg = h('dialog.tessa-talk', { 'aria-label': 'Conversación con Tessa' }, h('div.visit-art', { 'aria-hidden': 'true' }, face), h('div.visit-words', {}, text, answers));
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { hushVoice(); dlg.remove(); opener.focus({ preventScroll: true, focusVisible: false }); });
  document.body.append(dlg);
  dlg.showModal();
  playVoice(talk.file);
}

/** Al terminar una partida, junto a los botones. say: { text, pose, wear }, o { text, away } si es un mensaje que manda de viaje; o null. */
export const farewellLine = (say) => !!say && h('p.tessa-bye', { class: say.away ? 'away' : '' }, h('img', { src: pose(say.pose, say.wear ?? undefined), alt: 'Tessa' }), h('span', {}, say.away && h('small', {}, 'Mensaje de Tessa'), say.text));
