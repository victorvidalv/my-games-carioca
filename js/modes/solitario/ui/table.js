// La pantalla donde se juega: junta la mesa (board.js), la partida (game.js), las pistas (guide.js), el reloj y los avisos de cada modo.
import { announceLine } from './luisa.js';
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { hushVoice, play } from '../../../audio/index.js';
import { dateOf } from '../daily.js';
import { dareText } from '../dares.js';
import { Guide } from '../guide.js';
import { LEVELS, MODES } from '../levels.js';
import { cardsOf, colMove, homeKey, KING, readMove, suitOf } from '../rules.js';
import { bestFor } from '../tap.js';
import { adviceOf, clock, moves, spokenClock } from '../words.js';
import { Board, TRAVEL_MS } from './board.js';
import { cascade } from './cascade.js';
import { showOptions, showOut, showWon } from './end.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const TICK_MS = 200, KEEP_MS = 10000, SAY_MS = 6500; // cada cuánto avanza el reloj y se guarda; cuánto se queda un aviso
const DEAL_STEP = 36, FINISH_STEP = 95;
const COMPANY = 3, STILL_MS = 45000, CLOSE = 30; // Tessa: cuántas veces habla, cuánto rato sin jugar y con cuántas cartas arriba se entusiasma
const FEW = 10, MINUTE = 60000; // cuándo se avisa que queda poco
const NEAR = 36; // cartas en sus casas, de 52, para poder decir «estuviste cerca»

const moveOf = ({ from, at, count = 1 }, to) => (from === 'stock' ? 'd' : `${from === 'waste' ? 'w' : from === 'home' ? homeKey(at) : ''}${from === 'col' ? (to === 'h' ? `${at}h` : colMove(at, to, count)) : to}`);

