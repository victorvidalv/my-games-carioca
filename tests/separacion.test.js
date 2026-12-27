// Qué parte puede usar a cuál. El multijugador es un agregado: si se borra, el resto del juego sigue igual.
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

test('el juego no conoce el multijugador: sólo main.js se lo entrega a la app', () => {
  assert.deepEqual(breaks((f) => f.startsWith('js/') && !f.startsWith('js/multi/') && f !== 'js/main.js', inside('js/multi/')), []);
  assert.deepEqual(breaks(inside('js/'), inside('server/')), []);
});

test('el motor y la CPU no conocen ni la pantalla ni la red', () => {
  assert.deepEqual(breaks(inside('js/engine/'), (f) => !f.startsWith('js/engine/')), []);
  assert.deepEqual(breaks(inside('js/ai/'), (f) => !f.startsWith('js/ai/') && !f.startsWith('js/engine/')), []);
});

test('el servidor usa del juego sólo lo que no tiene pantalla, y sus módulos no se conocen entre sí', () => {
  const seen = new Set(), walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const x of uses) if (x.file === f) walk(x.to); };
  walk('server/index.js');
  assert.deepEqual([...seen].filter(inside('js/ui/', 'js/multi/ui/', 'js/audio/')), []);
  assert.ok(![...seen].some((f) => ['js/multi/index.js', 'js/multi/table.js', 'js/multi/link.js'].includes(f)));
  assert.deepEqual(breaks(inside('server/rooms/'), inside('server/progress/')), []);
  assert.deepEqual(breaks(inside('server/progress/'), inside('server/rooms/')), []);
  assert.deepEqual(breaks((f) => ['server/app.js', 'server/entry.js', 'server/limits.js', 'server/database.js'].includes(f), inside('server/rooms/', 'server/progress/')), []);
});

test('los equipos son una pieza aparte del multijugador', () => {
  assert.deepEqual(breaks((f) => f.startsWith('js/multi/') && !f.startsWith('js/multi/ui/team/') && !['js/multi/table.js', 'js/multi/ui/room.js'].includes(f), inside('js/multi/ui/team/')), [], 'sus pantallas las usan sólo la mesa y la sala');
  assert.deepEqual(breaks((f) => f === 'js/multi/teams.js', (f) => !f.startsWith('js/engine/')), []);
  assert.deepEqual(breaks((f) => f.startsWith('server/') && f !== 'server/rooms/talk/index.js' && f !== 'server/rooms/talk/voices.js', inside('server/rooms/talk/team')), []);
  assert.deepEqual(breaks((f) => f !== 'server/rooms/room.js', inside('server/rooms/teammate.js')), [], 'las CPU que juegan de a dos son asunto de la sala');
});

test('la sala no sabe de red ni de relojes: se prueba sola', () => {
  assert.deepEqual(breaks(inside('server/rooms/room.js', 'server/rooms/hall.js', 'server/rooms/talk/'), inside('server/rooms/socket.js', 'server/rooms/index.js', 'server/entry.js')), []);
  for (const f of ['server/rooms/room.js', 'server/rooms/hall.js', 'server/rooms/talk/index.js']) assert.ok(!/setTimeout|Date\.now|performance/.test(readFileSync(f, 'utf8')), f);
});
