// Qué parte puede usar a cuál. Cada modo vive en su carpeta de js/modes y no conoce a los demás. El juego en línea es un agregado: si se borra, el resto sigue igual.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const files = ['js', 'server'].flatMap((dir) => readdirSync(dir, { recursive: true }).map((f) => join(dir, f))).filter((f) => f.endsWith('.js') && !f.includes('node_modules'));
const uses = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/(?:^|\n)(?:import|export)[^;'"]*?from\s*'([^']+)'|(?:^|\n)import\s*'([^']+)'|import\('([^']+)'\)/g)].map((m) => m[1] ?? m[2] ?? m[3]).filter((x) => x.startsWith('.')).map((x) => ({ file, to: normalize(join(dirname(file), x)) })));
const breaks = (from, to) => uses.filter((x) => from(x.file) && to(x.to)).map((x) => `${x.file} usa ${x.to}`);
const inside = (...dirs) => (f) => dirs.some((d) => f.startsWith(d));

test('lo que se importa existe', () => {
  assert.ok(uses.length > 300, String(uses.length));
  assert.deepEqual(uses.filter((x) => !existsSync(x.to)), []);
});

const ONLINE = 'js/modes/online/', PAIRS = 'js/pairs/';
test('el juego no conoce el modo en línea: sólo main.js se lo entrega a la app', () => {
  assert.deepEqual(breaks((f) => f.startsWith('js/') && !f.startsWith(ONLINE) && f !== 'js/main.js', inside(ONLINE)), []);
  assert.deepEqual(breaks(inside('js/'), inside('server/')), []);
});

test('el Solitario es una pieza aparte: el juego sólo lee lo que deja guardado, sus reglas no saben de pantallas y nada de la mesa de Carioca entra en él', () => {
  const SOLO = 'js/modes/solitario/', saved = ['js/save/parts.js', 'js/save/progress.js'];
  assert.deepEqual([...new Set(uses.filter((x) => x.file.startsWith('js/') && !x.file.startsWith(SOLO) && x.to.startsWith(SOLO)).map((x) => x.file))].sort(), ['js/main.js', ...saved]);
  assert.deepEqual(breaks((f) => saved.includes(f), inside(`${SOLO}ui/`, `${SOLO}index.js`)), []);
  assert.deepEqual(breaks((f) => f.startsWith(SOLO) && !f.startsWith(`${SOLO}ui/`) && f !== `${SOLO}index.js`, (f) => !f.startsWith(SOLO) && !f.startsWith('js/engine/') || f.startsWith(`${SOLO}ui/`)), []);
  assert.deepEqual(breaks(inside(SOLO), (f) => /^js\/(ai|talk|pairs|tessa|letters|table)\/|^js\/engine\/(?!cards|rng|names)/.test(f)), []);
  for (const f of files.filter((x) => x.startsWith(SOLO) && !x.startsWith(`${SOLO}ui/`))) assert.ok(!(f === `${SOLO}index.js` ? /localStorage|document\./ : /localStorage|document\.|Date\.now/).test(readFileSync(f, 'utf8')), f); // qué día es lo pregunta sólo index.js
});

