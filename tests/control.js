// Partidas enteras jugadas sólo con el control, en cada modo, y lo que tiene que seguir igual para el dedo y el mouse:  node tests/control.js [segundos por modo] [carpeta para las imágenes] [sólo estas partes, con comas]
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`. El control es de mentira (mando.js): lo que hace el navegador de la consola se prueba en una.
import { readFileSync } from 'node:fs';
import { chromium, openSite } from './sitio.js';

const seconds = Number(process.argv[2] ?? 40), folder = process.argv[3], only = process.argv[4]?.split(','), site = await openSite(), browser = await chromium.launch(), TV = { width: 1920, height: 1080 };
const saved = JSON.parse(readFileSync('tests/avances/1.84.json')), pad = readFileSync('tests/mando.js', 'utf8');
let bad = 0;
const fail = (...what) => { bad++; console.log('✗', ...what); };
const check = (ok, ...what) => { if (!ok) fail(...what); };

async function open(name, act, { fast = false, save = {}, viewport = TV, userAgent } = {}) {
  if (only && !only.includes(name)) return;
  const context = await browser.newContext({ viewport, userAgent, serviceWorkers: 'block', reducedMotion: fast ? 'reduce' : 'no-preference' }), page = await context.newPage();
  if (fast) await page.addInitScript(() => { const slow = window.realTimeout = window.setTimeout; window.setTimeout = (fn, ms = 0, ...more) => slow(fn, ms / 12, ...more); });
  await page.addInitScript(pad);
  page.on('pageerror', (e) => fail(name, e.stack));
  await page.goto(`${site.url}/README.md`);
  await page.evaluate((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, save);
  await page.goto(site.url);
  await page.waitForSelector('.menu');
  try { const out = await act(page); console.log(name, out ? JSON.stringify(out) : '✓'); } catch (e) { fail(name, e.message.split('\n').slice(0, 6).join('\n')); if (folder) await page.screenshot({ path: `${folder}/falla-${name}.png` }); }
  await context.close();
}
const look = (page) => page.evaluate(() => ({ focus: document.querySelectorAll('[data-foco]').length, bar: !!document.querySelector('.franja'), cls: document.body.className, table: document.querySelector('#app > *').getBoundingClientRect().height }));

await Promise.all([
  ...['clasica', 'torneo', 'eliminatoria', 'invertido', 'solitario'].map((mode) => open(mode, async (page) => {
    const log = await page.evaluate(async ([time, id]) => (await import('/tests/robot-control.js')).run(time, id), [seconds, mode]);
    if (mode === 'solitario' ? log.moves < 15 : log.turns < 6) fail(mode, 'casi no se jugó');
    return log;
  }, { fast: mode !== 'solitario' })),

  // Cada ventana del inicio se abre con A, se recorre entera con la cruceta y se cierra con B.
  open('ventanas', (page) => page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (s) => document.querySelector(s), out = [];
    const { pressables } = await import('/js/control/pantalla.js');
    const still = async () => { await wait(120); await Promise.race([Promise.all(document.getAnimations().filter((x) => x.effect.getTiming().iterations !== Infinity).map((x) => x.finished.catch(() => {}))), wait(2500)]); await wait(150); }; // la ventana ya terminó de entrar
    MANDO.connect(); await wait(400);
    for (let i = 0; i < 9 && $('dialog[open]'); i++) { await MANDO.press('A'); await wait(450); } // los premios que esperaban
    /** Todo lo que se alcanza desde el marco. */
    const reach = async () => {
      const { mark, items } = await import('/js/control/cerca.js').then(({ nearest }) => ({ items: pressables($('dialog[open]') ?? $('#app')), mark: nearest })), box = items.map((x) => x.getBoundingClientRect()), seen = new Set([Math.max(0, items.indexOf($('[data-foco]')))]), line = [...seen];
      while (line.length) { const at = line.pop(); for (const way of ['up', 'down', 'left', 'right']) { const others = items.map((_, i) => i).filter((i) => i !== at), to = others[mark(box[at], others.map((i) => box[i]), way)]; if (to !== undefined && !seen.has(to)) { seen.add(to); line.push(to); } } }
      return items.filter((_, i) => !seen.has(i)).map((x) => (x.getAttribute('aria-label') ?? x.textContent).slice(0, 30));
    };
    for (let tab = 0; tab < 6; tab++) {
      const name = $('.scoring :checked + span strong').textContent, lost = await reach();
      if (lost.length) throw new Error(`En ${name} no se llega a: ${lost.join(', ')}`);
      const openers = () => [...document.querySelectorAll('.menu :is(.gear, .opener, .chair, .mail, .event)')].filter((x) => x.offsetParent && !x.disabled); // al volver de otra pantalla, el inicio es nuevo
      for (let k = 0; k < openers().length; k++) {
        const el = openers()[k];
        const what = (el.getAttribute('aria-label') ?? el.textContent).slice(0, 30);
        el.click(); await still();
        const dlg = $('dialog[open]');
        if (!dlg) { if (!$('.menu')) { for (let i = 0; i < 4 && !$('.menu'); i++) { await MANDO.press('B'); await wait(300); } if (!$('.menu')) throw new Error(`De «${what}» no se vuelve con B`); } continue; }
        if (!$('dialog[open] [data-foco]')) throw new Error(`En «${what}» no hay marco`);
        const lost = await reach();
        if (lost.length) throw new Error(`En «${what}» no se llega a: ${lost.join(', ')}`);
        const f = $('.franja').getBoundingClientRect(), d = dlg.getBoundingClientRect();
        if (d.bottom > f.top + 1) throw new Error(`«${what}» queda debajo de la franja`);
        for (let i = 0; i < 3 && $('dialog[open]'); i++) { await MANDO.press('B'); await wait(320); }
        if ($('dialog[open]')) throw new Error(`«${what}» no se cierra con B`);
        out.push(what);
      }
      await MANDO.press('RB'); await wait(250);
    }
    return { ventanas: out.length };
  }), { save: saved }),

  // Sin control no hay nada; con el mouse o el dedo se esconde, y vuelve.
  open('convive', async (page) => {
    const before = await look(page);
    check(!before.focus && !before.bar && !before.cls.includes('control') && before.table === TV.height, 'sin control algo cambió', JSON.stringify(before));
    await page.evaluate(() => MANDO.connect()); await page.waitForTimeout(300);
    const on = await look(page);
    check(on.focus === 1 && on.bar && on.table < TV.height, 'al conectarlo no aparece', JSON.stringify(on));
    await page.mouse.move(300, 300); await page.mouse.move(340, 320); await page.waitForTimeout(100);
    const off = await look(page);
    check(!off.focus && !off.bar && off.table === TV.height, 'con el mouse no se esconde', JSON.stringify(off));
    await page.evaluate(() => MANDO.press('A')); await page.waitForTimeout(300);
    check((await look(page)).focus === 1 && !await page.locator('dialog[open]').count(), 'el primer botón debe mostrar el marco y nada más');
    await page.evaluate(() => MANDO.disconnect()); await page.waitForTimeout(200);
    check(!(await look(page)).bar, 'al desconectarlo no se va');
  }),

  // En la consola: el aviso mientras el control mueve el puntero de Edge, y un solo efecto por botón.
  open('consola', async (page) => {
    await page.waitForTimeout(200);
    check(/mantén apretado/.test(await page.locator('.franja').textContent()), 'no dice cómo pasar a los controles de juego');
    // El control llega a la página y además mueve el puntero: manda el puntero
    // La palanca se suelta apenas llega el puntero: con el equipo ocupado, soltarla desde aquí tardaba, y el juego creía que ningún puntero la seguía.
    await page.evaluate(() => { MANDO.connect(); MANDO.tilt(1, 0); addEventListener('pointermove', (e) => { if (e.clientX === 460) MANDO.tilt(0, 0); }); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); });
    await page.mouse.move(400, 400); await page.mouse.move(460, 420); await page.waitForTimeout(100);
    await page.evaluate(() => MANDO.press('A')); await page.evaluate(() => MANDO.press('A')); await page.waitForTimeout(200);
    check(!(await look(page)).focus && !await page.locator('dialog[open]').count(), 'con el puntero de Edge, A hizo dos cosas');
    // Ya en los controles de juego, la palanca no mueve ningún puntero
    await page.evaluate(() => MANDO.tilt(1, 0)); await page.waitForTimeout(600);
    await page.evaluate(() => MANDO.tilt(0, 0)); await page.evaluate(() => MANDO.press('A')); await page.waitForTimeout(250);
    check((await look(page)).focus === 1, 'al pasar a los controles de juego no aparece el marco');
    await page.goBack().catch(() => {}); await page.waitForTimeout(300);
    check(await page.locator('.menu').count() === 1, '«página anterior» sacó del juego');
  }, { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edge/44.18363.8131' }),
]);
await browser.close();
site.close();
console.log(bad ? `${bad} problemas` : '✓ sin problemas');
process.exit(bad ? 1 : 0);
