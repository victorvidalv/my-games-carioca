// Las cartas de Tessa en un navegador, de la primera a la última y en cada tamaño:  node tests/cartas.js [carpeta para las imágenes]
// Revisa que cada postal aparezca, que el mensaje se lea sin deslizar en el iPad, que nada se salga ni quede chico para el dedo, y que contestar, volver y releer funcione.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { readFileSync } from 'node:fs';
import { LETTERS } from '../js/letters/story.js';
import { TOUR_LINES } from '../js/letters/tour.js';
import { chromium, openSite } from './sitio.js';

const folder = process.argv[2], DAY = 864e5;
// fits: si el mensaje más largo tiene que caber sin deslizar
const SIZES = { ipad: [1180, 820, true], 'ipad-safari': [1180, 746, true], 'ipad-chico': [1024, 768, true], 'ipad-de-pie': [820, 1180, true], 'ipad-mini-de-pie': [744, 1133, true], telefono: [390, 844], 'telefono-chico': [375, 667], 'telefono-acostado': [844, 390] };
const site = await openSite({ 'Cache-Control': 'max-age=600' }), { url } = site, browser = await chromium.launch(), saved = JSON.parse(readFileSync('tests/avances/1.77.json'));
let bad = 0, seen = 0;
/** El recuerdo del Tour más largo que puede salir (js/letters/tour.js). */
const longest = (list) => list.reduce((best, x, i) => (x.length > list[best].length ? i : best), 0), [kind] = ['gano', 'segunda', 'tercera'].sort((a, b) => TOUR_LINES[b][longest(TOUR_LINES[b])].length - TOUR_LINES[a][longest(TOUR_LINES[a])].length);
const RECALL = { kind, city: 'ciudad-del-cabo', rival: 'winston', next: 'san-francisco', after: 'sigue', line: longest(TOUR_LINES[kind]), then: longest(TOUR_LINES.sigue) };
const fail = (...what) => { bad++; console.log('✗', ...what); };
/** Lo que se sale de la pantalla o es muy chico para el dedo, y si el mensaje cabe. */
const look = () => {
  const trouble = [], words = document.querySelector('.words');
  for (const el of document.querySelectorAll('.letters button, .letters h1, .postal, .soon, .sent')) {
    const r = el.getBoundingClientRect(), name = el.getAttribute('aria-label') ?? el.textContent.slice(0, 24);
    if (!r.width) continue;
    if (r.left < -.5 || r.right > innerWidth + .5 || r.top < -.5 || (r.bottom > innerHeight + .5 && !el.closest('.scroller'))) trouble.push(`se sale: ${name}`);
    if (el.matches('button') && Math.min(r.width, r.height) < 38) trouble.push(`chico: ${name}`);
  }
  const img = document.querySelector('.shown img');
  if (img && !img.naturalWidth) trouble.push('sin postal');
  return { trouble, over: words ? words.scrollHeight - words.clientHeight : 0, hand: words ? parseFloat(words.style.getPropertyValue('--hand')) : 0 };
};

await Promise.all(Object.entries(SIZES).map(async ([size, [width, height, fits]]) => {
  const hands = [], context = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' });
  for (let i = 0; i < LETTERS.length; i++) {
    const page = await context.newPage(), at = `${size} ${LETTERS[i].id}:`;
    page.on('pageerror', (e) => fail(at, e.message));
    await page.goto(`${url}/README.md`);
    // Lo más largo que puede salir: con nombre, con la reacción más larga y con recuerdo
    const long = i && LETTERS[i - 1].replies.toSorted((a, b) => b.back.length - a.back.length)[0].id;
    await page.evaluate(([all, i, long, DAY, recall]) => {
      localStorage.clear();
      const put = (k, v) => localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
      for (const [k, v] of Object.entries(all)) put(k, v);
      put('carioca.ajustes', { ...all['carioca.ajustes'], name: 'Carolina' });
      put('carioca.cartas', { read: Array.from({ length: i + 1 }, (_, n) => ({ at: Date.now() - (i + 1 - n) * 4 * DAY, ...(n === i - 1 && { reply: long }), ...(n === i && { recall }) })) });
    }, [saved, i, long, DAY, RECALL]);
    await page.goto(url);
    await page.waitForSelector('.menu'); await page.waitForTimeout(200);
    for (let k = 0; k < 8 && await page.locator('dialog[open]').count(); k++) { await page.locator('dialog[open] .btn').last().click(); await page.waitForTimeout(120); }
    await page.click('.mail');
    await page.waitForSelector('.bundle');
    if (await page.locator('.bundle li button').count() !== Math.min(i + 2, LETTERS.length)) fail(at, 'no están la nueva y todas las leídas');
    const pile = await page.evaluate(look); pile.trouble.forEach((x) => fail(at, 'buzón:', x));
    await page.locator('.bundle li button').nth(i + 1 < LETTERS.length ? 1 : 0).click();
    await page.waitForSelector('.shown'); await page.evaluate(() => document.querySelector('.shown img').decode().catch(() => {}));
    (await page.evaluate(look)).trouble.forEach((x) => fail(at, 'postal:', x));
    if (folder) await page.screenshot({ path: `${folder}/${size}-${i + 1}-postal.png` });
    await page.click('footer .btn'); await page.waitForSelector('.written');
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(80);
    await page.locator('.answers .btn').nth(1).click();
    const { trouble, over, hand } = await page.evaluate(look);
    trouble.forEach((x) => fail(at, 'mensaje:', x));
    if (fits && over > 1) fail(at, `el mensaje no cabe por ${over}`);
    hands.push(over > 1 ? `${hand}+${over}` : hand);
    if (folder) await page.screenshot({ path: `${folder}/${size}-${i + 1}.png` });
    if (await page.evaluate(() => JSON.parse(localStorage['carioca.cartas']).read.at(-1).reply) !== LETTERS[i].replies[1].id) fail(at, 'la respuesta no quedó guardada');
    seen++;
    await page.close();
  }
  await context.close();
  console.log(size, 'letra:', hands.join(' '));
}));
await browser.close(); site.close();
console.log(bad ? `${bad} problemas` : `${seen} cartas revisadas, sin problemas`);
process.exit(bad ? 1 : 0);