test('el control de Xbox es un agregado: sólo main.js lo conoce, y él sólo mira la pantalla', () => {
  const PAD = 'js/control/';
  assert.deepEqual([...new Set(uses.filter((x) => !x.file.startsWith(PAD) && x.to.startsWith(PAD)).map((x) => x.file))], ['js/main.js']);
  assert.deepEqual(breaks(inside(PAD), (f) => !f.startsWith(PAD) && !f.startsWith('js/ui/')), []);
  // Sus estilos sólo valen mientras se usa uno: con el dedo o el mouse, todo se ve como siempre
  const rules = readFileSync('css/control.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g).map((x) => x.trim()).filter((x) => !x.startsWith('@'));
  assert.ok(rules.length > 20);
  assert.deepEqual(rules.filter((x) => !/^(\.con-control|\.con-franja|\.franja|\.control-listas|\.dlg-options\.control-ayuda|kbd)/.test(x)), []);
  for (const f of readdirSync('css').filter((x) => x !== 'control.css')) assert.ok(!/con-control|con-franja|\bkbd\b/.test(readFileSync(`css/${f}`, 'utf8')), f);
});

test('ningún modo conoce a otro', () => {
  const modes = readdirSync('js/modes').filter((x) => !x.endsWith('.js'));
  assert.deepEqual(modes.toSorted(), ['individual', 'online', 'parejas', 'solitario', 'torneo', 'tour']);
  for (const mode of modes) assert.deepEqual(breaks(inside(`js/modes/${mode}/`), (f) => inside(...modes.filter((x) => x !== mode).map((x) => `js/modes/${x}/`))(f)), [], mode);
});

test('lo común de la mesa no sabe en qué modo se juega', () => {
  assert.deepEqual(breaks(inside('js/table/', 'js/app/trophies.js'), inside('js/modes/', PAIRS)), []);
  assert.deepEqual(breaks(inside('js/ui/', 'js/talk/', 'js/audio/', 'js/people/', 'js/rewards/'), inside('js/modes/', PAIRS)), []);
});

test('quiénes juegan, qué se gana y qué se guarda no saben de pantallas; y los dos primeros, tampoco dónde se guarda', () => {
  const screens = ['js/ui/', 'js/table/', 'js/main.js', 'js/app/app.js', 'js/audio/index.js'];
  assert.deepEqual(breaks(inside('js/people/', 'js/rewards/'), inside(...screens, 'js/app/', 'js/save/')), []);
  assert.deepEqual(breaks(inside('js/save/'), (f) => inside(...screens)(f) || f.includes('/ui/')), []);
});

test('el motor y la CPU no conocen ni la pantalla ni la red', () => {
  assert.deepEqual(breaks(inside('js/engine/'), (f) => !f.startsWith('js/engine/')), []);
  assert.deepEqual(breaks(inside('js/ai/'), (f) => !f.startsWith('js/ai/') && !f.startsWith('js/engine/')), []);
});

test('el servidor usa del juego sólo lo que no tiene pantalla, y sus módulos no se conocen entre sí', () => {
  const seen = new Set(), walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const x of uses) if (x.file === f) walk(x.to); };
  walk('server/index.js');
  assert.deepEqual([...seen].filter((f) => f.startsWith('js/audio/') || f.startsWith('js/ui/') || (f.startsWith('js/') && f.includes('/ui/'))), []);
  assert.ok(![...seen].some((f) => ['index.js', 'table.js', 'link.js'].map((x) => ONLINE + x).includes(f)));
  assert.deepEqual(breaks(inside('server/rooms/'), inside('server/progress/')), []);
  assert.deepEqual(breaks(inside('server/progress/'), inside('server/rooms/')), []);
  assert.deepEqual(breaks((f) => ['server/app.js', 'server/entry.js', 'server/limits.js', 'server/database.js'].includes(f), inside('server/rooms/', 'server/progress/')), []);
});

test('jugar de a dos es una pieza aparte: la usan sólo los modos que lo tienen y la sala', () => {
  assert.deepEqual(breaks((f) => !inside(PAIRS, 'js/modes/parejas/', ONLINE, 'server/rooms/')(f), inside(PAIRS)), []);
  assert.deepEqual(breaks(inside(PAIRS), inside('js/modes/', 'js/table/', 'js/app/app.js')), [], 'y no sabe en cuál se está usando');
  assert.deepEqual(breaks((f) => f === `${PAIRS}teams.js`, (f) => !f.startsWith('js/engine/')), []);
  assert.deepEqual(breaks((f) => f.startsWith(PAIRS) && !f.startsWith(`${PAIRS}ui/`), inside(`${PAIRS}ui/`)), []);
});

test('la sala no sabe de red ni de relojes: se prueba sola', () => {
  assert.deepEqual(breaks(inside('server/rooms/room.js', 'server/rooms/hall.js', 'server/rooms/talk/'), inside('server/rooms/socket.js', 'server/rooms/index.js', 'server/entry.js')), []);
  for (const f of ['server/rooms/room.js', 'server/rooms/hall.js', 'server/rooms/talk/index.js']) assert.ok(!/setTimeout|Date\.now|performance/.test(readFileSync(f, 'utf8')), f);
});

const CALENDAR = 'js/week/calendar.js';
test('qué evento toca cada día se dice en un solo lugar, que no sabe de nada más', () => {
  assert.deepEqual(breaks((f) => f === CALENDAR, () => true), []);
  assert.ok(!/Date\.now|localStorage|document\./.test(readFileSync(CALENDAR, 'utf8')));
  for (const f of files.filter((x) => x.startsWith('js/') && x !== CALENDAR)) assert.ok(!/America\/Santiago/.test(readFileSync(f, 'utf8')), f);
});

