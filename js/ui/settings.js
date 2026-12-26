// Ajustes: un botón discreto en una esquina de abajo del inicio. Aquí vive el avance en línea (app/cloud.js): conectarse con un código, cuándo se guardó y cómo van los demás.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { avatar } from './card-view.js';
import { getAvatar } from '../app/characters.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
/** Hace cuánto: «recién», «hace 5 minutos», «ayer». */
export function ago(at, now = Date.now()) {
  const minutes = Math.floor((now - at) / 60000), hours = Math.floor(minutes / 60);
  const day = (t) => new Date(t).setHours(0, 0, 0, 0), days = Math.round((day(now) - day(at)) / 86400000);
  if (minutes < 2) return 'recién';
  if (minutes < 60) return `hace ${minutes} minutos`;
  if (days < 1 || hours < 6) return `hace ${plural(hours, 'hora', 'horas')}`;
  return days < 2 ? 'ayer' : `hace ${days} días`;
}

export function settingsButton(cloud) {
  const button = h('button.gear', { type: 'button', 'aria-label': 'Ajustes', on: { click: () => ask() } }, icon('gear'));
  function ask() {
    const body = h('section.cloud');
    /** asks: hay algo que contestar, y «Listo» espera. */
    const show = (asks, ...parts) => { body.classList.toggle('asks', asks); body.replaceChildren(...parts); };
    const paint = () => (cloud.status() ? linked(cloud.status()) : unlinked());

    const linked = ({ name, at, trouble }) => show(false,
      h('div.cloud-state', { class: trouble || !at ? 'waiting' : '' }, icon(trouble || !at ? 'cloud' : 'check'),
        h('div', {}, h('strong', {}, trouble || !at ? 'Guardado en este equipo' : 'Avance guardado en línea'), h('small', {}, `${name} · ${trouble ?? (at ? ago(at) : 'conectando')}`))),
      h('button.opener.to-players', { type: 'button', on: { click: (e) => showPlayers(cloud, e.currentTarget) } }, icon('league'), h('strong', {}, 'Cómo van los jugadores')),
      h('button.cloud-leave', { type: 'button', on: { click: () => leaving(name) } }, 'Desconectar este equipo'),
    );
    const leaving = (name) => show(true,
      h('p.cloud-note', {}, `Este equipo dejará de guardar el avance de ${name} en línea. Lo que hay aquí y lo que está en línea no se borra.`),
      h('div.ask-actions', {}, h('button.btn.soft.big', { type: 'button', on: { click: paint } }, 'Cancelar'), h('button.btn.soft.big', { type: 'button', on: { click: () => { cloud.leave(); paint(); } } }, 'Desconectar')),
    );

    function unlinked(text = '', note = 'Con tu código, tu avance se guarda en línea y lo recuperas en cualquier equipo.') {
      const says = h('p.cloud-note', { role: 'status' }, note);
      const input = h('input.text', { type: 'text', value: text, placeholder: 'Pega aquí tu código', 'aria-label': 'Tu código', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go',
        on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } } } });
      const enter = h('button.btn.soft.big', { type: 'button', on: { click: () => go() } }, 'Conectar');
      const go = async () => {
        if (!input.value.trim()) return input.focus();
        enter.disabled = true;
        says.textContent = 'Buscando tu código…';
        const found = await cloud.check(input.value);
        enter.disabled = false;
        if (found.error) says.textContent = found.error; else confirm(found, input.value);
      };
      show(false, says, h('div.cloud-code', {}, input, enter));
    }

    /** Antes de juntar nada se dice de quién es el código, por si es el de otra persona. */
    const confirm = (found, text) => {
      const yes = h('button.btn.solid.big', { type: 'button', on: { click: async () => {
        yes.disabled = true;
        yes.textContent = 'Conectando…';
        await cloud.connect(found);
        paint();
      } } }, `Sí, soy ${found.name}`);
      show(true, h('p.cloud-note', {}, h('span', {}, 'Este código es de ', h('b', {}, found.name), found.stars === null ? '. ' : `, con ${plural(found.stars, 'estrella', 'estrellas')}. `, 'El avance de este equipo se junta con el suyo.')),
        h('div.ask-actions', {}, h('button.btn.soft.big', { type: 'button', on: { click: () => unlinked(text) } }, 'No soy yo'), yes));
    };
    paint();
    optionDialog('Ajustes', button, body).classList.add('settings');
  }
  return button;
}

/** La tabla de quienes juegan, del que lleva más estrellas al que lleva menos. */
async function showPlayers(cloud, opener) {
  const list = h('ol.players', {}, h('li.empty', {}, 'Buscando…'));
  optionDialog('Cómo van los jugadores', opener, list).classList.add('settings', 'wide');
  try {
    const players = await cloud.players();
    if (!players.length) return list.replaceChildren(h('li.empty', {}, 'Todavía nadie ha guardado su avance.'));
    list.replaceChildren(...players.toSorted((a, b) => b.stars - a.stars).map((p) => h('li', { class: p.me ? 'mine' : '' },
      avatar({ character: getAvatar(p.avatar).id }), h('div', {}, h('strong', {}, p.name), p.lines.map((x) => h('small', {}, x)), h('small.when', {}, `Jugó ${ago(p.at)}`)),
      h('b', { 'aria-label': `${p.stars} estrellas` }, icon('star'), String(p.stars)))));
  } catch { list.replaceChildren(h('li.empty', {}, 'Ahora no hay conexión. Prueba más tarde.')); }
}
