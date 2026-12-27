// La pantalla de las cartas: el sobre recién llegado, la postal, lo que dice por detrás y qué contestarle; y el atado con las que ya se leyeron, para volver a ellas.
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { play } from '../../audio/index.js';
import { envelope } from './envelope.js';

const art = (id) => `img/letters/${id}.webp`;
const WEEK = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const TURN_MS = 260, OPEN_MS = 1600;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((ok) => setTimeout(ok, calm() ? 0 : ms));

export class LettersScreen {
  /** letters: ../index.js. name: el de quien juega, o ''. onExit(): volver al inicio. */
  constructor(root, letters, { name, onExit }) { Object.assign(this, { root, letters, name, onExit }); }
  start() { const { mail } = this.letters; if (mail.waiting === null) this.#pile(); else this.#arrived(); }
  destroy() {}

  #show(name, title, back, ...body) {
    const screen = h(`section.letters.${name}`, { 'aria-label': 'Cartas de Tessa' },
      h('header', {}, h('button.btn.round-btn', { type: 'button', 'aria-label': back.label, on: { click: back.go } }, icon(back.icon)), h('h1', {}, title), h('span')), body);
    this.root.replaceChildren(screen);
    return screen;
  }
  #home = { label: 'Volver al inicio', icon: 'home', go: () => this.onExit() };

