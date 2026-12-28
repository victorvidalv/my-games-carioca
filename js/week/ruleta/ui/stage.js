// El giro, sobre la mesa y sin tapar la mano: se gira con las cartas a la vista. Lo que sale ya está sorteado (../rules.js); aquí sólo se muestra, con toda la emoción que se pueda.
import { $, h } from '../../../ui/dom.js';
import { avatar } from '../../../ui/card-view.js';
import { getRound } from '../../../engine/rules.js';
import { angleOf, STEP, wheel } from './wheel.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SPIN_MS = 5200, TURNS = 6, BACK = 11, WIND_UP = .07; // toma impulso hacia atrás y después da estas vueltas
const RIVAL_MS = 1500, LANDED_MS = 1500, PEG_MS = 34; // lo que se espera para que gire un rival; lo que se mira la casilla; y lo mínimo entre dos clavos que suenan
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function clearWheel() { $('.wheel-stage')?.remove(); }

/** Dónde va la rueda en ese momento del giro (0 a 1): al final avanza cada vez más lento, para que se alcance a sufrir. */
function turnAt(k, from, to) {
  if (k < WIND_UP) return from - BACK * Math.sin((k / WIND_UP) * Math.PI / 2);
  const x = (k - WIND_UP) / (1 - WIND_UP);
  return from - BACK + (to - from + BACK) * (1 - (1 - x) ** 3.4);
}

/** Gira hasta dejar `target` arriba. sound(nombre, opciones). */
async function turn(el, arrow, target, sound) {
  const slack = (Math.random() - .5) * STEP * .68, to = angleOf(target) + slack + 360 * TURNS; // nunca se detiene justo al centro
  if (calm.matches || document.hidden) { el.style.transform = `rotate(${to}deg)`; return; }
  const from = 0, start = performance.now();
  let peg = Math.floor((from + STEP / 2) / STEP), heard = 0, tilt = 0;
  await new Promise((done) => {
    const frame = (now) => {
      const k = Math.min(1, (now - start) / SPIN_MS), angle = turnAt(k, from, to), next = Math.floor((angle + STEP / 2) / STEP);
      el.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      tilt *= .86;
      if (next !== peg) {
        peg = next;
        tilt = -24;
        if (now - heard > PEG_MS) { heard = now; sound('peg', { hard: 1 - k }); }
      }
      arrow.style.transform = `rotate(${tilt.toFixed(1)}deg)`;
      if (k < 1 && el.isConnected) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
}

/**
 * target: la ronda que sale. spent: las que ya salieron. by: quién gira, y players, para nombrarlo. label: en qué va la partida. first y last: si es la primera o la última vuelta.
 * Si gira la persona, espera a que toque, sin apuro. Se resuelve cuando ya se vio qué salió, o si se sale de la mesa.
 */
export async function showWheel({ target, spent, players, by, label, first, last }, sound) {
  clearWheel();
  const mine = by === 0, { name } = players[by], disc = wheel(spent, players), arrow = h('i.arrow', { 'aria-hidden': 'true' });
  const title = h('h2', {}, mine ? 'Tú giras' : `Gira ${name}`);
  const line = h('p', { role: 'status' }, mine ? (first ? 'Mira tus cartas: ¿qué te gustaría que saliera?' : scoresLine(spent, last)) : `Cerró la ronda anterior${last ? ', y esta es la última' : ''}`);
  const hub = mine ? h('button.hub', { type: 'button', autofocus: true }, h('b', {}, '¡Gira!')) : h('div.hub.theirs', {}, avatar(players[by]));
  const el = h('div.wheel-stage', { style: `bottom:${Math.max(0, innerHeight - $('.bar').getBoundingClientRect().top)}px` },
    h('div.wheel-words', {}, h('p.round-count', {}, label), title, line),
    h('div.wheel-box', {}, disc, arrow, hub));
  document.body.append(el);
  if (mine) {
    const tap = new Promise((r) => { hub.addEventListener('click', r); disc.addEventListener('click', r); });
    hub.focus({ preventScroll: true });
    await Promise.race([tap, gone(el)]);
    hub.disabled = true;
  } else await wait(RIVAL_MS);
  if (!el.isConnected) return;
  el.classList.add('spinning');
  await turn(disc, arrow, target, sound);
  if (!el.isConnected) return;
  sound('landed');
  el.classList.add('landed');
  $(`[data-slice="${target}"]`, el).classList.add('hit');
  title.textContent = getRound(target).name;
  line.textContent = 'Eso se juega ahora';
  await wait(LANDED_MS);
  el.classList.add('leaving');
  await wait(260);
  el.remove();
}
const scoresLine = (spent, last) => (Object.values(spent).at(-1) === 0 ? `Cerraste la ronda: te toca girar${last ? ' la última' : ''}` : last ? 'Queda una sola vuelta' : 'Nadie cerró: te toca girar');
/** Se salió de la mesa sin girar. */
const gone = (el) => new Promise((done) => { const look = new MutationObserver(() => { if (!el.isConnected) { look.disconnect(); done(); } }); look.observe(document.body, { childList: true }); });
