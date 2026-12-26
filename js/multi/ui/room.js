// La sala, antes de empezar: quiénes están, con su nombre y su avatar, de cuántos es la mesa, qué puntaje y qué CPU. Lo elige quien la abrió y lo ven todos.
import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { segmented } from '../../ui/segmented.js';
import { TALLIES } from '../../engine/scoring.js';
import { LEVELS } from '../../ai/levels.js';
import { getCharacter, portrait } from '../../app/characters.js';
import { MODE } from '../cast.js';
import { PEOPLE, SCORINGS, TABLES, cpusFor } from '../protocol.js';
import { askRival } from './rival.js';

const SCORING_NAMES = { clasica: 'Clásico', torneo: 'Copa' };
const AND_CPUS = ['', ' y una CPU', ' y dos CPU'];

export class RoomScreen {
  /** on: { send(mensaje), leave() }. */
  constructor(root, on) {
    this.on = on;
    this.known = new Set(); // quiénes ya estaban, para que entre con una animación sólo quien llega
    this.online = true;
    this.go = h('div.go');
    this.hint = h('p.hint', { role: 'status' });
    this.chairs = h('div.chairs');
    this.count = h('p.star-count');
    this.options = h('div.opts');
    root.replaceChildren(h('div.menu.room', {}, h('div.stage', {},
      h('div.cover', {}, h('div.sign', {}, icon('people'), h('h1', {}, 'La sala')), this.hint, this.go),
      h('div.setup', {}, h('section', {}, h('div.roster-head', {}, h('h2', {}, 'En la mesa'), this.count), this.chairs), this.options))));
  }

  destroy() { this.gone = true; document.querySelector('dialog.street')?.close(); }
  signal(online) { this.online = online; if (this.room) this.show(this.room); }

  show(room) {
    const { online } = this, people = room.seats.filter(Boolean), host = people.find((x) => x.host), n = people.length, cpus = cpusFor(room.setup, Math.max(n, PEOPLE.least)); // sola no se puede jugar: ese puesto espera a alguien
    this.room = room;
    this.count.replaceChildren(h('b', {}, String(n)), n === 1 ? ' persona' : ' personas', AND_CPUS[cpus.length]);
    this.hint.textContent = !online ? 'Se cortó la señal. Volviendo a la sala…'
      : n === 1 ? 'Los demás entran en «Multijugador», con el código de la sala, y aparecen aquí'
        : room.host ? room.lacking ?? 'Ya pueden empezar' : `Empieza ${host?.name ?? 'quien abrió la sala'} cuando estén todos`;
    this.go.replaceChildren(room.host ? h('button.btn.solid.big', { type: 'button', disabled: !online || !!room.lacking, on: { click: () => this.on.send({ t: 'start' }) } }, 'Empezar') : '',
      h('button.btn.soft.big', { type: 'button', on: { click: () => this.on.leave() } }, 'Salir de la sala'));
    this.#seat(room, people, cpus);
    this.#choose(room, cpus.length);
  }

  #seat(room, people, cpus) {
    const edit = room.host && this.online, fresh = this.known;
    this.known = new Set(people.map((x) => x.name));
    const chairs = people.map((x, i) => {
      const [cls, role] = i === 0 ? ['', 'Tú'] : !x.here ? ['off', 'Ausente'] : x.looking ? ['', 'Mira el final'] : ['ok', 'En la sala'];
      return h('div.chair', { style: `--c:${getCharacter(x.avatar).color}`, class: `${fresh.size && !fresh.has(x.name) ? 'just' : ''} ${x.here ? '' : 'gone'}` },
        h('img', { src: portrait(x.avatar), alt: '' }), h('span.role', { class: cls }, cls === 'ok' && icon('check'), role), h('strong', {}, x.name), h('span.sub', {}, x.host ? 'Abrió la sala' : ''));
    });
    const wait = () => h('div.chair.free', {}, icon('people'), h('strong', {}, 'Falta alguien'));
    // Quien llegue ocupa el puesto de la última CPU.
    const cpu = (id, i) => {
      const rival = getCharacter(id, MODE), leaving = i === cpus.length - 1 && people.length < PEOPLE.most;
      const inside = [h('img', { src: portrait(rival.id, MODE), alt: '' }), h('span.role', {}, 'CPU'), edit && h('span.change', { 'aria-hidden': 'true' }, icon('swap')), h('strong', {}, rival.name), h('span.sub', {}, leaving ? 'Puesto libre' : '')], style = `--c:${rival.color}`;
      return edit ? h('button.chair', { type: 'button', style, 'aria-label': `${rival.name}, CPU. Cambiar rival`, on: { click: () => this.#swap(cpus, i) } }, inside) : h('div.chair', { style }, inside);
    };
    if (people.length < PEOPLE.least) chairs.push(wait());
    chairs.push(...cpus.map(cpu));
    this.chairs.classList.toggle('four', chairs.length === 4);
    this.chairs.replaceChildren(...chairs);
  }

  /** cpus: las de la mesa. i: cuál se cambia. */
  async #swap(cpus, i) {
    const chosen = await askRival(cpus[i], cpus[1 - i]);
    if (chosen && !this.gone) this.on.send({ t: 'setup', [['rival', 'second'][i]]: chosen });
  }

  #choose({ setup, host }, cpus) {
    const pick = (key) => (value) => this.on.send({ t: 'setup', [key]: value }), can = host && this.online;
    const group = (title, about, control) => { for (const input of control.querySelectorAll('input')) input.disabled = !can; return h('div', {}, h('h3', {}, title), control, about && h('p', {}, about)); };
    this.options.classList.toggle('watch', !host);
    this.options.replaceChildren(
      setup.table ? group('Mesa', 'Las CPU juegan los puestos libres', segmented('room-size', 'Mesa', setup.table, TABLES.map((id) => ({ id, body: h('strong', {}, `De ${id}`) })), pick('table'))) : '', // un servidor sin actualizar sólo tiene la de 3
      group('Puntaje', TALLIES[setup.scoring === 'torneo' ? 'copa' : 'clasico'].about, segmented('room-tally', 'Puntaje', setup.scoring, SCORINGS.map((id) => ({ id, body: h('strong', {}, SCORING_NAMES[id]) })), pick('scoring'))),
      cpus ? group(cpus > 1 ? 'Dificultad de las CPU' : 'Dificultad de la CPU', null, segmented('room-level', 'Dificultad', setup.level, Object.entries(LEVELS).map(([id, { name }]) => ({ id, body: h('strong', {}, name) })), pick('level'))) : '');
  }
}
