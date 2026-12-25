// Dibuja la mesa a partir de un modelo; no toma decisiones de juego.
import { h, $ } from './dom.js';
import { icon } from './icons.js';
import { cup, spoken } from './points.js';
import { GROUP_NAMES } from '../engine/rules.js';
import { cardName } from '../engine/cards.js';
import { picture, handCard, jokerNote, meldCards, backFan, avatar } from './card-view.js';
import { snapshot, travel, turnOver, dealFans } from './anim.js';

const btn = (cls, ic, label, fn, props = {}) => h(`button.btn.${cls}`, { type: 'button', on: { click: fn }, ...props }, ic && icon(ic), label);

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
          h('div.sorter', { role: 'group', 'aria-label': 'Ordenar tu mano' },
            h('button', { type: 'button', on: { click: () => on.sort('suit') }, 'aria-label': 'Ordenar por pinta' }, '♠\uFE0E ', h('i', {}, '♥\uFE0E')),
            h('button', { type: 'button', on: { click: () => on.sort('rank') }, 'aria-label': 'Ordenar por número' }, '1 2 3')))),
      e.rack);
    root.replaceChildren(this.root);
    this.resize = new ResizeObserver(() => this.#fit());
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

  /** Etapas de la apertura: 'undealt' oculta manos y mazo; 'unflipped', la primera carta del pozo. */
  stage(...names) { for (const n of ['undealt', 'unflipped']) this.root.classList.toggle(n, names.includes(n)); }

  /** Rectángulo en pantalla de 'stock', 'discard' o 'seat:n'. */
  rect(ref) {
    const [kind, id] = ref.split(':');
    const el = kind === 'seat' ? $(`[data-seat="${id}"] .back:nth-child(${Math.ceil(($(`[data-seat="${id}"] .fan-backs`, this.root)?.childElementCount || 1) / 2)})`, this.root) ?? $(`[data-seat="${id}"]`, this.root)
      : $(`.pile-${kind}`, this.root);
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
      dealFans([...this.root.querySelectorAll('.back')], stock);
    }
    travel(this.root, before, origins, delays);
    if (motion.reveal !== null) turnOver($(`[data-card="${motion.reveal}"] img`, this.root));
  }

  #card(c, m, { note = null, useful = null } = {}) { return handCard(c, { note, useful, selected: m.selected.has(c.id), fresh: c.id === m.fresh }); }

  #top({ state, round, ranking, me, thinking }) {
    this.el.round.replaceChildren(h('small', {}, `Ronda ${state.roundIndex + 1}/${state.rounds.length}`, icon('scores')), h('strong', {}, round.name));
    this.el.seats.replaceChildren(...state.players.flatMap((p, i) => {
      if (i === me) return [];
      const n = state.hands[i].length, row = ranking.find((x) => x.player === i);
      return [h('div.seat', { 'data-seat': i, class: `${state.turn === i ? 'active' : ''} ${n <= 2 ? 'close' : ''} ${thinking === i ? 'thinks' : ''}`, 'aria-label': `${p.name}: ${n} cartas, ${spoken(row)}` },
        h('div.face', {}, avatar(p), h('b', {}, String(n)), thinking === i && h('span.thinking', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))),
        h('div.hand', {}, backFan(n), h('div.who', {}, h('strong', {}, p.name), row.cup !== null && cup(row.cup), h('small', {}, `${row.total} pts`))))];
    }));
  }

  #piles({ state, myTurn }) {
    const top = state.discard.at(-1), under = state.discard.slice(-3, -1);
    const depth = Math.ceil(state.stock.length / 18);
    this.el.piles.classList.toggle('drawing', myTurn && state.phase === 'draw');
    this.el.piles.replaceChildren(
      h('div.pile-box', {},
        h('button.pile.pile-stock', { type: 'button', 'data-drag': 'stock', 'data-tap': 'stock', 'aria-label': `Mazo, ${state.stock.length} cartas`, style: `--d:${depth}` },
          Array.from({ length: depth }, (_, i) => h('i.layer', { style: `--l:${depth - i}` })), picture(null)),
        h('span', {}, 'Mazo ', h('b', {}, String(state.stock.length)))),
      h('div.pile-box', {},
        h('button.pile.pile-discard', { type: 'button', 'data-drag': 'discard', 'data-tap': 'discard', 'aria-label': top ? `Pozo: ${cardName(top)}` : 'Pozo vacío' },
          under.map((c, i) => h('i.under', { style: `--r:${(c.id * 47) % 17 - 8}deg` }, picture(c))),
          top && h('div.top-card', { 'data-cid': top.id }, picture(top))),
        h('span', {}, 'Pozo')));
  }

  #felt({ state, layOffIds, me }) {
    const owners = state.players.map((p, i) => ({ p, i, melds: state.melds.filter((m) => m.owner === i) })).filter((o) => o.melds.length);
    this.el.felt.classList.toggle('empty', !owners.length);
    this.el.felt.replaceChildren(...(owners.length
      ? owners.map(({ p, i, melds }) => h('div.owner', { class: i === me ? 'mine' : '' },
          h('h3', {}, avatar(p), i === me ? 'Tus bajadas' : p.name),
          h('div.melds', {}, melds.map((m) => h('div.meld', {
            'data-drop': `meld:${m.id}`, 'data-tap': `meld:${m.id}`, tabindex: 0, role: 'button',
            'aria-label': `${GROUP_NAMES[m.type]} de ${p.name}`, class: layOffIds.includes(m.id) ? 'fits' : '',
          }, meldCards(m))))))
      : [h('p', {}, 'Bajadas')]));
  }

  /** Agranda las bajadas todo lo posible sin que ninguna quede fuera de vista. */
  #fit() {
    const f = this.el.felt;
    for (let k = .92; k >= .31; k -= .04) {
      f.style.setProperty('--mw', `calc(var(--cw) * ${k.toFixed(2)})`);
      if (f.scrollHeight <= f.clientHeight + 1 && f.scrollWidth <= f.clientWidth + 1) break;
    }
    f.classList.toggle('scrolls', f.scrollHeight > f.clientHeight + 1);
  }

  #builder(m) {
    const { slots, round, down, canLayDown } = m;
    const el = this.el.builder;
    el.hidden = down;
    if (down) return el.replaceChildren();
    el.replaceChildren(
      h('div.slots', {}, slots.map(({ cards, status }, i) => {
        const type = round.needs[i];
        const size = { trio: 3, escala: 4 }[type] ?? 13;
        const holes = Math.max(0, size - cards.length);
        return h('div.slot', {
          'data-drop': `slot:${i}`, 'data-tap': `slot:${i}`, tabindex: 0, role: 'group', 'aria-label': `${GROUP_NAMES[type]} en armado`,
          class: `${status.ok ? 'ok' : ''} ${cards.length && !status.ok && !/^Falta/.test(status.reason) ? 'bad' : ''}`, style: `--size:${size}`,
        },
          h('div.slot-head', {}, h('strong', {}, GROUP_NAMES[type]), h('small', {}, status.ok ? 'Lista' : status.reason)),
          h('div.slot-cards', { 'data-sortable': '' }, cards.map((c) => this.#card(c, m, { note: c.joker ? jokerNote(type, cards, m.state.rules) : null })), Array.from({ length: holes }, () => h('div.hole'))));
      })),
      h('div.actions', {},
        btn('solid.big', null, 'Bajarme', this.on.layDown, { disabled: !canLayDown, 'data-drag': 'laydown' }),
        h('div.pair', {},
          btn('soft', 'idea', 'Sugerir', this.on.suggest),
          btn('soft', 'back', null, this.on.clear, { 'aria-label': 'Devolver cartas al atril', title: 'Devolver al atril', disabled: !slots.some((s) => s.cards.length) }))));
  }

  #bar({ prompt, state, ranking, me, canDiscard }) {
    const e = this.el;
    const row = ranking.find((x) => x.player === me);
    const key = `${state.players[me].character} ${state.players[me].name} ${row.total} ${row.cup}`;
    if (e.me.dataset.key !== key) {
      e.me.dataset.key = key;
      e.me.replaceChildren(avatar(state.players[me]) ?? '', h('div', {}, h('strong', {}, state.players[me].name), h('div.my-points', {}, row.cup !== null && cup(row.cup), h('small', {}, `${row.total} pts`))));
    }
    e.me.classList.toggle('active', state.turn === me);
    e.discard.hidden = !canDiscard;
    if (e.prompt.textContent !== prompt.text) {
      e.prompt.textContent = prompt.text;
      e.prompt.animate?.([{ opacity: 0, transform: 'translateY(5px)' }, {}], { duration: 180, easing: 'ease-out' });
    }
    e.prompt.className = `prompt ${prompt.mine ? 'mine' : ''} ${prompt.bad ? 'bad' : ''}`;
  }
}
