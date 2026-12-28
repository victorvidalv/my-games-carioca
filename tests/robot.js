// Juega tocando los botones de la pantalla, como una persona. En la consola:
//   (await import('/tests/robot.js')).run(segundos, modo, formato)
// El modo es el elegido en el inicio: clasica (Individual), torneo (Parejas), invertido (Tour mundial) o eliminatoria (Torneo); o clasica-ruleta, clasica-trios y eliminatoria-gran, los minieventos, si hoy es su día.
// El formato, si se quiere cambiar el que está marcado: clasico (Clásica) o copa (Moderna).
// Bota lo que botaría una CPU experta; así las partidas terminan. En Parejas, a veces mira las cartas de su pareja y le contesta cualquier cosa.
import { Cpu } from '/js/ai/cpu.js';
import { Game } from '/js/engine/game.js';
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
    $$('.count > b').forEach((n, i) => { if (Number(n.textContent) !== s.hands[i + 1].length) throw new Error('Cuenta de un rival incorrecta'); });
    if ($$('.laid').length !== s.melds.flatMap((m) => m.cards).length) throw new Error('Mesa incompleta');
  }
  return s;
}

export async function run(seconds = 20, mode = 'clasica', tally = null) {
  const key = mode === 'clasica' ? 'carioca.partida' : `carioca.partida.${mode}`;
  const end = Date.now() + seconds * 1000, cpu = new Cpu('experto', Math.random), log = { yes: 0, no: 0, peeks: 0, turns: 0, down: 0, laidOff: 0, rounds: 0, games: 0, scores: null };
  while (Date.now() < end) {
    await wait(25);
    // En una pestaña oculta el navegador posterga el evento 'close': se avisa a mano.
    const shut = $('body > dialog:not([open])');
    if (shut) { shut.dispatchEvent(new Event('close')); await wait(50); continue; }
    const dlg = $('dialog .btn.solid');
    if (dlg) { log.rounds++; if (dlg.textContent === 'Revancha') log.again = (log.again ?? 0) + 1; if (/Volver/.test(dlg.textContent)) { log.games++; log.scores = $$('.main td').map((x) => x.textContent).join('/'); } dlg.click(); await wait(200); continue; }
    if ($('.hub:not(:disabled):not(.theirs)')) { $('.hub').click(); log.spins = (log.spins ?? 0) + 1; await wait(100); continue; }
    if ($('.menu') && mode.includes('-')) { if (!$('button.event')) return { ...log, over: true }; $('button.event').click(); await wait(200); continue; } // un minievento: una partida y una revancha
    if ($('.menu')) { [...$$('.go:not([hidden]) .btn')].at(-1).click(); await wait(200); if (tally) $(`.ask-level .tallies button:nth-child(${tally === 'copa' ? 2 : 1})`)?.click(); $('.ask-level .ask-actions .btn:last-child')?.click(); await wait(200); continue; }
    if (!$('.table')) { if ($('.btn.solid')?.textContent === 'Revancha') log.again = (log.again ?? 0) + 1; $('.btn.solid')?.click(); await wait(100); continue; } // entre dos partidas del torneo o del tour
    if ($('.ask')) { const yes = Math.random() < .5; await wait(400); $(`.ask .${yes ? 'solid' : 'soft'}`)?.click(); if (!$('.ask')) log[yes ? 'yes' : 'no']++; continue; }
    const s = check(key);
    if (!s || s.turn !== 0) continue;
    if (s.phase === 'draw' && $('.peek') && Math.random() < .5) { peek(s); log.peeks++; }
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
    const best = cpu.next(Game.restore(check(key)).view(0));
    ($(`.rack [data-card="${best.card}"]`) ?? cards[Math.floor(Math.random() * cards.length)]).click();
    if ($('.bar .solid').hidden) throw new Error('No aparece Botar');
    $('.bar .solid').click();
    log.turns++;
  }
  return log;
}

/** Mira las cartas de su pareja con un toque y vuelve con otro, cada vez de una de las tres maneras: se tienen que ver las suyas, y sólo mientras tanto. */
function peek(s) {
  $('.peek').click();
  const seen = $$('.twin .card').length;
  [$('.peek'), $('.to-mine'), $('.table')][Math.floor(Math.random() * 3)].click();
  if (seen !== s.hands[2].length || $('.twin')) throw new Error(`De su pareja se ven ${seen} cartas y tiene ${s.hands[2].length}`);
}
