// Dibuja la mesa a partir de un modelo; no toma decisiones de juego.
import { h, $ } from './dom.js';
import { icon } from './icons.js';
import { spoken, standing } from './points.js';
import { GROUP_NAMES } from '../engine/rules.js';
import { cardName, rankLabel, SUITS } from '../engine/cards.js';
import { picture, handCard, jokerNote, meldCards, avatar } from './card-view.js';
import { snapshot, travel, turnOver, dealTo } from './anim.js';

const btn = (cls, ic, label, fn, props = {}) => h(`button.btn.${cls}`, { type: 'button', on: { click: fn }, ...props }, ic && icon(ic), label);

/** Los tres pasos de cada turno. */
const STEPS = ['Saca', 'Baja', 'Bota'];
/** Una carta escrita, para contar jugadas en poco espacio. */
const tiny = (c) => (c.joker ? h('b.tiny', {}, 'Joker') : h('b.tiny', { class: SUITS[c.suit].color }, rankLabel(c.rank) + SUITS[c.suit].symbol));
const written = (c) => (c.joker ? 'joker' : cardName(c));
/** Cartas que caben en un grupo al bajarse. */
const sizeOf = (type) => ({ trio: 3, escala: 4 }[type] ?? 13);
/** Lo que se ha visto hacer a un jugador: si se bajó y qué tomó y botó en su último turno. last: nadie ha jugado después. */
function whatDid({ history, downTurn }, player) {
  const moves = history.filter((x) => x.type !== 'reshuffle'), his = moves.filter((x) => x.player === player);
  const threw = his.at(-1)?.type === 'discard' ? his.at(-1) : null, took = his.at(threw ? -2 : -1); // sin botar todavía, va a medio turno
  return { down: downTurn[player] !== null, threw: threw?.card, took: took?.type === 'take' ? took.card : null, last: moves.at(-1)?.player === player };
}
const dots = () => h('span.dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));

/** Algo más que decir de quien juega ahí, si su fila lo trae. */
const tagOf = (row) => row.tag && h('span.tag', { class: row.far ? 'far' : '' }, row.tag);

export class TableView {
  constructor(root, on) {
    this.on = on;
    const e = this.el = {
      round: h('button.round', { type: 'button', 'aria-label': 'Ver puntajes', on: { click: on.scores } }),
      seats: h('div.seats'),
      piles: h('section.piles', { 'data-drop': 'discard', 'aria-label': 'Mazo y pozo' }),
      felt: h('section.felt', { 'data-drop': 'table', 'aria-label': 'Combinaciones en la mesa' }),
      builder: h('section.builder', { 'aria-label': 'Zona para armar tu jugada' }),
      me: h('div.me'),
      prompt: h('p.prompt', { role: 'status' }),
      discard: btn('solid', 'drop', 'Botar', on.discard, { hidden: true }),
      rack: h('section.rack', { 'data-drop': 'hand', 'aria-label': 'Tu mano' }),
    };
    this.root = h('div.table', {},
      h('header.top', {}, e.round, e.seats, btn('round-btn', 'exit', null, on.exit, { 'aria-label': 'Guardar y salir', title: 'Guardar y salir' })),
      h('div.middle', {}, e.piles, e.felt),
      e.builder,
      h('div.bar', {}, e.me, e.prompt,
        h('div.bar-tools', {}, e.discard,
          h('div.sorter', { role: 'group', 'aria-label': 'Ordenar tu mano' }, h('small', { 'aria-hidden': 'true' }, 'Ordenar'),
            h('button', { type: 'button', on: { click: () => on.sort('suit') }, 'aria-label': 'Ordenar por pinta' }, '♠\uFE0E ', h('i', {}, '♥\uFE0E')),
            h('button', { type: 'button', on: { click: () => on.sort('rank') }, 'aria-label': 'Ordenar por número' }, '1 2 3')))),
      e.rack);
    root.replaceChildren(this.root);
    this.resize = new ResizeObserver(() => this.#fit(true));
    this.resize.observe(e.felt);

    this.root.addEventListener('click', (ev) => {
      const card = ev.target.closest('[data-card]');
      if (card) return on.card(Number(card.dataset.card));
      if (ev.target.closest('.btn, .sorter')) return;
      const zone = ev.target.closest('[data-tap]');
      if (zone) return on.zone(zone.dataset.tap);
      if (ev.target.closest('.rack')) on.zone('hand');
    });
    this.root.addEventListener('keydown', (ev) => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('div[data-tap]')) {
        ev.preventDefault();
        on.zone(ev.target.dataset.tap);
      }
    });
  }

  destroy() { this.resize.disconnect(); }

  /** Etapas de la apertura: 'undealt' oculta manos y mazo; 'unflipped', la primera carta del pozo; 'secret', qué toca en la ronda. */
  stage(...names) { for (const n of ['undealt', 'unflipped', 'secret']) this.root.classList.toggle(n, names.includes(n)); }

  /** Rectángulo en pantalla de 'stock', 'discard' o 'seat:n'. */
  rect(ref) {
    const [kind, id] = ref.split(':');
    const el = $(kind === 'seat' ? `[data-seat="${id}"] .count` : `.pile-${kind}`, this.root);
    return el?.getBoundingClientRect() ?? null;
  }
  elementsOf(ids) { return ids.map((id) => $(`[data-card="${id}"]`, this.root)?.parentElement).filter(Boolean); }
  ghost(cards) {
    const wrap = h('div');
    cards.forEach((c, i) => { const el = h('div', {}, picture(c)); el.style.setProperty('--i', i - (cards.length - 1) / 2); wrap.append(el); });
    return wrap;
  }

  /** motion: { origins, delays, reveal, deal } — de dónde viene cada carta en este repintado. */
  render(m, motion) {
    const before = snapshot(this.root);
    const focus = document.activeElement?.dataset?.card ?? null;
    this.#top(m); this.#piles(m); this.#felt(m); this.#builder(m); this.#bar(m);
    this.el.rack.replaceChildren(h('div.rack-cards', { 'data-sortable': '' }, m.rack.map((c) => this.#card(c, m, { useful: m.useful.has(c.id) ? (m.canAdd ? 'now' : 'later') : null }))));
    this.#fit();
    if (focus !== null) $(`[data-card="${focus}"]`, this.root)?.focus({ preventScroll: true });

    const { origins, delays } = motion;
    if (motion.deal) {
      const stock = this.rect('stock');
      m.rack.forEach((c, i) => { origins.set(c.id, stock); delays.set(c.id, i * 45); });
      dealTo([...this.root.querySelectorAll('.count')], stock);
    }
    travel(this.root, before, origins, delays);
    if (motion.reveal !== null) turnOver($(`[data-card="${motion.reveal}"] img`, this.root));
  }

  #card(c, m, { note = null, useful = null } = {}) { return handCard(c, { note, useful, selected: m.selected.has(c.id), fresh: c.id === m.fresh }); }

  #top({ state, round, ranking, me, thinking, label, place, aside }) {
    this.el.round.replaceChildren(h('small', {}, place && h('b', {}, place), label ?? h('span', {}, h('i', {}, 'Ronda '), `${state.roundIndex + 1}/${state.rounds.length}`), icon('scores')), h('strong', {}, round.name));
    this.el.seats.replaceChildren(...state.players.flatMap((p, i) => {
      if (i === me) return [];
      const n = state.hands[i].length, row = ranking.find((x) => x.player === i);
      const { down, took, threw, last } = whatDid(state, i), busy = thinking === i, gone = aside?.[i];
      const heard = [gone, `${n} ${n === 1 ? 'carta' : 'cartas'}`, row.tag, spoken(row), down && 'se bajó', took && `tomó ${written(took)} del pozo`, threw && `botó ${written(threw)}`];
      return [h('div.seat', { 'data-seat': i, class: `${state.turn === i ? 'active' : ''} ${n <= 2 ? 'close' : ''} ${busy ? 'thinks' : ''} ${last ? 'last' : ''} ${gone ? 'gone' : ''}`, 'aria-label': `${p.name}: ${heard.filter(Boolean).join(', ')}` },
        h('div.face', {}, avatar(p), tagOf(row)),
        h('div.info', {}, h('div.who', {}, h('strong', {}, p.name), standing(row)),
          gone ? h('div.did', {}, h('span.why', {}, gone)) : h('div.did', { class: down ? 'is-down' : '' }, down && h('span.down-chip', {}, icon('check'), 'Se bajó'),
            busy ? h('span.move', {}, took && !threw ? ['Tomó ', tiny(took)] : !down && 'Pensando', dots())
              : threw && h('span.move', {}, took && !down && h('span.took', {}, 'Tomó ', tiny(took), ', '), h('span.threw', {}, took && !down ? 'botó ' : 'Botó '), tiny(threw)))),
        h('div.count', {}, h('b', {}, String(n)), h('small', {}, n === 1 ? 'carta' : 'cartas')))];
    }));
  }

  /** Bajo el pozo: de quién es la carta o, con una elegida, que ahí se bota. */
  #pozoLine({ state, me, myTurn, canDiscard }) {
    if (canDiscard) return h('b.here', {}, 'Botar aquí');
    const { player = -1 } = state.history.findLast((x) => x.type === 'discard') ?? {};
    if (!state.discard.length || player < 0 || (myTurn && state.phase === 'play')) return 'Pozo';
    return player === me ? 'La botaste tú' : ['De ', h('b', {}, state.players[player].name)];
  }

  #piles(m) {
    const { state, myTurn, canDiscard } = m;
    const top = state.discard.at(-1), under = state.discard.slice(-3, -1);
    const depth = Math.ceil(state.stock.length / 18);
    this.el.piles.classList.toggle('drawing', myTurn && state.phase === 'draw');
    this.el.piles.classList.toggle('dropping', canDiscard);
    this.el.piles.replaceChildren(
      h('div.pile-box', {},
        h('button.pile.pile-stock', { type: 'button', 'data-drag': 'stock', 'data-tap': 'stock', 'aria-label': `Mazo, ${state.stock.length} cartas`, style: `--d:${depth}` },
          Array.from({ length: depth }, (_, i) => h('i.layer', { style: `--l:${depth - i}` })), picture(null)),
        h('span', {}, 'Mazo ', h('b', {}, String(state.stock.length)))),
      h('div.pile-box', {},
        h('button.pile.pile-discard', { type: 'button', 'data-drag': 'discard', 'data-tap': 'discard', 'aria-label': top ? `Pozo: ${cardName(top)}` : 'Pozo vacío' },
          under.map((c, i) => h('i.under', { style: `--r:${(c.id * 47) % 17 - 8}deg` }, picture(c))),
          top && h('div.top-card', { 'data-cid': top.id }, picture(top))),
        h('span', {}, this.#pozoLine(m))));
  }

  #felt({ state, layOffIds, me }) {
    const owners = state.players.map((p, i) => ({ p, i, melds: state.melds.filter((m) => m.owner === i) })).filter((o) => o.melds.length);
    this.el.felt.classList.toggle('empty', !owners.length);
    this.el.felt.replaceChildren(...(owners.length
      ? owners.map(({ p, i, melds }) => h('div.owner', { class: i === me ? 'mine' : '' },
          h('h3', {}, avatar(p), i === me ? 'Tú' : p.name),
          h('div.melds', {}, melds.map((m) => h('div.meld', {
            'data-drop': `meld:${m.id}`, 'data-tap': `meld:${m.id}`, tabindex: 0, role: 'button',
            'aria-label': `${GROUP_NAMES[m.type]} de ${p.name}`, class: layOffIds.includes(m.id) ? 'fits' : '',
          }, meldCards(m))))))
      : [h('p', {}, 'Nadie se ha bajado todavía')]));
  }

  /** Agranda las bajadas todo lo posible sin que ninguna quede fuera de vista y después las separa con lo que sobre de ancho. */
  #fit(resized = false) {
    const f = this.el.felt, set = (name, value) => f.style.setProperty(name, value);
    // Sin bajadas nuevas ni cambio de tamaño, la medida anterior sigue sirviendo.
    const key = `${f.clientWidth}×${f.clientHeight} ${[...f.querySelectorAll('.melds')].map((o) => [...o.children].map((m) => m.childElementCount)).join('|')}`;
    if (!resized && key === this.fitted) return;
    this.fitted = key;
    const owners = [...f.querySelectorAll('.owner')];
    const fits = () => f.scrollHeight <= f.clientHeight + 1 && f.scrollWidth <= f.clientWidth + 1 && owners.every((o) => o.scrollWidth <= o.clientWidth + 1);
    // Con pocas bajadas las cartas pasan el tamaño de la mano; en una sola fila mientras no haya que achicarlas por eso.
    const grow = () => {
      for (let k = 130; k >= 32; k -= 4) {
        set('--mw', `calc(var(--cw) * ${k / 100})`);
        for (const wrap of ['nowrap', 'wrap']) { set('--wrap', wrap); if (fits()) return true; }
      }
      return false;
    };
    f.classList.remove('scrolls');
    set('--over', '.64');
    if (grow()) for (let o = 22; o <= 64; o += 6) { set('--over', o / 100); if (fits()) break; }
    f.classList.toggle('scrolls', f.scrollHeight > f.clientHeight + 1);
  }

  #builder(m) {
    const { slots, round, down, canLayDown } = m, slotsReady = slots.every((s) => s.status.ok);
    const el = this.el.builder;
    const lack = slots.reduce((n, { cards, status }, i) => n + (status.ok ? 0 : Math.max(0, sizeOf(round.needs[i]) - cards.length)), 0);
    const missing = !lack ? 'Revisa los grupos' : lack === 1 ? 'Falta 1 carta' : `Faltan ${lack} cartas`;
    el.hidden = down;
    if (down) return el.replaceChildren();
    el.replaceChildren(
      h('div.slots', {}, slots.map(({ cards, status }, i) => {
        const type = round.needs[i];
        const size = sizeOf(type);
        const holes = Math.max(0, size - cards.length);
        return h('div.slot', {
          'data-drop': `slot:${i}`, 'data-tap': `slot:${i}`, tabindex: 0, role: 'group', 'aria-label': `${GROUP_NAMES[type]} en armado`,
          class: `${status.ok ? 'ok' : ''} ${cards.length && !status.ok && !/^Falta/.test(status.reason) ? 'bad' : ''}`, style: `--size:${size}`,
        },
          h('div.slot-head', {}, h('strong', {}, GROUP_NAMES[type]), h('small', {}, status.ok ? [icon('check'), 'Listo'] : status.reason)),
          h('div.slot-cards', { 'data-sortable': '' }, cards.map((c) => this.#card(c, m, { note: c.joker ? jokerNote(type, cards, m.state.rules) : null })), Array.from({ length: holes }, () => h('div.hole'))));
      })),
      h('div.actions', {},
        btn('solid.big', null, slotsReady ? 'Bajarme' : h('span', {}, 'Bajarme', h('small', {}, missing)), this.on.layDown, { disabled: !canLayDown, 'data-drag': 'laydown' }),
        h('div.pair', {},
          btn('soft', 'idea', 'Sugerir', this.on.suggest),
          btn('soft', 'back', null, this.on.clear, { 'aria-label': 'Devolver cartas al atril', title: 'Devolver al atril', disabled: !slots.some((s) => s.cards.length) }))));
  }

  #bar({ prompt, state, ranking, me, canDiscard }) {
    const e = this.el;
    const row = ranking.find((x) => x.player === me);
    const key = `${state.players[me].character} ${state.players[me].name} ${row.total} ${row.cup} ${row.wins}`;
    if (e.me.dataset.key !== key) {
      e.me.dataset.key = key;
      e.me.replaceChildren(avatar(state.players[me]) ?? '', h('div', {}, h('strong', {}, state.players[me].name), h('div.my-points', {}, tagOf(row), standing(row))));
    }
    e.me.classList.toggle('active', state.turn === me);
    e.discard.hidden = !canDiscard;
    const now = JSON.stringify(prompt);
    if (e.prompt.dataset.key !== now) {
      e.prompt.dataset.key = now;
      e.prompt.replaceChildren(...this.#guide(prompt, state.players));
      e.prompt.animate?.([{ opacity: 0, transform: 'translateY(5px)' }, {}], { duration: 180, easing: 'ease-out' });
    }
    e.prompt.className = `prompt ${prompt.notice ? 'brief' : ''} ${prompt.bad ? 'bad' : ''}`;
  }

  /** En tu turno, los tres pasos con el de ahora escrito completo; un aviso deja sólo el número del paso. En el de otro, quién juega. */
  #guide({ step, text, notice, who }, players) {
    const number = (i) => h('i', { 'aria-hidden': 'true' }, String(i + 1));
    if (step === undefined) return [who !== undefined && avatar(players[who]), h('span.say', {}, notice ?? text)].filter(Boolean);
    if (notice) return [h('span.step.now', {}, number(step)), h('span.say', {}, notice)];
    return STEPS.map((name, i) => h('span.step', { class: i === step ? 'now' : '', 'aria-hidden': i === step ? null : 'true' }, i < step ? icon('check') : number(i), h('b', {}, i === step ? text : name)));
  }
}
