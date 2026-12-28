// Partidas de verdad en un navegador, tocando los botones, en los cuatro modos que se juegan sin conexión, y lo que dicen los marcadores:  node tests/jugar.js [segundos por modo]
// Falla si algo se cae, si en la mesa no se ve lo que hay, si a un rival le toca y no sale su letrero al centro, o si un marcador no da la cuenta. Quién juega: robot.js; quién hace la cuenta: marcadores.js.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { chromium, openSite } from './sitio.js';

const seconds = Number(process.argv[2] ?? 40), TABS = ['clasica', 'torneo', 'eliminatoria', 'invertido']; // en el orden de las pestañas
const site = await openSite(), browser = await chromium.launch();
let bad = 0;
const fail = (...what) => { bad++; console.log('✗', ...what); };

/** En la página: cada vez que le toca a un rival, su letrero sale grande, con su foto y al centro de la mesa, haya o no cartas bajadas. */
function watchTurns() {
  const signs = window.signs = { seen: 0, wrong: [] }, set = Storage.prototype.setItem;
  let last = '', due = null;
  Storage.prototype.setItem = function (key, value) {
    set.call(this, key, value);
    const s = key.startsWith('carioca.partida') && JSON.parse(value)?.state, now = s && `${s.roundIndex}/${s.turnCount}`;
    if (!s || now === last) return;
    if (due) signs.wrong.push(`no salió el letrero de ${due}`);
    last = now;
    due = s.players[s.turn].cpu && (s.phase === 'draw' || s.phase === 'play') ? s.players[s.turn].name : null;
  };
  new MutationObserver((changes) => changes.flatMap((c) => [...c.addedNodes]).forEach((el) => {
    if (!el.classList?.contains('turn-sign') || el.classList.contains('mine')) return;
    const name = el.querySelector('strong').textContent, plate = el.querySelector('.plate').getBoundingClientRect(), table = document.querySelector('.middle')?.getBoundingClientRect();
    signs.seen++;
    if (name !== due) signs.wrong.push(`el letrero dice ${name} y le toca a ${due}`);
    else if (!table || Math.abs(plate.top + plate.height / 2 - table.top - table.height / 2) > 2 || plate.height < 90 || !el.querySelector('.avatar img')) signs.wrong.push(`el letrero de ${name} no está al centro, grande y con su foto`);
    due = null;
  })).observe(document, { childList: true, subtree: true });
}

async function open(name, act) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
  await page.addInitScript(() => { const wait = window.setTimeout; window.setTimeout = (fn, ms = 0, ...more) => wait(fn, ms / 12, ...more); }); // las pausas de los rivales, doce veces más cortas
  await page.addInitScript(watchTurns);
  page.on('pageerror', (e) => fail(name, e.message));
  await page.goto(site.url);
  await page.waitForSelector('.menu');
  try { console.log(name, JSON.stringify(await act(page))); } catch (e) { fail(name, e.message.split('\n').slice(0, 13).join('\n')); }
  await context.close();
}

await Promise.all([
  open('marcadores', (page) => page.evaluate(async () => (await import('/tests/marcadores.js')).run())),
  ...TABS.map((mode, i) => open(mode, async (page) => {
    await page.locator('.scoring label').nth(i).click();
    const log = await page.evaluate(async ([time, id]) => (await import('/tests/robot.js')).run(time, id), [seconds, mode]);
    if (log.turns < 10 || !log.rounds) fail(mode, 'casi no se jugó');
    const signs = await page.evaluate(() => window.signs);
    for (const x of new Set(signs.wrong)) fail(mode, x);
    if (!signs.seen) fail(mode, 'no salió ningún letrero de turno');
    log.signs = signs.seen;
    return log;
  })),
]);
await browser.close();
site.close();
console.log(bad ? `${bad} problemas` : '✓ sin problemas');
process.exit(bad ? 1 : 0);