export class SoloTable {
  /** on: { save(partida), playing(partida), won(partida) → { record, best, gains }, exit(), other(), again() }. fresh: recién repartida. greet: qué dice Luisa al empezar, o null. tessa(ocasión): lo que exclama Tessa, { text, face }, o null. */
  constructor(root, game, { on, fresh, greet, tessa = () => null }) {
    Object.assign(this, { root, game, on, fresh, greet, tessa, company: 0, moved: performance.now() });
    this.guide = new Guide(game);
    this.busy = true; // mientras se reparte, se completa o se celebra no se toca nada
    this.board = new Board({ tap: (place) => this.#tap(place), can: (place, to) => this.#can(place, to), drop: (place, to) => this.#do(moveOf(place, to), true), lift: () => { this.#quiet(); play('lift'); } });
    const tool = (mark, label, click) => h('button.btn.soft', { type: 'button', on: { click } }, icon(mark), h('span', {}, label));
    this.undoButton = tool('back', 'Deshacer', () => this.#undo());
    this.hintButton = tool('idea', 'Pista', () => this.#hint());
    this.meter = h('div.soli-meter');
    this.note = h('div.soli-note', { role: 'status' });
    this.element = h('div.soli', { 'data-mode': game.mode },
      h('header.soli-top', {},
        h('p.soli-title', {}, h('b', {}, game.day ? 'Solitario del día' : MODES[game.mode].name), h('small', {}, `${game.day ? `${dateOf(game.day, 'short')}, ` : ''}${LEVELS[game.level].name}`)), this.meter,
        h('button.btn.soft.soli-help', { type: 'button', 'aria-label': 'Ayuda y opciones', on: { click: () => this.#options() } }, h('span', {}, 'Ayuda', h('i', {}, ' y opciones'))),
        h('button.btn.round-btn', { type: 'button', 'aria-label': 'Salir al inicio', on: { click: () => { this.#save(); this.on.exit(); } } }, icon('exit'))),
      this.board.element,
      h('footer.soli-bar', {}, this.undoButton, this.note, this.hintButton));
    this.keys = (e) => this.#key(e);
    this.hidden = () => { this.#count(); if (document.hidden) this.#save(); };
    this.leaving = () => this.#save();
  }

  async start() {
    this.root.replaceChildren(this.element);
    document.addEventListener('keydown', this.keys);
    document.addEventListener('visibilitychange', this.hidden);
    addEventListener('pagehide', this.leaving);
    this.last = performance.now();
    this.ticking = setInterval(() => this.#tick(), TICK_MS);
    this.#paint();
    await this.board.measured();
    if (this.gone) return;
    this.#save();
    if (this.fresh) await this.#deal();
    else this.board.show(this.game.state, { still: true });
    if (this.gone) return;
    this.busy = false;
    if (this.greet) this.#say(this.greet);
    this.#after();
  }
  destroy() {
    this.gone = true;
    this.guide.forget();
    hushVoice();
    this.board.destroy();
    clearInterval(this.ticking);
    clearTimeout(this.fading);
    document.removeEventListener('keydown', this.keys);
    document.removeEventListener('visibilitychange', this.hidden);
    removeEventListener('pagehide', this.leaving);
    document.querySelector('.cascade')?.remove();
  }

  /** Se reparte por filas, como a mano. */
  async #deal() {
    const { cols } = this.game.state, rows = Array.from({ length: cols.length }, (_, r) => cols.flatMap(({ down, up }) => [...down, ...up][r] ?? [])).flat();
    this.board.gather();
    play('deal', { count: rows.length, step: DEAL_STEP / 1000 });
    await wait(this.board.show(this.game.state, { step: DEAL_STEP, order: rows, ms: 300 }));
  }

  // ── El reloj ────────────────────────────────────────────────────────────

  get #running() { return this.game.started && !this.busy && !document.hidden && !document.querySelector('dialog[open]'); }
  /** Suma lo que pasó desde la última vez, si corría. */
  #count() {
    const now = performance.now(), span = now - this.last;
    this.last = now;
    if (this.#running) this.game.time += Math.min(span, 1000); // un salto más largo es el equipo dormido
  }
  #tick() {
    this.#count();
    this.#paint();
    if (!this.#running) return;
    const { game } = this;
    if (performance.now() - (this.kept ?? 0) > KEEP_MS) this.#save();
    if (performance.now() - this.moved > STILL_MS) { this.moved = performance.now(); if (game.mode !== 'reloj') this.#tessa('calma'); }
    if (game.mode !== 'reloj') return;
    if (game.left <= MINUTE && game.limit > MINUTE * 1.5 && !this.warned) { this.warned = true; this.#say('minuto'); }
    if (game.out) this.#ended();
  }

  // ── Lo que se ve ────────────────────────────────────────────────────────

  /** Los indicadores de cada modo. Sólo Contrarreloj muestra un reloj: los otros se juegan con calma y el tiempo se dice al final. Lo que queda va en grande. */
  #paint() {
    const { game } = this, time = clock(game.mode === 'reloj' ? game.left + 999 * (game.left > 0) : game.time), key = `${game.mode} ${time} ${game.made}`;
    if (key === this.painted) return;
    this.painted = key;
    const ring = (value, unit, label) => {
      const part = game.left / game.limit, low = game.mode === 'reloj' ? game.left <= MINUTE : game.left <= FEW;
      return h('span.soli-left', { style: `--part:${part.toFixed(4)}`, class: low ? 'low' : '', 'aria-label': label }, icon(MODES[game.mode].icon), h('b', {}, value), h('small', {}, unit));
    };
    const made = (unit) => h('span.soli-stat', { 'aria-label': moves(game.made) }, icon('steps'), h('b', {}, String(game.made)), unit && h('small', {}, game.made === 1 ? 'movimiento' : 'movimientos'));
    this.meter.replaceChildren(...(game.mode === 'medido' ? [ring(String(game.left), game.left === 1 ? 'queda' : 'quedan', `Te quedan ${moves(game.left)}`)] : game.mode === 'reloj' ? [ring(time, 'quedan', `Quedan ${spokenClock(game.left)}`), made()] : [made(true)]));
    this.undoButton.disabled = !game.past.length || this.busy;
    this.hintButton.disabled = this.busy;
    if (!this.saying) this.#rest();
  }
  /** Sin nada que decir, la barra recuerda el reto. */
  #rest() {
    const met = this.game.dareState, look = met ? 'met' : met === false ? 'lost' : '';
    if (this.resting === look && this.note.firstChild?.classList?.contains('soli-dare')) return;
    this.resting = look;
    this.note.replaceChildren(h('p.soli-dare', { class: look }, icon(met ? 'check' : met === false ? 'close' : 'flag'), h('span', {}, h('b', {}, met ? 'Reto cumplido: ' : 'Reto: '), dareText(this.game.dare))));
  }
  /** Un aviso en la barra. action: { label, run } para ofrecer algo; entonces se queda hasta que se juegue. */
  #tell(text, action = null) {
    clearTimeout(this.fading);
    this.saying = true;
    this.note.replaceChildren(h('p.soli-says', {}, text, action && h('button.btn.solid', { type: 'button', on: { click: action.run } }, action.label)));
    if (!action) this.fading = setTimeout(() => this.#quiet(true), SAY_MS);
  }
  /** Tessa mira desde el lado: a lo más COMPANY veces por solitario, nunca encima de otro aviso y sin dar pistas. */
  #tessa(occasion) {
    if (this.saying || this.dead || this.company >= COMPANY) return;
    const said = this.tessa(occasion);
    if (!said) return;
    this.company++;
    this.#tell(said.text);
    this.note.firstChild.classList.add('from-tessa');
    this.note.firstChild.prepend(h('img', { src: said.face, alt: 'Tessa' }));
  }
  #say(occasion) { this.#tell(announceLine(occasion)); }
  /** Se quita el aviso y se apaga la pista. talk: sólo el aviso. */
  #quiet(talk = false) {
    clearTimeout(this.fading);
    if (!talk) this.board.calm();
    this.saying = false;
    this.#rest();
  }
  #save() { if (this.over) return; this.kept = performance.now(); this.on.save(this.game); }

  // ── Jugar ───────────────────────────────────────────────────────────────

  #can(place, to) {
    const move = moveOf(place, to), m = readMove(move);
    return !this.busy && !(m.from === 'home' && m.to === 'home') && this.game.can(move);
  }
  /** Tocar mueve sola a la carta. Devuelve si un segundo toque enseguida debe ignorarse. */
  #tap(place) {
    if (this.busy) return true;
    if (place.from === 'stock') { this.#do('d'); return false; } // sacar varias veces seguidas es normal
    if (place.from === 'waste') place = { from: 'waste', count: 1 };
    else if (place.deep || place.from === 'home') return false;
    const { state } = this.game, [card] = cardsOf(state, place);
    if (this.trail?.card !== card) this.trail = { card, been: new Set() };
    const to = bestFor(state, place, this.trail.been);
    this.#quiet();
    if (to === null) { this.board.shake(place); play('error'); return true; }
    if (place.from === 'col') this.trail.been.add(place.at);
    this.#do(moveOf(place, to));
    return true;
  }

  #do(move, dropped = false) {
    const { game, board } = this;
    if (this.busy) return;
    if (!game.started) this.last = performance.now(); // el reloj parte con la primera jugada
    const what = game.play(move);
    if (!what) return void board.show(game.state);
    this.guide.moved(move);
    this.moved = performance.now();
    if (!dropped) this.#quiet(); else this.#quiet(true);
    if (move !== 'd' && this.trail?.card !== what.cards[0]) this.trail = null;
    const { to } = readMove(move);
    if (what.recycled) play('sort');
    else if (what.drawn) play('draw');
    else play(to === 'home' ? 'add' : 'place');
    if (what.turned !== null && what.turned !== undefined) setTimeout(() => play('flip'), 130);
    board.show(game.state, what.drawn ? { step: 55, order: what.cards } : {});
    if (to === 'home') setTimeout(() => board.glow(what.cards[0]), dropped ? 60 : TRAVEL_MS - 40);
    this.on.playing(game);
    this.#save();
    this.#after();
  }

  #undo() {
    const { game, board } = this;
    if (this.busy || !game.undo()) return;
    this.trail = null;
    this.guide.forget();
    this.dead = null;
    this.#quiet();
    play('release');
    board.show(game.state);
    this.#save();
    this.#after(false);
  }

  /** Después de cada cambio: ¿está listo, se acabó lo que había o ya no hay salida? */
  async #after(moved = true) {
    const { game } = this;
    this.painted = null;
    this.#paint();
    if (game.won) return this.#won();
    const rest = game.finish();
    if (rest) return this.#complete(rest);
    if (game.out) return this.#ended();
    if (moved && game.mode === 'medido' && game.left === FEW) this.#say('pocos');
    if (moved && await this.guide.isStuck() && !this.busy) return this.#lost();
    const up = game.state.homes.reduce((a, b) => a + b, 0);
    if (moved && up >= CLOSE && !this.close) { this.close = true; this.#tessa('casi'); }
  }

  // ── Ayudas ──────────────────────────────────────────────────────────────

  async #hint() {
    if (this.busy || this.thinking) return;
    const { game } = this;
    this.thinking = true;
    this.#quiet();
    const slow = setTimeout(() => this.#tell('Mirando las cartas…'), 250), found = await this.guide.hint();
    clearTimeout(slow);
    this.thinking = false;
    if (!found || this.gone || this.busy) return void (this.gone || this.#quiet());
    if (found.lost) return this.#lost();
    game.hints++;
    this.#save();
    play('turn');
    const m = readMove(found.move);
    this.board.suggest(m, m.to === 'home' ? 'h' : m.into);
    this.#tell(adviceOf(game.state, found.move));
  }
  /** Ya no hay forma de ganar desde aquí: se dice en voz alta una sola vez, y se ofrece volver hasta donde sí se podía. */
  #lost() {
    this.#tell(this.dead ??= announceLine('trabado'), { label: 'Volver', run: () => this.#goBack() });
  }
  async #goBack() {
    if (this.busy) return;
    this.busy = true;
    this.#tell('Buscando dónde…');
    const back = await this.guide.wayBack();
    this.busy = false;
    if (!back || this.gone) return;
    const { game, board } = this;
    if (game.undo(back.steps)) this.guide.forget();
    this.dead = null;
    back.keep();
    play('sort');
    board.show(game.state, { ms: 420 });
    this.#tell(`Volviste ${back.steps} ${back.steps === 1 ? 'jugada' : 'jugadas'}: desde aquí se puede`);
    this.#save();
    this.painted = null;
    this.#paint();
  }

  // ── El final ────────────────────────────────────────────────────────────

  /** Todo está a la vista: las que faltan suben solas. Si el juego se cierra en medio, al volver se completa de nuevo. */
  async #complete(rest) {
    const { game, board } = this;
    this.busy = true;
    this.over = true; // desde aquí no se guarda: lo que cuenta es cómo estaba al resolverla
    this.board.release();
    this.painted = null;
    this.#paint();
    await wait(calm.matches ? 0 : 420);
    this.#tell('Todo a la vista: las que faltan suben solas');
    let step = 0;
    for (const move of rest) {
      if (this.gone) return;
      const { cards } = game.play(move, true);
      board.show(game.state, { ms: 230 });
      if (move === 'd') { if (cards.length) play('draw'); } else { play('count', { step: Math.min(step++, 12) }); board.glow(cards[0]); }
      if (!calm.matches) await wait(move === 'd' ? FINISH_STEP * .7 : FINISH_STEP);
    }
    await wait(calm.matches ? 0 : 260);
    if (!this.gone) this.#won();
  }

  async #won() {
    this.busy = this.over = true;
    const { game, board } = this, how = this.on.won(game);
    this.painted = null;
    this.#paint();
    play('finale');
    this.#tell(announceLine(how.record.time || how.record.moves ? 'record' : game.dareState ? 'reto' : 'gana'));
    if (!calm.matches && !document.hidden) { await wait(250); await cascade(board, () => play('release')); }
    if (this.gone) return;
    const next = await showWon(game, how);
    if (!this.gone) next === 'other' ? this.on.other() : this.on.exit();
  }

  /** Se acabaron los movimientos o el tiempo. */
  async #ended() {
    this.busy = true;
    this.board.release();
    this.#save();
    this.board.show(this.game.state);
    play('lose');
    this.#tell(announceLine(this.game.state.homes.reduce((a, b) => a + b, 0) >= NEAR ? 'cerca' : 'pierde'));
    await wait(500);
    const choice = await showOut(this.game);
    if (this.gone) return;
    if (choice === 'free') {
      this.game.unlimit();
      this.element.dataset.mode = this.game.mode;
      this.element.querySelector('.soli-title b').textContent = MODES[this.game.mode].name;
      this.busy = false;
      this.last = performance.now();
      this.#quiet();
      this.#save();
      return this.#after(false);
    }
    if (choice === 'home') return this.on.exit(true);
    if (choice === 'again') this.on.again(); else this.on.other();
  }

  async #options() {
    if (this.busy) return;
    const choice = await showOptions(this.game);
    this.last = performance.now();
    if (this.gone || choice === 'stay') return;
    if (choice === 'again') this.on.again(); else this.on.ask();
  }

  #key(e) {
    if (e.target.closest?.('dialog') || document.querySelector('dialog[open]') || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === 'z') this.#undo();
    else if (e.ctrlKey || e.metaKey) return;
    else if (key === 'h' || key === 'p') this.#hint();
    else if (key === 'd' || (key === ' ' && !e.target.closest?.('button'))) this.#tap({ from: 'stock' });
    else return;
    e.preventDefault();
  }
}
