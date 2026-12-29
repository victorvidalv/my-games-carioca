// Tessa habla: ella en grande sobre la ciudad, una línea a la vez, y al otro lado el rival que nombra. Se avanza con «Continuar» o tocando donde sea.
import { h } from '../../../ui/dom.js';
import { getCharacter, portrait } from '../../../people/characters.js';
import { looks } from '../../../tessa/poses.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const PACE = 16; // ms por letra

/** lines: [{ text, mood, about, cue, voice }] (tessa/coach.js). city: la de la fecha. tag: qué se lee arriba. turn: su número, para turnar las imágenes. scene: qué se ve detrás, en vez de la ciudad (cover.js) · last: qué dice el botón en la última línea. say(línea): su voz al empezarla, o silencio si no trae; sin línea, se calla. done: al terminar o saltar. */
export function showTalk(root, { lines, city, tag, turn, scene = null, last = 'Continuar', say, done }) {
  const faces = looks(lines.map((x) => x.mood), city.wear, turn);
  const tessa = h('img.tessa', { alt: '' }), rival = h('div.about', { 'aria-hidden': 'true' }), said = h('span'), rest = h('span.unsaid', { 'aria-hidden': 'true' }), loud = h('p.sr-only', { role: 'status' });
  const next = h('button.btn.solid', { type: 'button' }, 'Continuar'), skip = h('button.btn.soft.skip', { type: 'button' }, 'Saltar');
  const steps = h('i.steps', { 'aria-hidden': 'true' }, lines.map(() => h('i')));
  const screen = h('section.coach-talk', { class: scene ? 'tour-cover' : '', style: city.id && `--city:url(../img/tour/${city.id}.webp)` }, scene,
    h('header', {}, h('h1', {}, tag), skip), rival, tessa,
    h('div.talk-box', {}, h('b.speaker', {}, 'Tessa'), h('p', { 'aria-hidden': 'true' }, said, rest), loud, h('footer', {}, steps, next)));
  let at = -1, timer = 0, finished = false;
  for (const src of [...faces, ...lines.filter((x) => x.about).map((x) => portrait(x.about))]) new Image().src = src;

  const all = () => { clearInterval(timer); timer = 0; said.textContent = lines[at].text; rest.textContent = ''; };
  const end = () => { if (finished) return; finished = true; clearInterval(timer); say(); done(); };
  const show = () => {
    const { text, about } = lines[at], before = rival.dataset.id ?? '';
    say(lines[at]);
    if (at === lines.length - 1) next.textContent = last;
    if (tessa.getAttribute('src') !== faces[at]) { tessa.src = faces[at]; if (!calm.matches) tessa.animate([{ transform: 'translateY(10px) scale(.985)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3, 1.6, .5, 1)' }); }
    if (before !== (about ?? '')) {
      rival.dataset.id = about ?? '';
      const c = about && getCharacter(about);
      rival.replaceChildren(...(c ? [h('figure', { style: `--c:${c.color}` }, h('img', { src: portrait(c.id), alt: '' }), h('figcaption', {}, c.name))] : []));
    }
    [...steps.children].forEach((x, i) => { x.className = i <= at ? 'on' : ''; });
    loud.textContent = text;
    if (calm.matches) return all();
    let n = 0;
    said.textContent = ''; rest.textContent = text;
    timer = setInterval(() => {
      if (!screen.isConnected) return clearInterval(timer);
      n += 1;
      said.textContent = text.slice(0, n); rest.textContent = text.slice(n);
      if (n >= text.length) all();
    }, PACE);
  };
  const forward = () => {
    if (timer) return all(); // el primer toque termina de escribir la línea
    if (++at >= lines.length) return end();
    show();
  };
  skip.addEventListener('click', (e) => { e.stopPropagation(); end(); });
  screen.addEventListener('click', forward);
  root.replaceChildren(screen);
  next.focus({ preventScroll: true, focusVisible: false });
  forward();
}
