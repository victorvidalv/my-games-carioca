// Los minieventos de la semana en un navegador, de la portada al final, con el reloj en su día:  node tests/eventos.js
// Falla si algo se cae, si la partida no llega al final, si no hay una revancha, y sólo una, si al cerrar el juego antes de girar cambia lo que sale, o si se toca lo que ya estaba guardado.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { readFileSync } from 'node:fs';
import { chromium, openSite } from './sitio.js';

const DAYS = { ruleta: '2027-01-04T15:00:00Z', trios: '2027-01-07T15:00:00Z', gran: '2027-01-10T15:00:00Z' }, ROUNDS = { ruleta: 5, trios: 3, gran: 'todas las' }, MODE = { gran: 'eliminatoria' }, SECONDS = 300;
const SAVE = JSON.parse(readFileSync(new URL('./avances/1.95.json', import.meta.url), 'utf8'));
const site = await openSite(), browser = await chromium.launch();
let bad = 0;
const check = (ok, ...what) => { if (!ok) { bad++; console.log('✗', ...what); } };

await Promise.all(Object.entries(DAYS).map(async ([id, day]) => {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage();
  await page.addInitScript(({ save, at }) => {
    const wait = window.setTimeout, Real = Date, shift = at - Real.now();
    window.setTimeout = (fn, ms = 0, ...more) => wait(fn, ms / 12, ...more);
    window.Date = class extends Real { constructor(...args) { if (args.length) super(...args); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
    if (!localStorage.length) for (const [key, value] of Object.entries(save)) localStorage.setItem(key, JSON.stringify(value));
  }, { save: SAVE, at: Date.parse(day) });
  page.on('pageerror', (e) => check(false, id, e.message));
  const mode = `${MODE[id] ?? 'clasica'}-${id}`, key = `carioca.partida.${mode}`, read = (k) => page.evaluate((x) => JSON.parse(localStorage.getItem(x)), k);
  try {
    await page.goto(site.url);
    await page.waitForSelector('.menu');
    if (await page.$('dialog[open]')) await page.locator('dialog[open] .btn').last().click();
    const others = () => page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('carioca.partida') && !/ruleta|trios|gran/.test(k)).sort().join('\n')), before = await others();
    await page.click('button.event', { force: true });
    await page.click('.event-door .btn.solid');
    await page.waitForFunction((k) => localStorage.getItem(k), key);
    if (id === 'gran') { await page.click('.tournament .btn.solid'); await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).state, key); }
    const { rounds, hands } = (await read(key)).state;
    await page.reload(); // se cierra el juego antes de girar o de jugar
    await page.waitForSelector('button.event');
    const again = (await read(key)).state;
    check(String(again.rounds) === String(rounds) && JSON.stringify(again.hands[0].map((c) => c.id).sort()) === JSON.stringify(hands[0].map((c) => c.id).sort()), id, 'al volver, cambió lo que salía');
    const log = await page.evaluate(async ([time, mode]) => (await import('/tests/robot.js')).run(time, mode), [SECONDS, mode]);
    check(log.over, id, 'no llegó al final, o se puede jugar otra vez');
    check((await read('carioca.eventos'))[id].step === 4, id, 'no quedó como jugado');
    check(log.again === 1, id, 'revanchas:', log.again ?? 0);
    check(!(await read(key)), id, 'quedó una partida guardada');
    check(await others() === before, id, 'cambió una partida de otro modo');
    check(Object.keys((await read('carioca.eventos.historia'))[id]).length === 2, id, 'la historia no tiene las dos partidas');
    if (id === 'ruleta') check(log.spins >= 1, id, 'la persona no giró nunca');
    console.log(id, ROUNDS[id], 'rondas', JSON.stringify(log), '·', await page.textContent('.event.coming'));
  } catch (e) { check(false, id, e.message.split('\n').slice(0, 8).join('\n')); }
  await context.close();
}));
await browser.close();
site.close();
console.log(bad ? `${bad} problemas` : '✓ sin problemas');
process.exit(bad ? 1 : 0);