  /** Llegó una: el sobre en la mesa. Al tocarlo se abre y sale la postal. */
  #arrived() {
    const slot = h('img', { alt: '' });
    const button = h('button.sealed', { type: 'button', 'aria-label': 'Abrir la carta de Tessa', on: { click: async () => {
      button.disabled = true;
      const i = this.letters.open(), { id } = this.letters.read(i); // queda leída aunque se cierre el juego a la mitad
      slot.src = art(id);
      await slot.decode().catch(() => {});
      play('flip');
      screen.classList.add('opening');
      await wait(OPEN_MS);
      if (screen.isConnected) this.#card(i, true);
    } } }, envelope(h('span.slip', {}, slot), h('b.to', {}, this.name ? `Para ${this.name}` : 'Para ti')));
    const screen = this.#show('arrived', 'Llegó una carta de Tessa', this.#home, h('div.desk', {}, button, h('p.tip', {}, 'Tócala para abrirla')));
  }

  /** Una carta: primero la postal; al darla vuelta, el mensaje. fresh: recién sacada del sobre. */
  #card(i, fresh = false) {
    const letter = this.letters.read(i), { id, place, country } = letter, when = new Date(letter.at);
    const front = h('button.leaf.shown', { type: 'button', 'aria-label': `Postal de ${place}, ${country}. Dar vuelta`, on: { click: () => turn(true) } }, h('img', { src: art(id), alt: `Tessa en ${place}` }), h('span.where', {}, h('strong', {}, place), h('small', {}, country)));
    const words = h('div.words', {}, h('p.hello', {}, letter.hello), letter.back && h('p', {}, letter.back), letter.story.map((x) => h('p', {}, x)), h('p.signed', {}, h('small', {}, 'Un abrazo,'), 'Tessa', letter.also && h('small', {}, letter.also)), letter.recall && h('p.ps', {}, `P. D.: ${letter.recall}`), h('p.ps.after', { hidden: !letter.after }, letter.after));
    const back = h('div.leaf.written', {}, words, h('div.rim', {},
      h('span.stamp', { style: `--art:url(../${art(id)})` }), h('span.postmark', {}, h('i', {}, place), h('b', {}, `${when.getDate()} ${MONTHS[when.getMonth()]}`)),
      h('p.address', {}, h('span', {}, this.name || 'Mi amiga'), h('span', {}, 'Donde sea que estés'))));
    const card = h('div.postal', { class: fresh ? 'from-envelope' : '' }, front), foot = h('footer'), screen = this.#show('reading', place, i === this.letters.mail.read - 1 && fresh ? this.#home : { label: 'Ver todas las cartas', icon: 'back', go: () => this.#pile() }, h('div.desk', {}, card), foot);
    let written = false;

    /** Le da vuelta: se angosta hasta desaparecer y vuelve por el otro lado. Así funciona igual en todos los navegadores. */
    const turn = async (to) => {
      if (card.classList.contains('turning')) return;
      card.classList.remove('from-envelope');
      card.classList.add('turning');
      play('flip');
      await wait(TURN_MS);
      card.replaceChildren(to ? back : front);
      written = to;
      if (to) fit(words);
      paintFoot();
      card.classList.remove('turning');
    };
    const paintFoot = () => {
      const flip = h('button.btn.big', { type: 'button', class: written ? 'soft' : 'solid', on: { click: () => turn(!written) } }, written ? 'Ver la postal' : 'Leer la carta');
      if (!written) return foot.replaceChildren(flip);
      const now = this.letters.read(i), { on } = this.letters.mail;
      const next = on ? `Tessa te escribe de nuevo el ${WEEK[on.getDay()]}` : now.last ? 'Tessa te escribe apenas tenga noticias' : '';
      if (!now.replies) return foot.replaceChildren(...[now.reply && h('p.sent', {}, icon('check'), `Le contestaste: «${now.reply.say}»`), flip].filter(Boolean));
      foot.replaceChildren(
        h('div.answers', { role: 'group', 'aria-label': 'Contestarle a Tessa' }, now.replies.map((r) => h('button.btn', { type: 'button', 'aria-pressed': String(now.reply?.id === r.id), on: { click: () => reply(r.id) } }, r.say))),
        h('p.soon', {}, [now.reply && !now.last ? 'Tu respuesta va en camino.' : !now.reply && 'Contéstale si quieres.', next && `${next}.`].filter(Boolean).join(' ')), flip);
    };
    /** Tocar la que ya estaba la retira. */
    const reply = (id) => {
      this.letters.answer(this.letters.read(i).reply?.id === id ? null : id);
      play('settle');
      const { after } = this.letters.read(i), ps = words.querySelector('.after');
      ps.hidden = !after;
      ps.textContent = after;
      fit(words);
      paintFoot();
    };
    paintFoot();
    document.fonts?.load('600 20px Caveat').then(() => fit(words)); // la primera vez la letra puede llegar después
    addEventListener('resize', function again() { if (screen.isConnected) fit(words); else removeEventListener('resize', again); });
  }

  /** Las ya leídas, sobre la mesa, y cuándo llega la próxima. */
  #pile() {
    const { read, on, waiting } = this.letters.mail;
    this.#show('bundle', 'Cartas de Tessa', this.#home, h('div.scroller', {}, h('ul', {},
      Array.from({ length: read }, (_, i) => { const { id, place, reply } = this.letters.read(i); return h('li', { style: `--tilt:${[-2, 1.4, -.8, 2.2, -1.6][i % 5]}deg` }, h('button', { type: 'button', 'aria-label': `Carta desde ${place}`, on: { click: () => { play('lift'); this.#card(i); } } }, h('img', { src: art(id), alt: '', loading: 'lazy' }), h('strong', {}, place), reply && h('small', {}, icon('check'), 'Contestada'))); }),
      waiting !== null ? h('li.coming', {}, h('button', { type: 'button', on: { click: () => this.#arrived() } }, envelope(), h('strong', {}, 'Llegó otra')))
        : h('li.coming', {}, h('div', {}, envelope(), h('strong', {}, 'La próxima'), h('small', {}, on ? `Llega el ${WEEK[on.getDay()]}` : 'Apenas tenga noticias'))))));
  }
}

/** La letra más grande con que cabe el mensaje, sin bajar de lo que se lee bien: si aun así no cabe, se desliza. */
function fit(words) {
  if (!words.isConnected) return;
  words.style.removeProperty('--hand');
  const top = parseFloat(getComputedStyle(words).getPropertyValue('--hand-max')) || 30, low = parseFloat(getComputedStyle(words).getPropertyValue('--hand-min')) || 21;
  for (let size = top; size >= low; size -= .5) { words.style.setProperty('--hand', `${size}px`); if (words.scrollHeight <= words.clientHeight + 1) return; }
}
