// Ajustes: un botón discreto en una esquina de abajo del inicio. Aquí se ve el avance en línea (save/cloud.js), que se guarda solo: el código, cómo seguir con otro y cómo van los demás.
import { h } from './dom.js';
import { icon } from './icons.js';
import { optionDialog } from './option-dialog.js';
import { avatar } from './card-view.js';
import { playStats } from './play-stats.js';
import { getAvatar } from '../people/characters.js';
import { showCode } from '../save/save-code.js';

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

const button = (kind, text, click) => h(`button.${kind}`, { type: 'button', on: { click } }, text);
/** Pide un código dentro de body, en vez de «Listo». send(texto) devuelve lo que salió mal, o nada; back(): se arrepintió. */
function askCode(body, { note, label, go: action, send, back, ...extra }) {
  const says = h('p.cloud-note', { role: 'status' }, note);
  const input = h('input.text', { type: 'text', placeholder: label, 'aria-label': label, autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go', maxlength: 24, ...extra,
    on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } } } });
  const enter = button('btn.solid.big', action, () => go());
  async function go() {
    if (enter.disabled) return;
    if (!input.value.trim()) return input.focus();
    enter.disabled = true;
    says.textContent = 'Un momento…';
    const wrong = await send(input.value.trim());
    enter.disabled = false;
    if (wrong) says.textContent = wrong;
  }
  body.classList.add('asks');
  body.replaceChildren(says, input, h('div.ask-actions', {}, button('btn.soft.big', 'Cancelar', back), enter));
  input.focus();
}

export function settingsButton(cloud) {
  const gear = h('button.gear', { type: 'button', 'aria-label': 'Ajustes', on: { click: () => ask() } }, icon('gear'));
  function ask() {
    const body = h('section.cloud');
    /** asks: hay algo que contestar, y «Listo» espera. */
    const show = (asks, ...parts) => { body.classList.toggle('asks', asks); body.replaceChildren(...parts.filter(Boolean)); };
    const paint = () => { const now = cloud.status(); (!now ? nothing : now.off ? off : saved)(now); };

    const saved = ({ key, at, trouble, plays }) => show(false,
      h('div.cloud-state', { class: trouble || !at ? 'waiting' : '' }, icon(trouble || !at ? 'cloud' : 'check'),
        h('div', {}, h('strong', {}, trouble || !at ? 'Guardado en este equipo' : 'Avance guardado en línea'), h('small', {}, trouble ?? (at ? `Se guarda solo · ${ago(at)}` : 'Se guarda en línea apenas haya conexión')))),
      playStats(plays),
      at && h('div.cloud-key', {}, h('small', {}, 'Tu código'), h('b', {}, showCode(key)), h('p.cloud-note', {}, 'Anótalo. Con él sigues donde ibas en otro equipo, o en éste si se borra el juego.')),
      h('button.opener.to-players', { type: 'button', on: { click: (e) => showPlayers(cloud, e.currentTarget) } }, icon('league'), h('strong', {}, 'Cómo van los jugadores')),
      h('div.cloud-more', {}, button('cloud-link', 'Usar otro código', other)),
      h('p.cloud-note', {}, 'También se anota a qué se juega, cuánto y a qué hora, para ir mejorando el juego.'),
      h('div.cloud-more.quit', {}, button('cloud-link', 'No guardar en línea', leaving)), // al final y apagado: no se toca sin querer
    );
    const nothing = () => show(false,
      h('div.cloud-state.waiting', {}, icon('cloud'), h('div', {}, h('strong', {}, 'Se guarda en línea solo'), h('small', {}, 'Apenas juegues, aquí sale tu código'))),
      button('btn.soft.big', 'Ya tengo un código', other),
    );
    const off = () => show(false,
      h('div.cloud-state.waiting', {}, icon('cloud'), h('div', {}, h('strong', {}, 'Guardado en este equipo'), h('small', {}, 'No se guarda en línea'))),
      button('btn.soft.big', 'Guardar en línea', async () => { await cloud.turn(true); paint(); }),
    );
    const leaving = () => show(true,
      h('p.cloud-note', {}, 'Tu avance quedará sólo en este equipo: si se borra el juego, se pierde. Lo que ya está en línea no se borra.'),
      h('div.ask-actions', {}, button('btn.soft.big', 'Cancelar', paint), button('btn.soft.big', 'No guardar', () => { cloud.turn(false); paint(); })),
    );

    const other = () => askCode(body, {
      note: 'Escribe el código que sale en los Ajustes del otro equipo.', label: 'Código', go: 'Seguir', back: paint,
      send: async (text) => {
        const found = await cloud.check(text);
        if (!found.error) confirm(found);
        return found.error;
      },
    });
    /** Antes de juntar nada se dice de quién es el código, por si es el de otra persona. */
    const confirm = ({ key, name, stars }) => {
      const yes = button('btn.solid.big', 'Sí, seguir con ése', async () => {
        yes.disabled = true;
        yes.textContent = 'Conectando…';
        await cloud.use(key);
        paint();
      });
      show(true, h('p.cloud-note', {}, h('span', {}, 'Es el avance de ', h('b', {}, name || 'alguien sin nombre'), `, con ${plural(stars, 'estrella', 'estrellas')}. El de este equipo se junta con él. ¿Es el tuyo?`)),
        h('div.ask-actions', {}, button('btn.soft.big', 'No', paint), yes));
    };
    paint();
    optionDialog('Ajustes', gear, body).classList.add('settings');
  }
  return gear;
}

/** Quienes juegan, con el código de cada avance por si alguien pierde el suyo, del que lleva más estrellas al que lleva menos. La primera vez pide el código de sala. */
async function showPlayers(cloud, opener) {
  const body = h('section.cloud', {}, h('p.cloud-note', {}, 'Buscando…'));
  const dlg = optionDialog('Cómo van los jugadores', opener, body);
  dlg.classList.add('settings', 'wide');
  const paint = ({ players, closed, error }) => {
    if (closed) return askCode(body, {
      note: 'Escribe el código de sala de tu familia, una sola vez. Quienes lo tengan ven cómo van los demás, y sus códigos.', label: 'Código de sala', go: 'Entrar', inputmode: 'numeric', back: () => dlg.close(),
      send: async (text) => {
        const out = await cloud.players(text);
        if (out.players) paint(out);
        return out.error;
      },
    });
    body.classList.remove('asks');
    if (error) return body.replaceChildren(h('p.cloud-note', {}, error));
    const unnamed = players.some((p) => p.me && !p.name) && h('p.cloud-note', {}, 'Ponte un nombre en el inicio, tocando tu avatar, para que te reconozcan.');
    body.replaceChildren(...[unnamed].filter(Boolean), h('ol.players', {}, players.toSorted((a, b) => b.stars - a.stars).map((p) => h('li', { class: p.me ? 'mine' : '' },
      avatar({ character: getAvatar(p.avatar).id }), h('div', {}, h('strong', {}, p.name || (p.me ? 'Tú' : 'Sin nombre')), h('span.key', { 'aria-label': 'Código' }, p.code ? showCode(p.code) : 'Su código sale cuando abra el juego'), h('small', {}, p.lines.join(' · '))),
      h('b', { 'aria-label': plural(p.stars, 'estrella', 'estrellas') }, icon('star'), String(p.stars)), playStats(p)))));
  };
  paint(await cloud.players());
}
