// Juega en la mesa en línea tocando los botones, como una persona, mirando sólo lo que está en pantalla. Lo usa tests/sala.js.
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Juega hasta que termine la partida (o los segundos). Devuelve cuántas jugadas hizo. */
export async function run(seconds = 60) {
  let peeked = false;
  const log = { turns: 0, down: 0, laidOff: 0, rounds: 0, peeks: 0, yes: 0, no: 0, over: false }, end = Date.now() + seconds * 1000;
  while (Date.now() < end && !window.robotStop) {
    await wait(20);
    if ($('dialog.finale')) { log.over = true; return log; }
    const next = $('dialog.round-end .btn.solid');
    if (next && window.linger) continue; // se queda mirando el resumen
    if (next) { log.rounds++; next.click(); await wait(100); continue; }
    if ($('dialog[open]') || !$('.table')) continue;
    if ($('.round-sign')) { $('.round-sign').click(); document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); await wait(100); continue; }
    if ($('.ask')) { const yes = Math.random() < .5; await wait(360); $(`.ask .${yes ? 'solid' : 'soft'}`)?.click(); if (!$('.ask')) log[yes ? 'yes' : 'no']++; continue; } // su compañera pregunta si se baja
    const steps = $$('.prompt .step'), step = steps.length === 1 ? Number(steps[0].textContent) - 1 : steps.findIndex((x) => x.matches('.now'));
    if (step < 0) { peeked = false; continue; }
    if (step === 0 && !peeked) { peeked = true; const n = peek(); if (n) log.peeks++; if (n && n !== Number($('[data-seat="2"] .count > b').textContent)) log.wrong = n; }
    if (step === 0) { $('.pile-stock').click(); await wait(30); continue; }
    if ($('.pair .btn')?.offsetParent) {
      $('.pair .btn').click();
      const go = $('.actions .big');
      if (go && !go.disabled) { go.click(); log.down++; await wait(30); continue; }
      $('.pair .btn:last-child').click();
    } else {
      let moved = false;
      for (const id of $$('.rack [data-card]').map((c) => c.dataset.card)) {
        $(`[data-card="${id}"]`)?.click();
        if ($('.meld.fits')) { $('.meld.fits').click(); log.laidOff++; moved = true; break; }
        $(`[data-card="${id}"]`)?.click();
      }
      if (moved) { await wait(30); continue; }
    }
    const cards = $$('.rack .card');
    if (!cards.length) continue;
    const best = await window.advice?.(); // sin consejo bota cualquiera, y entre puras personas las escalas no terminan nunca
    ($(`.rack [data-card="${best}"]`) ?? cards[Math.floor(Math.random() * cards.length)]).click();
    if (!$('.bar .solid').hidden) { $('.bar .solid').click(); log.turns++; }
    await wait(30);
  }
  return log;
}

/** Aprieta el botón del compañero, si está, y lo suelta: cuántas cartas se vieron, o -1 si se quedaron a la vista. */
function peek() {
  $('.peek')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
  const n = $$('.twin .card').length;
  dispatchEvent(new PointerEvent('pointerup'));
  return $('.twin') ? -1 : n;
}

/** Lo que se ve, para compararlo con lo que hay en el servidor. */
export const seen = () => ({
  hand: $$('.rack [data-card], .slot [data-card]').map((c) => Number(c.dataset.card)).sort((a, b) => a - b),
  counts: $$('.count b').map((x) => Number(x.textContent)),
  laid: $$('.laid').length,
  stock: Number($('.pile-box b')?.textContent),
  names: $$('.seat .who strong').map((x) => x.textContent),
});
