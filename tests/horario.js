// El horario de los eventos en un navegador: qué pasa si dan las 23:00 con algo a medias, en la mesa, en el final, en el inicio o con el juego cerrado:  node tests/horario.js
// Lo que quedó a medias de un evento tiene que acabarse, lo ganado conservarse y lo de los demás modos no tocarse.
// Necesita Playwright (NODE_PATH=$(npm root -g)). No es parte de `npm test`.
import { readFileSync } from 'node:fs';
import { chromium, openSite } from './sitio.js';
import { endings } from '../tools/prueba/finales.js';

const SAVE = JSON.parse(readFileSync(new URL('./avances/1.95.json', import.meta.url), 'utf8')), ENDS = endings(SAVE), SHOTS = process.argv[2];
const dayOf = (d) => Date.UTC(2027, 0, d) / 864e5, at = (d, hour, minute = 0) => Date.UTC(2027, 0, d, hour + 3, minute); // en enero, Chile va tres horas atrás
const MON = 4, WED = 6, THU = 7, SAT = 9, SUN = 10, TESSA = { 'carioca.visita': { since: dayOf(-60) }, 'carioca.cartas': null };
const GAME = { ruleta: 'carioca.partida.clasica-ruleta', trios: 'carioca.partida.clasica-trios', gran: 'carioca.partida.eliminatoria-gran', llamada: 'carioca.partida.torneo-llamada', parejas: 'carioca.partida.torneo' };
/** Un minievento en su último turno. step: 1 la primera, 3 la revancha. */
const mini = (id, d, ends, step = 1) => ({ ...TESSA, ...Object.fromEntries(Object.entries(ENDS[ends]).map(([k, v]) => [k, v && { ...v, event: dayOf(d) }])), 'carioca.eventos': { [id]: { day: dayOf(d), step, cast: ['daisy', 'grace'] } } });
const call = (ends) => ({ ...TESSA, ...Object.fromEntries(Object.entries(ENDS[ends]).map(([k, v]) => [k, { ...v, call: dayOf(WED) }])), 'carioca.llamada': { day: dayOf(WED), step: 2, id: 'cafe', said: ['hello'], seen: { cafe: dayOf(WED) }, ends: {}, foes: [] } });
const SEEN = { 'carioca.visita': { since: dayOf(-60), told: dayOf(SUN) } };
/** El Gran Torneo entre duelos, con esa cantidad ganada. */
const board = (won) => { const x = mini('gran', SUN, won ? 'fuera' : 'duelo'), { tournament, event } = x[GAME.gran]; return { ...x, [GAME.gran]: { tournament, event } }; };
const pair = { ...TESSA, ...ENDS.pareja, 'carioca.visita': { since: dayOf(-60), told: dayOf(SAT), sat: dayOf(SAT), played: dayOf(SAT) } };

const site = await openSite(), browser = await chromium.launch();
let bad = 0;

