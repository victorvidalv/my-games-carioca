// Juega tocando los botones de la pantalla, como una persona. En la consola:
//   (await import('/tests/robot.js')).run(segundos, modo)
// El modo es el elegido en el inicio: clasica, torneo (Copa), invertido (Tour mundial) o eliminatoria (Torneo).
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function check(key) {
  const saved = JSON.parse(localStorage.getItem(key));
  if (!saved?.state) return null;
  const s = saved.state;
  const ids = [...s.hands.flat(), ...s.stock, ...s.discard, ...s.melds.flatMap((m) => m.cards)].map((c) => c.id);
  if (ids.length !== 108 || new Set(ids).size !== 108) throw new Error(`Hay ${ids.length} cartas`);
  if ($('.table') && s.phase !== 'roundEnd') {
    const shown = $$('[data-card]').length;
    if (shown !== s.hands[0].length) throw new Error(`Se ven ${shown} cartas y tienes ${s.hands[0].length}`);
    $$('.count b').forEach((n, i) => { if (Number(n.textContent) !== s.hands[i + 1].length) throw new Error('Cuenta de un rival incorrecta'); });
    if ($$('.laid').length !== s.melds.flatMap((m) => m.cards).length) throw new Error('Mesa incompleta');
  }
  return s;
}

export async function run(seconds = 20, mode = 'clasica') {
  const key = mode === 'clasica' ? 'carioca.partida' : `carioca.partida.${mode}`;
  const end = Date.now() + seconds * 1000, log = { turns: 0, down: 0, laidOff: 0, rounds: 0, games: 0, scores: null };
  while (Date.now() < end) {
    await wait(25);
    // En una pestaña oculta el navegador posterga el evento 'close': se avisa a mano.
    const shut = $('body > dialog:not([open])');
    if (shut) { shut.dispatchEvent(new Event('close')); await wait(50); continue; }
    const dlg = $('dialog .btn.solid');
    if (dlg) { log.rounds++; if (/Volver/.test(dlg.textContent)) { log.games++; log.scores = $$('tfoot td').map((x) => x.textContent).join('/'); } dlg.click(); await wait(200); continue; }
    if ($('.menu')) { [...$$('.go:not([hidden]) .btn')].at(-1).click(); await wait(200); $('.levels button:nth-child(2)')?.click(); $('.ask-level .danger')?.click(); await wait(200); continue; }
    const s = check(key);
    if (!s || s.turn !== 0) continue;
    if (s.phase === 'draw') { $('.pile-stock').click(); continue; }
    if (s.phase !== 'play') continue;
    if (s.downTurn[0] === null) {
      $('.pair .btn').click();
      const go = $('.actions .big');
      if (!go.disabled) { go.click(); log.down++; continue; }
      $('.pair .btn:last-child').click();
    } else if (s.turnCount > s.downTurn[0]) {
      let moved = false;
      for (const id of $$('.rack [data-card]').map((c) => c.dataset.card)) {
        $(`[data-card="${id}"]`).click();
        if ($('.meld.fits')) { $('.meld.fits').click(); log.laidOff++; moved = true; break; }
        $(`[data-card="${id}"]`).click();
      }
      if (moved) continue;
    }
    const cards = $$('.rack .card');
    cards[Math.floor(Math.random() * cards.length)].click();
    if ($('.bar .solid').hidden) throw new Error('No aparece Botar');
    $('.bar .solid').click();
    log.turns++;
  }
  return log;
}
