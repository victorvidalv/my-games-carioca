// Pantalla de inicio: los modos en pestañas y, en el elegido, seguir o empezar, los rivales o logros, quien juega y la música.
import { h } from './dom.js';
import { RELEASE } from '../app/release.js';
import { installBar } from './install-bar.js';
import { byDuel, byLeague } from '../engine/scoring.js';
import { avatar, picture } from './card-view.js';
import { keyToCard } from '../engine/cards.js';
import { setupOf } from '../save/setups.js';
import { modeTabs, MOTTO } from './game-mode.js';
import { profileButton } from './profile.js';
import { rewardsButton } from './rewards/button.js';
import { musicButton } from './music-player.js';
import { settingsButton } from './settings.js';
import { rosterSection } from './roster.js';
import { lettersButton } from '../letters/ui/button.js';
import { callBar } from '../tessa/ui/call.js';
import { eventButton } from '../week/ui/button.js';
import { greetingBar, quietBar } from '../tessa/ui/friend.js';
import { getAvatar } from '../people/characters.js';

/** stars: estrellas de cada modo por rival. reach y feats: hasta dónde se llegó en el torneo, por nivel, y lo ganado (feats.js). kept: rivales y mazos que ya se abrieron. guests: lo jugado para abrir otros (guests.js). rewards: el nivel y los premios (app/rewards.js); onRewards abre su pantalla. letters: las cartas de Tessa (js/letters); onLetters abre la suya. company: ella misma, que los sábados recibe y conversa (app/company.js). visit: su visita de los sábados (js/tessa). call: su llamada de la semana (js/tessa/call.js); onCall la acepta o la sigue. events: el evento del día (js/week); onEvent lo abre. saves: lo que hay a medias en cada modo, { label, faces } o null; lines si va en dos líneas. onStart pregunta la dificultad y empieza. league: en qué va el tour (modes/tour/save.js) o null; onTable abre su tabla. cloud: el avance en línea (settings.js). extras: los modos que viven aparte, cada uno con su pestaña y su propia puerta de entrada: { list: [{ tab, door: { go, panel } }], open: el que está abierto o null, onOpen(id o null) }. */
export function renderMenu(root, { settings: s, stars, reach, feats, kept, guests, fresh, rewards, letters, company, visit, call, onCall, events, onEvent, saves, league, onChange, onStart, onResume, onTable, onRewards, onLetters, cloud, extras }) {
  const update = (patch) => { Object.assign(s, patch); onChange(s); };

  // Cada modo guarda su propia partida: al cambiar de modo cambian los botones.
  const go = h('div.go');
  const paintGo = () => {
    const save = saves[s.scoring];
    if (!save) return go.replaceChildren(h('button.btn.solid.big', { type: 'submit' }, 'Jugar'));
    go.replaceChildren(
      h('button.btn.solid.big.resume', { type: 'button', on: { click: onResume } },
        h('span', {}, h('strong', {}, 'Continuar'), (save.lines ?? [save.label]).map((x) => h('small', {}, x))),
        h('span.faces', { 'aria-hidden': 'true' }, save.faces.map((p) => avatar(p) ?? ''))),
      h('button.btn.soft.big', { type: 'submit' }, byDuel(s.scoring) ? 'Nuevo torneo' : byLeague(s.scoring) ? 'Nuevo tour' : 'Nueva partida'));
  };
  paintGo();

  s.avatar = getAvatar(s.avatar).id;
  const profile = profileButton(s, (patch) => { update(patch); roster.me(); });
  const roster = rosterSection(s, { stars, reach, feats, kept, guests, fresh, league, visit, onTable, onCast: (cast) => update({ cast }), onMe: () => profile.click() });

  const now = () => extras.list.find((x) => x.tab.id === extras.open);
  // Cada modo tiene sus estrellas y recuerda a quiénes se eligió, su nivel y su formato.
  const tabs = modeTabs(extras.open ?? s.scoring, (id) => !!saves[id], (scoring) => {
    extras.open = extras.list.some((x) => x.tab.id === scoring) ? scoring : null;
    extras.onOpen(extras.open);
    paintExtras();
    paintMotto();
    if (extras.open) return;
    update(setupOf(s, scoring));
    roster.paint();
    paintGo();
    paintMotto();
  }, extras.list.map((x) => x.tab));

  // El abanico de la portada muestra el mazo elegido.
  const fan = h('div.fan', { 'aria-hidden': 'true' });
  const paintFan = () => fan.replaceChildren(...[9, 10, 11, 12, 52].map((k) => picture(keyToCard(k < 52 ? k + 13 : k))));
  paintFan();
  const level = rewardsButton(rewards, (button, paint) => onRewards(button, () => { paint(); paintFan(); }));

  const motto = h('p.motto');
  const paintMotto = () => { motto.textContent = now()?.tab.motto ?? MOTTO[s.scoring]; };
  paintMotto();

  /** Con la pestaña de uno de esos modos abierta, su puerta ocupa el lugar de los botones y de los rivales. */
  const paintExtras = () => {
    go.hidden = roster.element.hidden = !!extras.open;
    for (const { tab, door } of extras.list) door.go.hidden = door.panel.hidden = tab.id !== extras.open;
  };
  paintExtras();

  const install = installBar();
  root.replaceChildren(h('form.menu', { class: company.here ? 'saturday' : '', on: { submit: (e) => { e.preventDefault(); if (!extras.open) onStart(); } } }, tabs, h('div.stage', {},
    h('div.cover', {},
      eventButton(events, onEvent), fan, lettersButton(letters, onLetters),
      h('h1', {}, 'Carioca'), motto, greetingBar(company) ?? (events.now.id === 'llamada' ? null : callBar(call, onCall)) ?? quietBar(company.quiet(!!events.now.id), onLetters),
      go, extras.list.map((x) => x.door.go),
      h('div.foot', {}, h('p.version', {}, `Versión ${RELEASE}`, install.line), settingsButton(cloud))),
    h('div.setup', {},
      roster.element, extras.list.map((x) => x.door.panel),
      h('div.duo', {}, profile, level, musicButton(s, update, rewards.nextSong)))), install.bar), roster.picker);
}