async function play(name, zone, start, saved, steps) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: zone, serviceWorkers: 'block', reducedMotion: 'reduce' }), page = await context.newPage(), wrong = [];
  const check = (ok, ...what) => { if (!ok) wrong.push(what.join(' ')); };
  page.on('pageerror', (e) => check(false, e.message));
  await page.addInitScript(({ save, at }) => {
    const Real = Date, now = () => Math.floor(Number(localStorage.getItem('reloj')) + performance.now()); // entero, como el de verdad
    if (!localStorage.length) { localStorage.setItem('reloj', at); for (const [key, value] of Object.entries(save)) if (value) localStorage.setItem(key, JSON.stringify(value)); }
    window.Date = class extends Real { constructor(...args) { if (args.length) super(...args); else super(now()); } static now() { return now(); } };
  }, { save: { ...SAVE, ...saved }, at: start });
  const it = {
    page, check,
    read: (key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
    /** Las partidas a medias de lo que no es un evento. */
    others: () => page.evaluate((own) => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('carioca.partida') && !own.includes(k)).sort()), Object.values(GAME)),
    clock: (ms) => page.evaluate((x) => { localStorage.setItem('reloj', x - performance.now()); }, ms),
    open: async (ms) => { if (ms) await page.evaluate((x) => localStorage.setItem('reloj', x), ms); await (ms ? page.reload() : page.goto(site.url)); await page.waitForSelector('.menu'); await page.waitForTimeout(500); },
    /** Mira la hora, como cada 20 segundos. */
    look: async () => { await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(400); },
    click: (label) => page.locator('dialog[open] button, button', { hasText: label }).last().click({ timeout: 5000 }),
    has: async (text) => (await page.locator('body').innerText()).toLowerCase().includes(text.toLowerCase()),
    says: async (text) => check(await it.has(text), `no dice «${text}»`),
    event: async () => { await page.click('button.event', { force: true }); await page.waitForSelector('.table, .tournament'); await page.waitForTimeout(700); },
    leave: async () => { await page.click('button[aria-label="Guardar y salir"]'); await page.waitForTimeout(400); },
    gone: async (id) => check(!(await it.read(GAME[id])), `quedó la partida de ${id}`),
    step: async (id, want) => { const { step } = (await it.read('carioca.eventos'))[id]; check(step === want, `${id} quedó en ${step}`); },
    shot: (tag) => SHOTS && page.screenshot({ path: `${SHOTS}/${tag}.png` }),
    /** Juega el último turno, el de quien cierra. */
    finish: async (mode = 'clasica-trios') => { await page.evaluate(async (mode) => { const wait = window.setTimeout; window.setTimeout = (fn, ms = 0, ...more) => wait(fn, ms / 12, ...more); (await import('/tests/robot.js')).run(40, mode).catch(() => {}); }, mode); },
    /** Lo mismo, y se queda en el final: quien juega solo no toca esos botones. */
    last: async (mode, label = 'Revancha') => {
      await page.evaluate(() => document.addEventListener('click', (e) => { if (!e.isTrusted && /Revancha|Inicio|Jugar contra/.test(e.target.closest('button')?.textContent)) e.stopImmediatePropagation(); }, true));
      await it.finish(mode); await page.locator('button', { hasText: label }).last().waitFor({ timeout: 40000 });
    },
  };
  try { await it.open(); const before = await it.others(); await steps(it); check(await it.others() === before, 'cambió la partida de otro modo'); } catch (e) { check(false, e.message.split('\n').slice(0, 4).join(' ')); await it.shot(`falla-${name.replace(/\W+/g, '-')}`); }
  await context.close();
  bad += wrong.length;
  console.log(wrong.length ? '✗' : '✓', name, wrong.join(' · '));
}

