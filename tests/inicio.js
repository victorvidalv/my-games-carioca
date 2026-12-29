// Los seis inicios en un navegador, con lo que dejaron guardado las versiones anteriores:  node tests/inicio.js [carpeta para las imágenes]
// Revisa que en cada tamaño todo quepa, que nada cambie de lugar al pasar de un modo a otro, que nada quede encima de otra cosa ni sea muy chico para el dedo, que lo que estaba a medias se pueda seguir, y que cada ventana se cierre con su botón, también las que se abren desde la mesa.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { readFileSync, readdirSync } from 'node:fs';
import { chromium, openSite } from './sitio.js';

const folder = process.argv[2], TABS = ['clasica', 'torneo', 'eliminatoria', 'invertido', 'solitario', 'calle'];
// fits: si tiene que caber sin deslizar
const SIZES = { ipad: [1180, 820], 'ipad-safari': [1180, 746], 'ipad-chico': [1024, 768], 'ipad-pro': [1366, 1024], 'ipad-de-pie': [820, 1180], 'ipad-chico-de-pie': [768, 1024], 'ipad-mini-de-pie': [744, 1133], telefono: [390, 844], 'telefono-chico': [375, 667, false], 'telefono-acostado': [844, 390], computador: [1440, 900] };
const site = await openSite(), { url } = site, browser = await chromium.launch(), saves = { nada: {}, ...Object.fromEntries(readdirSync('tests/avances').sort((a, b) => a.split('.')[1] - b.split('.')[1]).map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`tests/avances/${f}`))])) };
let bad = 0, seen = 0;
/** Todas las tareas, de a pocas a la vez: con treinta páginas juntas, alguna se demora tanto que parece falla. */
const some = (jobs, at = 8) => Promise.all(Array.from({ length: at }, async () => { for (let job; (job = jobs.shift());) await job(); }));
const fail = (...what) => { bad++; console.log('✗', ...what); };

