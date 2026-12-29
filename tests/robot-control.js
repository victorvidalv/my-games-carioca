// Juega sólo con el control (el de mentira, mando.js): nunca toca la pantalla. Lo usa control.js.
//   (await import('/tests/robot-control.js')).run(segundos, modo)   · modo: clasica, torneo, eliminatoria, invertido o solitario
// Todo lo que haga falta para jugar tiene que alcanzarse con la cruceta y los botones; si algo no se alcanza, o el marco se pierde, falla y dice dónde.
import { Cpu } from '/js/ai/cpu.js';
import { Game } from '/js/engine/game.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const real = window.realTimeout ?? window.setTimeout, wait = (ms) => new Promise((r) => real(r, ms));
/** Espera a que pase, hasta un segundo: el computador de las pruebas a veces va lento. */
const until = async (ok) => { for (let i = 0; i < 25 && !ok(); i++) await wait(40); return ok(); };
const press = async (...keys) => { for (const k of keys) await MANDO.press(k); };
const here = () => $('[data-foco]');
const bar = () => $$('.franja span').map((x) => [x.querySelector('kbd').dataset.key, x.textContent.slice(x.querySelector('kbd').textContent.length)]);
const offers = (key) => bar().find(([k]) => k === key)?.[1];
const where = () => `${here()?.getAttribute('aria-label') ?? here()?.textContent?.slice(0, 40) ?? 'nada'} en ${$('dialog[open]')?.getAttribute('aria-label') ?? $('#app').firstElementChild?.className}; la franja dice ${bar().map((x) => x.join(' ')).join(', ')}`;

/** Va hasta ese lugar con la cruceta, como quien mira la pantalla. */
async function goTo(find, what) {
  let last = null, stuck = 0;
  for (let i = 0; i < 60; i++) {
    const to = find(), at = here();
    if (!to) throw new Error(`Ya no está ${what}`);
    if (at === to) return;
    if (!at) { await wait(60); continue; }
    const a = at.getBoundingClientRect(), b = to.getBoundingClientRect(), dx = (b.left + b.right - a.left - a.right) / 2, dy = (b.top + b.bottom - a.top - a.bottom) / 2;
    const flat = dx > 0 ? 'right' : 'left', tall = dy > 0 ? 'down' : 'up', apart = b.top >= a.bottom - 8 || b.bottom <= a.top + 8;
    const ways = apart || Math.abs(dx) < a.width * .4 ? [tall, flat] : [flat, tall];
    stuck = last === at ? stuck + 1 : 0;
    last = at;
    await press(ways[stuck % 2] ?? 'up');
  }
  throw new Error(`No se llega a ${what}: el marco quedó en ${where()}`);
}

