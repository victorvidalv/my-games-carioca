// Los cinco inicios en un navegador, con lo que dejaron guardado las versiones anteriores:  node tests/inicio.js [carpeta para las imágenes]
// Revisa que en cada tamaño todo quepa, que nada cambie de lugar al pasar de un modo a otro, que nada quede encima de otra cosa ni sea muy chico para el dedo, y que lo que estaba a medias se pueda seguir.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, normalize } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const folder = process.argv[2], TABS = ['clasica', 'torneo', 'eliminatoria', 'invertido', 'calle'];
// fits: si tiene que caber sin deslizar
const SIZES = { ipad: [1180, 820], 'ipad-safari': [1180, 746], 'ipad-chico': [1024, 768], 'ipad-pro': [1366, 1024], 'ipad-de-pie': [820, 1180], 'ipad-chico-de-pie': [768, 1024], 'ipad-mini-de-pie': [744, 1133], telefono: [390, 844], 'telefono-chico': [375, 667, false], 'telefono-acostado': [844, 390], computador: [1440, 900] };
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/json', '.m4a': 'audio/mp4' };
const site = createServer((req, res) => {
  const path = normalize(req.url.split('?')[0]).replace(/^\/$/, '/index.html');
  try { const body = readFileSync(`.${path}`); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'text/plain' }); res.end(body); } catch { res.writeHead(404); res.end(); }
});
await new Promise((ok) => site.listen(0, '127.0.0.1', ok));
const url = `http://localhost:${site.address().port}`, browser = await chromium.launch(), saves = { nada: {}, ...Object.fromEntries(readdirSync('tests/avances').map((f) => [f.replace('.json', ''), JSON.parse(readFileSync(`tests/avances/${f}`))])) };
let bad = 0, seen = 0;
const fail = (...what) => { bad++; console.log('✗', ...what); };

async function open([width, height], saved) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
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
  for (const save of size === 'ipad' ? Object.keys(saves) : ['nada', Object.keys(saves).at(-1)]) {
    const { context, page, errors } = await open([width, height], saves[save]);
    let first = null;
    for (const [i, tab] of TABS.entries()) {
      await page.locator('.scoring label').nth(i).click();
      await page.waitForTimeout(60);
      const { places, over, trouble } = await page.evaluate(look), where = `${size}, ${save}, ${tab}:`;
      first ??= places;
      seen++;
      // De un modo a otro, ni el ancho del nombre ni el alto de los botones; lo demás, a lo más 2 px.
      for (const [part, now] of Object.entries(places)) if (!now || now.some((v, k) => Math.abs(v - first[part][k]) > 2)) fail(where, part, String(first[part]), '→', String(now));
      if (fits && over > 0) fail(where, `sobran ${over} px`);
      for (const x of new Set(trouble)) fail(where, x);
      if (folder) { await page.waitForTimeout(650); await page.screenshot({ path: `${folder}/${size}-${save}-${tab}.png` }); }
    }
    for (const e of errors) fail(size, save, e);
    await context.close();
  }
}));

// Lo que estaba a medias se sigue, en cada modo y desde cada versión.
await Promise.all(Object.entries(saves).filter(([save]) => save !== 'nada').map(async ([save, saved]) => {
  // Hasta la 1.25 había una sola partida guardada para todos los modos, y se abre en el suyo.
  const only = saved['carioca.partida'], its = only && (typeof only === 'string' ? JSON.parse(only) : only).state.scoring, home = TABS.includes(its) ? its : 'clasica';
  for (const [i, tab] of TABS.slice(0, 4).entries()) {
    if (!saved[`carioca.partida.${tab}`] && !(only && tab === home)) continue;
    const { context, page, errors } = await open(SIZES.ipad, saved);
    await page.locator('.scoring label').nth(i).click();
    const resume = page.locator('.go .resume');
    if (!await resume.count()) fail(save, tab, 'no ofrece «Continuar»');
    else { await resume.click(); await page.waitForTimeout(500); if (await page.locator('.menu').count()) fail(save, tab, '«Continuar» no abre la partida'); }
    for (const e of errors) fail(save, tab, e);
    seen++;
    await context.close();
  }
}));
await browser.close();
site.close();
console.log(bad ? `${bad} problemas en ${seen} pantallas` : `✓ ${seen} pantallas`);
process.exit(bad ? 1 : 0);