// El inicio cambia con el día: uno sin nada de Tessa, el de su carta, el de su llamada y el de su visita. Fijos, para que la prueba diga lo mismo cuando se corra.
const DAYS = ['2026-12-28', '2026-12-29', '2026-12-30', '2027-01-02'], daysOf = (size) => (size.startsWith('telefono') ? DAYS.slice(0, 1) : DAYS); // el juego es para iPad y computador: en teléfono, sólo un día sin nada
async function open([width, height], saved, day = DAYS[1]) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date(`${day}T16:00:00Z`));
  await page.goto(`${url}/README.md`);
  await page.evaluate((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, saved);
  await page.goto(url);
  await page.waitForSelector('.menu');
  await page.waitForTimeout(300);
  for (let i = 0; i < 8 && await page.locator('dialog[open]').count(); i++) { await page.locator('dialog[open] .btn').last().click(); await page.waitForTimeout(150); } // los premios que esperaban
  return { context, page, errors };
}
/** Dónde está cada parte, y lo que se sale, se tapa o no se alcanza con el dedo. */
const look = () => {
  const menu = document.querySelector('.menu'), box = (s) => { const el = [...document.querySelectorAll(s)].find((x) => x.offsetParent), r = el?.getBoundingClientRect(); return r && [r.x, r.y, r.width, r.height].map(Math.round); };
  const shown = [...menu.querySelectorAll('button, li.feat, h1, h2, .motto, .star-count')].filter((x) => x.offsetParent), trouble = [], all = shown.map((el) => [el, el.getBoundingClientRect()]);
  const name = (el) => el.getAttribute('aria-label') ?? el.textContent.slice(0, 24);
  for (const [el, r] of all) {
    if (r.left < 0 || r.right > innerWidth + .5) trouble.push(`se sale: ${name(el)}`);
    if (el.matches('button') && (r.width < 38 || r.height < 29)) trouble.push(`muy chico: ${name(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (el.matches('li.feat, .to-table') && el.scrollHeight > el.clientHeight + 1) trouble.push(`no cabe: ${name(el)}`);
    for (const [other, o] of all) if (el !== other && !el.contains(other) && !other.contains(el) && Math.min(r.right, o.right) - Math.max(r.left, o.left) > 2 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 2) trouble.push(`${name(el)} encima de ${name(other)}`);
  }
  return { places: { nombre: box('.cover h1'), botones: box('.go'), bandeja: box('.setup'), fila: box('.duo') }, over: menu.scrollHeight - menu.clientHeight, trouble };
};

await Promise.all(Object.entries(SIZES).map(async ([size, [width, height, fits = true]]) => {
  const all = Object.keys(saves), pairs = size === 'ipad' ? all.map((save, i) => [save, DAYS[i % DAYS.length]]) : [];
  for (const [save, day] of [...pairs, ...daysOf(size).flatMap((d) => [['nada', d], [all.at(-1), d]])]) {
    const { context, page, errors } = await open([width, height], saves[save], day);
    let first = null;
    for (const [i, tab] of TABS.entries()) {
      await page.locator('.scoring label').nth(i).click();
      await page.waitForTimeout(60);
      const { places, over, trouble } = await page.evaluate(look), where = `${size}, ${save}, ${day}, ${tab}:`;
      first ??= places;
      seen++;
      // De un modo a otro, ni el ancho del nombre ni el alto de los botones; lo demás, a lo más 2 px.
      for (const [part, now] of Object.entries(places)) if (!now || now.some((v, k) => Math.abs(v - first[part][k]) > 2)) fail(where, part, String(first[part]), '→', String(now));
      if (fits && over > 0) fail(where, `sobran ${over} px`);
      for (const x of new Set(trouble)) fail(where, x);
      if (folder) { await page.waitForTimeout(650); await page.screenshot({ path: `${folder}/${size}-${save}-${day}-${tab}.png` }); }
    }
    for (const e of errors) fail(size, save, e);
    await context.close();
  }
}));

// Lo que estaba a medias se sigue, en cada modo y desde cada versión.
await some(Object.entries(saves).filter(([save]) => save !== 'nada').map(([save, saved]) => async () => {
  // Hasta la 1.25 había una sola partida guardada para todos los modos, y se abre en el suyo.
  const only = saved['carioca.partida'], its = only && (typeof only === 'string' ? JSON.parse(only) : only).state.scoring, home = TABS.includes(its) ? its : 'clasica';
  for (const [i, tab] of TABS.slice(0, 4).entries()) {
    if (!saved[`carioca.partida.${tab}`] && !(only && tab === home)) continue;
    const { context, page, errors } = await open(SIZES.ipad, saved);
    await page.locator('.scoring label').nth(i).click();
    const resume = page.locator('.go:not([hidden]) .resume');
    if (!await resume.count()) fail(save, tab, 'no ofrece «Continuar»');
    else { await resume.click(); await page.waitForTimeout(500); if (await page.locator('.menu').count()) fail(save, tab, '«Continuar» no abre la partida'); }
    for (const e of errors) fail(save, tab, e);
    seen++;
    await context.close();
  }
}));
// Cada ventana se abre y se cierra apretando de verdad, en el lugar donde está el botón: si algo lo tapa, aunque no se vea, se nota aquí.
const CLOSE = /^(Volver|Volver a la mesa|Listo|Cancelar|Cerrar)$/;
/** Abre con ese botón y cierra lo que haya abierto. Devuelve si abrió algo. */
async function openAndShut(page, opener, where) {
  const name = (await opener.getAttribute('aria-label') ?? await opener.innerText()).split('\n')[0], press = (x) => x.click({ timeout: 2500 }).then(() => true, () => false), shown = page.locator('dialog[open]');
  if (!await press(opener)) { fail(where, `no se puede apretar «${name}»`); return false; }
  await page.waitForTimeout(150);
  if (!await shown.count()) return false;
  seen++;
  const title = await shown.last().getAttribute('aria-label'), buttons = await shown.last().locator('button:visible').all();
  const labels = await Promise.all(buttons.map(async (b) => (await b.getAttribute('aria-label') ?? await b.innerText()).trim())), at = labels.findIndex((x) => CLOSE.test(x));
  if (at < 0) fail(where, `«${title}» no tiene con qué cerrarse`);
  else if (!await press(buttons[at])) fail(where, `«${labels[at]}» no se puede apretar en «${title}»: algo lo tapa`);
  await page.waitForTimeout(150);
  if (await shown.count()) { fail(where, `«${title}» no se cierra`); await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close())); }
  return true;
}
const newest = Object.keys(saves).at(-1);
await some(['computador', 'ipad', 'ipad-de-pie', 'telefono', 'telefono-acostado'].flatMap((size) => TABS.map((tab, i) => async () => {
  const { context, page, errors } = await open(SIZES[size], saves[newest], daysOf(size)[1] ?? DAYS[0]);
  await page.locator('.scoring label').nth(i).click();
  await page.waitForTimeout(100);
  const openers = page.locator('.menu :is(.gear, .opener, .chair, .go .btn:not(.resume)):visible:enabled');
  for (let k = 0, n = await openers.count(); k < n; k++) if (!await openAndShut(page, openers.nth(k), `${size}, ${tab}:`)) fail(size, tab, `el botón ${k + 1} no abre nada`);
  if (await page.locator('.go:not([hidden]) .resume').count()) {
    await page.locator('.go:not([hidden]) .resume').click();
    await page.waitForTimeout(500);
    await page.locator('.round-sign').waitFor({ state: 'detached', timeout: 9000 }).catch(() => fail(size, tab, 'el letrero de la ronda no se va')); // si quedó al empezar una ronda, se anuncia primero
    // Un duelo a medias abre la mesa; en el torneo, los puntajes llevan además al cuadro.
    if (await page.locator('.table button.round').count()) {
      await openAndShut(page, page.locator('button.round'), `${size}, mesa de ${tab}:`);
      if (tab === 'eliminatoria') {
        await page.locator('button.round').click();
        if (!await openAndShut(page, page.locator('dialog[open] button', { hasText: /cuadro/i }), `${size}, mesa de ${tab}:`)) fail(size, 'el torneo no muestra su cuadro');
      }
    }
  }
  for (const e of errors) fail(size, tab, e);
  await context.close();
})));
await browser.close();
site.close();
console.log(bad ? `${bad} problemas en ${seen} pantallas` : `✓ ${seen} pantallas`);
process.exit(bad ? 1 : 0);
