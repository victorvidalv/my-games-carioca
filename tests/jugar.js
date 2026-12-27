// Partidas de verdad en un navegador, tocando los botones, en los cuatro modos que se juegan sin conexión, y lo que dicen los marcadores:  node tests/jugar.js [segundos por modo]
// Falla si algo se cae, si en la mesa no se ve lo que hay o si un marcador no da la cuenta. Quién juega: robot.js; quién hace la cuenta: marcadores.js.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { chromium, openSite } from './sitio.js';

const seconds = Number(process.argv[2] ?? 40), TABS = ['clasica', 'torneo', 'eliminatoria', 'invertido']; // en el orden de las pestañas
const site = await openSite(), browser = await chromium.launch();
let bad = 0;
const fail = (...what) => { bad++; console.log('✗', ...what); };

async function open(name, act) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
  await page.addInitScript(() => { const wait = window.setTimeout; window.setTimeout = (fn, ms = 0, ...more) => wait(fn, ms / 12, ...more); }); // las pausas de los rivales, doce veces más cortas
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
    return log;
  })),
]);
await browser.close();
site.close();
console.log(bad ? `${bad} problemas` : '✓ sin problemas');
process.exit(bad ? 1 : 0);
