// Los personajes de la calle, todos a la vista: con cuáles se puede jugar, qué se les ha ganado y cuántas estrellas piden los que faltan.
import { h } from '../../../ui/dom.js';
import { icon } from '../../../ui/icons.js';
import { featRow } from '../../../ui/feats.js';
import { crown, starRow } from '../../../ui/rival-picker.js';
import { STYLES } from '../../../ai/styles.js';
import { getCharacter, headshot, portrait } from '../../../people/characters.js';
import { countOnline, listOnline } from '../../../rewards/feats.js';
import { countStars, isMastered, TOTAL_STARS } from '../../../rewards/stars.js';
import { isOpen, needOf, nextIn, ROAD } from '../../../rewards/unlocks.js';
import { MODE } from '../cast.js';

const plural = (n) => (n > 1 ? `Faltan ${n}` : 'Falta 1');

/** won: lo de este modo, { stars, kept, fresh }. tile(id, abierto) → lo propio de cada ficha: { tag, props, note }. Primero van los abiertos. */
function grid({ stars, kept, fresh }, tile) {
  const open = (id) => isOpen(id, MODE, stars, kept), road = ROAD[MODE];
  return h('div.rival-grid', {}, [...road.filter(open), ...road.filter((id) => !open(id))].map((id) => {
    const c = getCharacter(id, MODE), img = h('img', { src: portrait(id, MODE), alt: '' }), { tag, props, note } = tile(id, open(id));
    if (!open(id)) {
      const need = needOf(id, MODE), left = need - countStars(stars);
      return h(`${tag}.rival.shut`, { ...props, style: `--c:${c.color}`, 'aria-label': `Personaje por descubrir. Se abre con ${need} ${need > 1 ? 'estrellas' : 'estrella'} de Online; ${plural(left).toLowerCase()}` },
        img, h('span.need', {}, icon('lock'), h('b', {}, icon('star'), String(need)), h('small', {}, plural(left))));
    }
    const isNew = fresh.some((x) => x.opened === id), lit = (level) => (fresh.some((x) => x.id === id && x.level === level) ? 'fresh' : '');
    return h(`${tag}.rival`, { ...props, style: `--c:${c.color}` }, img, h('strong', {}, c.name), h('small', {}, note ?? STYLES[c.plays].name), starRow(stars[id], lit),
      isMastered(stars, id) ? crown() : isNew ? h('span.new', {}, 'Nuevo') : '');
  }));
}

export const starCount = ({ stars }) => h('p.star-count', { 'aria-label': `${countStars(stars)} de ${TOTAL_STARS} estrellas ganadas` }, icon('star'), h('b', {}, String(countStars(stars))), ` de ${TOTAL_STARS}`);

function open(title, about, ...inside) {
  const dlg = h('dialog.rivals.street', { 'aria-label': title },
    h('header', {}, h('div', {}, h('h2', {}, title), about && h('p', {}, about)), h('button.btn.round-btn', { type: 'button', 'aria-label': 'Cerrar', on: { click: () => dlg.close() } }, icon('close'))), ...inside);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
  return dlg;
}

/** Elegir quién hace de CPU, entre los que tiene abiertos quien abrió la sala. now: quien está en ese puesto. taken: la otra CPU de la mesa, que no se puede repetir. Devuelve el elegido, o null si se cierra sin elegir. */
export function askRival(won, now, taken = null) {
  return new Promise((resolve) => {
    let choice = null;
    const dlg = open('Elige un rival', nextIn(MODE, won.stars, won.kept) && 'Gana estrellas venciéndolos y abre a los demás', grid({ ...won, fresh: [] }, (id, isOpen) => ({
      tag: 'button', note: id === taken ? 'En la mesa' : null,
      props: { type: 'button', class: id === now ? 'current' : '', disabled: !isOpen || id === taken, on: { click: () => { choice = id; dlg.close(); } } },
    })));
    dlg.addEventListener('close', () => resolve(choice));
  });
}

/** Todo lo ganado en Online: los logros y los rivales. */
export function showWon(won) {
  const next = nextIn(MODE, won.stars, won.kept);
  const dlg = open('Rivales y logros', `Gana y te llevas una estrella por cada CPU rival, en cada nivel${next ? `. ${plural(next)} para otro rival` : ''}`,
    h('div.chairs.feats', {}, h('ul', {}, listOnline(won.feats).map((x) => featRow(x, won.fresh.flatMap((w) => (w.feat === x.id ? w.lit : [])))))),
    grid(won, () => ({ tag: 'div', props: {} })));
  dlg.classList.add('won-online');
  dlg.querySelector('header').insertBefore(starCount(won), dlg.querySelector('header > button'));
}

/** El botón que lo abre, en el inicio: cuánto se lleva y a quiénes falta ganarles. */
export function wonButton(won) {
  const { stars, kept, feats, fresh } = won, next = nextIn(MODE, stars, kept), left = ROAD[MODE].filter((id) => isOpen(id, MODE, stars, kept) && !isMastered(stars, id)), done = countOnline(feats), all = listOnline(feats).length;
  return h('button.opener.to-table.to-won', { type: 'button', class: fresh.length ? 'news' : '', on: { click: () => showWon(won) } },
    h('span.faces', { 'aria-hidden': 'true' }, left.slice(0, 3).map((id) => h('span.avatar', { style: `--c:${getCharacter(id, MODE).color}` }, h('img', { src: headshot(id, MODE), alt: '' })))),
    h('span', {}, h('strong', {}, 'Rivales y logros'), h('small', {}, `${done} de ${all} logros${next ? ` · ${plural(next)} para otro rival` : ''}`)));
}