export async function run(seconds = 30, mode = 'clasica') {
  const place = mode === 'clasica' ? 'carioca.partida' : `carioca.partida.${mode}`, end = performance.now() + seconds * 1000;
  const cpu = new Cpu('experto', Math.random), log = { turns: 0, down: 0, added: 0, rounds: 0, windows: 0, backs: 0, moves: 0 };
  MANDO.connect();
  let same = '', since = performance.now();
  while (performance.now() < end) {
    await wait(30);
    const shut = $('body > dialog:not([open])');
    if (shut) { shut.dispatchEvent(new Event('close')); await wait(50); continue; }
    if ($$('[data-foco]').length > 1) throw new Error('Hay dos marcos');
    // Lo mismo por mucho rato: se quedó pegado.
    const now = `${localStorage.getItem(place)?.length} ${where()} ${log.moves}`;
    if (now !== same) { same = now; since = performance.now(); } else if (performance.now() - since > 15000) throw new Error(`Se quedó pegado: ${where()}`);

    if ($('dialog[open]')) { log.windows++; if ($('dialog.round-end')) log.rounds++; await wait(300); await press('A'); await wait(120); continue; }
    if ($('.menu')) {
      const tab = $$('.scoring input').findIndex((x) => x.checked), want = ['clasica', 'torneo', 'eliminatoria', 'invertido', 'solitario', 'calle'].indexOf(mode);
      if (tab !== want) { await press('RB'); continue; }
      const go = $$('.go:not([hidden]) .btn')[0];
      if (go) { await goTo(() => $$('.go:not([hidden]) .btn')[0], 'el botón de jugar'); await press('A'); await wait(200); }
      continue;
    }
    if ($('.soli')) { await solo(log); continue; }
    if (!$('.table')) { await wait(260); await press('A'); await wait(80); continue; }
    if ($('.ask')) { await wait(500); if ($('.ask')) { await press(Math.random() < .5 ? 'A' : 'B'); log.asks = (log.asks ?? 0) + 1; } continue; }
    const s = JSON.parse(localStorage.getItem(place) ?? 'null')?.state;
    if (!s || s.turn !== 0 || !$('.prompt .step')) continue;
    if (s.phase === 'draw') {
      if (!offers('LB')) continue;
      const n = s.hands[0].length;
      if (Math.random() < .3) { await goTo(() => $('.pile-stock'), 'el mazo'); await press('A'); } else await press('LB');
      if (!await until(() => $$('[data-card]').length === n + 1)) throw new Error(`No robó: ${where()}`);
      if (!await until(() => here()?.matches('.fresh'))) throw new Error(`El marco no fue a la carta nueva: ${where()}`);
      continue;
    }
    if (s.phase !== 'play') continue;
    if (s.downTurn[0] === null) {
      await press('LT');
      await wait(40);
      if (offers('Y') === 'Bajarme') { await press('Y'); log.down++; await wait(60); continue; }
      // A veces devuelve una carta con B; después, todas a la mano.
      if ($('.slot .card') && log.backs < 12) {
        const card = $$('.slot .card').at(-1), id = card.dataset.card;
        await goTo(() => $(`.slot [data-card="${id}"]`), 'la zona de armado');
        await press('B');
        if (!await until(() => $(`.rack [data-card="${id}"]`))) throw new Error(`B no la devolvió a la mano: ${where()}`);
        log.backs++;
      }
      if ($('.slot .card')) { await goTo(() => $('.pair .btn:last-child'), 'Devolver'); await press('A'); await wait(40); }
    } else if (s.turnCount > s.downTurn[0]) {
      const fits = $('.rack .fits-mark.now')?.closest('.card');
      if (fits) {
        const id = fits.dataset.card;
        await goTo(() => $(`.rack [data-card="${id}"]`), 'la carta que calza');
        if (Math.random() < .5) { // por el camino largo: elegirla y llevarla a la bajada
          await press('A', 'up');
          if (!await until(() => here()?.matches('.meld.fits'))) throw new Error(`Con la carta elegida no se llega a la bajada: ${where()}`);
          await press('A');
        } else { if (offers('Y') !== 'Agregar') throw new Error(`Calza y no ofrece agregarla: ${where()}`); await press('Y'); }
        if (!await until(() => !$(`[data-card="${id}"]`))) throw new Error(`No se agregó: ${where()}`);
        log.added++;
        continue;
      }
    }
    const fresh = JSON.parse(localStorage.getItem(place)).state, best = cpu.next(Game.restore(fresh).view(0)), id = $(`.rack [data-card="${best.card}"]`) ? best.card : $('.rack .card').dataset.card;
    await goTo(() => $(`.rack [data-card="${id}"]`), 'la carta que se bota');
    if (Math.random() < .3) await press('A');
    if (!await until(() => offers('X')?.startsWith('Botar'))) throw new Error(`No ofrece botar: ${where()}`);
    await press('X');
    if (!await until(() => !$(`[data-card="${id}"]`))) throw new Error(`No se botó: ${where()}`);
    log.turns++;
    log.moves++;
  }
  return log;
}

/** El Solitario: pide la pista y hace lo que dice, yendo con la cruceta. */
async function solo(log) {
  if ($('.cascade') || !offers('LT')) { await press('A'); await wait(100); return; }
  await press('LT');
  await wait(700);
  const el = $('.hinted');
  if (!el) { log.lost = (log.lost ?? 0) + 1; return; }
  if (/^Mazo/.test(el.getAttribute('aria-label') ?? '') || el.matches('.soli-slot')) await press('LB');
  else { const id = el.dataset.card; await goTo(() => $(`.scard[data-card="${id}"]`), 'la carta de la pista'); await press('A'); }
  log.moves++;
  await wait(330);
}