test('cada minievento vive en su carpeta: no usa nada de otro, sus reglas y sus palabras no saben de pantallas, y de afuera sólo lo conocen las listas', () => {
  const WEEK = 'js/week/', minis = readdirSync('js/week', { withFileTypes: true }).filter((x) => x.isDirectory() && x.name !== 'ui').map((x) => x.name), lists = ['index.js', 'events.js', 'ui/icons.js'].map((x) => WEEK + x);
  assert.deepEqual(minis.toSorted(), ['gran', 'ruleta', 'trios']);
  for (const id of minis) {
    const OWN = `${WEEK}${id}/`;
    assert.deepEqual(breaks(inside(OWN), inside(...minis.filter((x) => x !== id).map((x) => `${WEEK}${x}/`), 'js/modes/', 'js/app/', 'js/save/', 'js/tessa/')).filter((x) => !(id === 'gran' && x.includes(' usa js/modes/torneo/'))), [], id); // el Gran Torneo recorre el cuadro como el modo Torneo
    assert.deepEqual(breaks((f) => f === `${OWN}words.js`, () => true), []);
    assert.deepEqual(breaks((f) => f === `${OWN}rules.js`, (f) => !f.startsWith('js/engine/') && !['cast.js', 'closers.js'].includes(f.slice(WEEK.length))), []);
    assert.deepEqual([...new Set(uses.filter((x) => !x.file.startsWith(OWN) && x.to.startsWith(OWN)).map((x) => x.file))].sort(), lists.toSorted(), id);
  }
  for (const f of ['events.js', 'history.js']) {
    assert.deepEqual(breaks((x) => x === WEEK + f, (x) => x.includes('/ui/') || inside('js/ui/', 'js/table/', 'js/save/', 'js/app/')(x)), []);
    assert.ok(!/localStorage|document\./.test(readFileSync(WEEK + f, 'utf8')), f);
  }
});

test('lo de Tessa es una pieza aparte: cuándo viene no sabe de pantallas, guardado ni reloj, y sus frases no saben de nada', () => {
  const TESSA = 'js/tessa/', engine = ['visit.js', 'partner.js', 'table-lines.js', 'poses.js'].map((x) => TESSA + x);
  assert.deepEqual(breaks((f) => engine.includes(f), (f) => f !== CALENDAR && ![`${TESSA}draft.js`, `${TESSA}table-lines.js`].includes(f)), []);
  assert.deepEqual(breaks((f) => f.startsWith(TESSA) && !f.startsWith(`${TESSA}ui/`), inside(`${TESSA}ui/`, 'js/ui/', 'js/app/', 'js/save/', 'js/table/', 'js/modes/', 'js/audio/index.js')), []);
  assert.deepEqual(breaks(inside(TESSA), inside('js/modes/', 'js/app/', 'js/save/', 'js/table/', 'js/letters/', PAIRS)), []);
  assert.deepEqual(breaks(inside('js/letters/'), inside(TESSA)), [], 'las cartas reciben los días que faltan, no saben de la visita');
  assert.ok(!/Date\.now|localStorage/.test(readFileSync(`${TESSA}visit.js`, 'utf8')));
});

test('las cartas de Tessa son una pieza aparte: el motor no sabe de textos ni de pantallas, y de afuera sólo la usan la app, el inicio y lo que se guarda', () => {
  const LETTERS = 'js/letters/';
  assert.deepEqual(breaks((f) => f === `${LETTERS}engine.js` || f === `${LETTERS}story.js`, () => true), []);
  assert.deepEqual(breaks((f) => f.startsWith(LETTERS) && !f.startsWith(`${LETTERS}ui/`), (f) => !f.startsWith(LETTERS) || f.startsWith(`${LETTERS}ui/`)), []);
  assert.deepEqual(breaks(inside(`${LETTERS}ui/`), inside('js/modes/', 'js/app/', 'js/save/', 'js/table/')), []);
  assert.deepEqual([...new Set(uses.filter((x) => !x.file.startsWith(LETTERS) && x.to.startsWith(LETTERS)).map((x) => x.file))].sort(), ['js/app/app.js', 'js/save/parts.js', 'js/ui/menu.js']);
  assert.ok(!/Date\.now|localStorage/.test(readFileSync(`${LETTERS}engine.js`, 'utf8')));
});