const CASES = [
  ['a medias y dentro del horario: se sigue', 'America/Santiago', at(MON, 12), mini('ruleta', MON, 'ruleta'), async (it) => {
    await it.says('Quedó a la mitad'); await it.event(); await it.leave(); await it.says('Puedes seguir hasta las 23:00'); await it.shot('hasta-las-23');
    await it.open(at(MON, 22, 58)); await it.says('Quedó a la mitad'); await it.step('ruleta', 1);
  }],
  ['juego cerrado y abierto a las 23:05', 'America/Santiago', at(MON, 12), mini('ruleta', MON, 'ruleta'), async (it) => {
    await it.open(at(MON, 23, 5)); await it.says('La ruleta ya cerró. ¡Hasta el próximo lunes!'); await it.shot('ya-cerro'); await it.gone('ruleta'); await it.step('ruleta', 4); it.check(!(await it.page.$('button.event')), 'todavía se puede tocar');
  }],
  ['guardada con una versión anterior y abierta al otro día, con el equipo en Tokio', 'Asia/Tokyo', at(MON + 1, 9), mini('ruleta', MON, 'ruleta'), async (it) => { await it.gone('ruleta'); await it.step('ruleta', 4); }],
  ['dan las 23:00 en el inicio', 'America/New_York', at(MON, 22, 59), mini('ruleta', MON, 'ruleta', 3), async (it) => {
    await it.says('Quedó a la mitad'); await it.clock(at(MON, 23)); await it.look(); await it.gone('ruleta'); await it.step('ruleta', 4); await it.says('ya cerró');
  }],
  ['dan las 23:00 con el botón a la vista', 'America/Santiago', at(MON, 22, 59), mini('ruleta', MON, 'ruleta'), async (it) => { await it.clock(at(MON, 23)); await it.page.click('button.event', { force: true }); await it.page.waitForTimeout(400); await it.gone('ruleta'); it.check(!(await it.page.$('.table')), 'abrió la mesa'); }],
  ['dan las 23:00 en la puerta', 'America/Santiago', at(THU, 22, 59), TESSA, async (it) => {
    await it.page.click('button.event', { force: true }); await it.says('hasta las 23:00'); await it.page.waitForTimeout(500); await it.shot('puerta'); await it.clock(at(THU, 23)); await it.click('Jugar'); await it.page.waitForTimeout(400); await it.says('ya cerró'); it.check(!(await it.page.$('.table')), 'abrió la mesa'); await it.gone('trios');
  }],
  ['antes de las 8:00 no se puede, y a las 8:00 sí', 'Europe/Madrid', at(THU, 7, 59), TESSA, async (it) => { await it.says('Hoy, a las 8'); it.check(!(await it.page.$('button.event')), 'ya se puede tocar'); await it.clock(at(THU, 8)); await it.look(); it.check(await it.page.$('button.event'), 'no se abrió'); }],
  ['dan las 23:00 en la mesa: avisa antes de salir', 'America/Santiago', at(MON, 22, 50), mini('ruleta', MON, 'ruleta'), async (it) => {
    await it.event(); await it.clock(at(MON, 23, 10)); await it.leave(); await it.says('¿Terminamos por hoy?'); await it.shot('salir'); await it.click('Seguir jugando'); await it.page.waitForTimeout(300); it.check(await it.page.$('.table'), 'se salió igual'); it.check(await it.read(GAME.ruleta), 'se borró antes de tiempo');
    await it.leave(); await it.click('Salir'); await it.page.waitForSelector('.menu'); await it.gone('ruleta'); await it.step('ruleta', 4);
  }],
  ['termina pasadas las 23:00: vale, y sin revancha', 'America/Santiago', at(THU, 22, 50), mini('trios', THU, 'trios'), async (it) => {
    await it.event(); await it.clock(at(THU, 23, 40)); await it.finish(); await it.page.waitForFunction(() => JSON.parse(localStorage.getItem('carioca.eventos')).trios.step > 1, null, { timeout: 40000 }); await it.page.waitForTimeout(100);
    it.check(!(await it.page.locator('.finale-actions button', { hasText: 'Revancha' }).count()), 'ofrece la revancha'); await it.page.waitForSelector('.menu', { timeout: 20000 });
    it.check((await it.read('carioca.eventos.historia'))?.trios, 'no quedó en la historia'); await it.gone('trios');
  }],
  ['el Gran Torneo a medias, abierto el lunes: recuerda hasta dónde llegó', 'America/Santiago', at(SUN, 20), { ...mini('gran', SUN, 'copa'), 'carioca.visita': { since: dayOf(-60), told: dayOf(SUN) } }, async (it) => {
    await it.open(at(SUN + 1, 7)); await it.says('Llegaste a la final'); await it.shot('gran-cerro'); await it.gone('gran'); await it.step('gran', 4);
    const past = (await it.read('carioca.eventos.historia')).gran; it.check(JSON.stringify(past) === JSON.stringify({ [dayOf(SUN)]: [0, 1] }), JSON.stringify(past));
  }],
  ['el Gran Torneo en la mesa pasadas las 23:00', 'America/Santiago', at(SUN, 22), { ...mini('gran', SUN, 'fuera'), 'carioca.visita': { since: dayOf(-60), told: dayOf(SUN) } }, async (it) => { await it.event(); await it.clock(at(SUN, 23, 30)); await it.leave(); await it.says('el Gran Torneo se cierra hasta el próximo domingo'); await it.click('Salir'); await it.page.waitForSelector('.menu'); await it.says('Llegaste a los cuartos de final'); await it.gone('gran'); }],
  ['el Gran Torneo: gana el duelo pasadas las 23:00 y no hay otro', 'America/Santiago', at(SUN, 22, 50), { ...mini('gran', SUN, 'duelo'), ...SEEN }, async (it) => {
    await it.event(); await it.clock(at(SUN, 23, 10)); await it.last('eliminatoria-gran', 'Inicio');
    await it.says('Llegaste a los cuartos de final'); await it.says('Hoy ganaste un duelo'); it.check(!await it.page.getByText('Jugar contra').count(), 'ofrece otro duelo'); await it.page.waitForTimeout(1200); await it.shot('gran-hasta-aqui');
    await it.gone('gran'); await it.step('gran', 4); const past = JSON.stringify((await it.read('carioca.eventos.historia')).gran); it.check(past === JSON.stringify({ [dayOf(SUN)]: [0, 3] }), past);
    await it.click('Inicio'); await it.page.waitForSelector('.menu'); it.check(!(await it.page.$('button.event')), 'todavía se puede tocar');
  }],
  ['el Gran Torneo: dan las 23:00 mirando el cuadro', 'America/Santiago', at(SUN, 22, 50), { ...board(1), ...SEEN }, async (it) => {
    await it.event(); await it.says('Jugar contra'); await it.clock(at(SUN, 23)); await it.click('Jugar contra'); await it.page.waitForTimeout(500); it.check(!(await it.page.$('.table')), 'empezó otro duelo'); await it.says('Llegaste a los cuartos de final'); await it.gone('gran'); await it.step('gran', 4);
  }],
  ['el Gran Torneo: dan las 23:00 antes del primer duelo', 'America/Santiago', at(SUN, 22, 50), { ...board(0), ...SEEN }, async (it) => {
    await it.event(); await it.clock(at(SUN, 23)); await it.click('Jugar contra'); await it.page.waitForTimeout(500); it.check(!(await it.page.$('.table')), 'empezó un duelo'); await it.says('El Gran Torneo ya cerró'); await it.shot('gran-sin-jugar'); await it.gone('gran'); it.check(!(await it.read('carioca.eventos.historia'))?.gran, 'anotó algo');
  }],
  ['el Gran Torneo: el siguiente duelo, antes de las 23:00, sí', 'America/Santiago', at(SUN, 22, 50), { ...board(1), ...SEEN }, async (it) => { await it.event(); await it.click('Jugar contra'); await it.page.waitForSelector('.table'); it.check((await it.read(GAME.gran))?.state, 'no empezó'); }],
  ...[['ruleta', MON, 'ruleta', 'clasica-ruleta'], ['trios', THU, 'trios', 'clasica-trios']].map(([id, d, ends, mode]) => [`${id}: dan las 23:00 con la revancha a la vista`, 'America/Santiago', at(d, 22, 50), mini(id, d, ends), async (it) => {
    await it.event(); await it.last(mode); await it.clock(at(d, 23)); await it.click('Revancha'); await it.page.waitForSelector('.menu', { timeout: 8000 }); await it.says('ya cerró'); await it.gone(id);
  }]),
  ['la llamada: dan las 23:00 con la revancha a la vista', 'America/Santiago', at(WED, 22, 50), call('lejos'), async (it) => {
    await it.click('Seguir jugando'); await it.page.waitForSelector('.table'); await it.last('torneo-llamada'); await it.clock(at(WED, 23)); await it.click('Revancha'); await it.page.waitForSelector('.menu', { timeout: 8000 }); await it.gone('llamada');
  }],
  ['la llamada a medias, abierta al otro día: Tessa se despide', 'America/Santiago', at(WED, 20), call('mitad'), async (it) => { it.check(await it.has('Tessa sigue en línea'), 'no se puede seguir ese día'); await it.open(at(THU, 9)); await it.says('Tessa se despide'); await it.shot('llamada-cerro'); await it.gone('llamada'); }],
  ['la llamada, a las 23:00 en el inicio', 'America/Santiago', at(WED, 22, 59), call('mitad'), async (it) => { await it.click('Más tarde'); await it.page.waitForTimeout(300); await it.clock(at(WED, 23)); await it.look(); await it.says('Tessa se despide'); await it.gone('llamada'); }],
  ['el sábado, de pareja: a las 23:00 avisa y se despide', 'America/Santiago', at(SAT, 22), pair, async (it) => {
    await it.page.getByText('Parejas', { exact: true }).first().click(); await it.page.waitForTimeout(300); await it.page.click('.resume', { force: true }); await it.page.waitForSelector('.table'); await it.page.waitForTimeout(500);
    await it.clock(at(SAT, 23, 5)); await it.leave(); await it.says('Tessa se despide'); await it.shot('sabado-salir'); await it.click('Salir'); await it.page.waitForSelector('.menu'); await it.page.waitForTimeout(900); await it.shot('sabado-despedida'); await it.gone('parejas');
  }],
  ['el sábado de la semana pasada no se sigue en éste', 'America/Santiago', at(SAT + 7, 12), pair, async (it) => { await it.gone('parejas'); }],
  ['una partida de Parejas sin Tessa no se toca', 'America/Santiago', at(SAT, 23, 30), {}, async (it) => { it.check(!SAVE[GAME.parejas] || await it.read(GAME.parejas), 'se borró'); }],
];
const only = process.argv[3], list = CASES.filter(([name]) => !only || name.includes(only));
for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map((x) => play(...x)));
await browser.close();
site.close();
console.log(bad ? `${bad} problemas` : '✓ sin problemas');
process.exit(bad ? 1 : 0);
