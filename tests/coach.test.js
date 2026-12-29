// Tessa: que todo lo que dice sea cierto, corto y completo, que no se repita en un tour y que varios tours seguidos se lean distintos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DATES, ME, dateOf, isOver, rivalsOf, settle, standings, tablesOf } from '../js/engine/league.js';
import { createRng } from '../js/engine/rng.js';
import { STYLES } from '../js/ai/styles.js';
import { known, newLeague } from '../js/modes/tour/save.js';
import { recall } from '../js/tessa/album.js';
import { ANYWHERE } from '../js/tessa/again-lines.js';
import { CITIES } from '../js/tessa/cities.js';
import { LISTED, stopsOf } from '../js/tessa/routes.js';
import { STORIES } from '../js/tessa/stories/index.js';
import * as LINES from '../js/tessa/coach-lines.js';
import { brief, goodbye, onTheWay, review } from '../js/tessa/coach.js';
import { Memory, keyOf } from '../js/talk/memory.js';
import { TESSA } from '../js/tessa/voice.js';
import { LAND } from '../js/modes/tour/ui/world.js';
import { LOOKS, MOODS, looks } from '../js/tessa/poses.js';

const who = known('Ana');
/** Un tour entero con esta suerte: [antes de cada fecha], [después], [viajes] y el final. last: el que devolvió esta misma función para el anterior. */
function tour(last, seed, win, name = 'Ana') {
  const me = known(name), rng = createRng(seed * 31), out = [];
  let l = newLeague({ level: 'normal' }, last?.l ?? null, seed, name, undefined, last?.album);
  while (!isOver(l)) {
    const d = dateOf(l), before = brief(l, me), travel = d ? onTheWay(l, me) : null, place = rng() < win ? 1 : rng() < .5 ? 2 : 3, rest = [1, 2, 3].filter((x) => x !== place);
    if (rng() < .5) rest.reverse();
    l = settle(l, { places: [place, ...rest], marks: [1, 0, -1] });
    out.push({ d, before, travel, after: review(l, me), at: l });
  }
  return { l, album: recall(last?.album, l), dates: out, end: goodbye(l, me), all: [...out.flatMap((x) => [...x.before, x.travel, ...x.after].filter(Boolean)), ...goodbye(l, me)].map((x) => x.text) };
}
const LUCK = [0, .2, .4, .6, .85, 1];

test('cada ciudad tiene de qué hablar, y su traje, su fondo y sus expresiones existen', () => {
  assert.equal(CITIES.length, 35);
  assert.equal(LISTED.length, 20);
  for (const [d, c] of CITIES.entries()) {
    assert.ok(c.sight.length >= 4, `${c.name}: faltan frases de la ciudad`);
    if (d !== DATES - 1) assert.ok(c.page.length >= 3, `${c.name}: faltan páginas de la libreta`);
    if (c.wear) assert.ok(LINES.OUTFIT[c.wear].length >= 4, c.wear);
    assert.ok(existsSync(`img/tour/${c.id}.webp`));
    for (const [mood] of [...c.sight, ...c.page ?? []]) assert.ok(MOODS.includes(mood), `${c.name}: ${mood}`);
  }
  for (const id of Object.keys(STYLES)) assert.ok(LINES.TIPS[id]?.length >= 8, `faltan consejos para ${id}`);
});

test('ningún texto suyo habla de un orden al revés, de otro modo ni saluda de día, y dice de qué son los números', () => {
  const all = (x) => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(all) : []), said = [...all(LINES), ...all(CITIES), ...all(ANYWHERE), ...all(STORIES)];
  assert.ok(said.length > 700, `${said.length}`);
  for (const t of said) {
    assert.doesNotMatch(t, /al revés|invertid|escala sucia|\bcopa\b|torneo|buenos días/i, t);
    assert.doesNotMatch(t, /\{(racha|sequia|n)\} (sin ganar|al hilo)/, t);
    // Las ciudades no tienen género: El Cairo y Río no son «ella» ni «nuestra».
    assert.doesNotMatch(t, /\{(ciudad|antes|siguiente|primera)\} (es|fue) (nuestra|preciosa)/, t);
  }
});

test('si empata arriba o con el rival de quien avisó, no dice que uno quedó delante del otro', () => {
  const me = who, plain = (t, id) => t.replaceAll('{quien}', id && me.nameOf(id)).replaceAll('{tu}', 'Ana');
  for (let seed = 1; seed <= 12; seed++) for (const places of [[1, 1, 3], [1, 3, 1], [2, 2, 1], [1, 1, 1]]) {
    let l = newLeague({ level: 'normal' }, null, seed, 'Ana');
    for (let d = 0; d < 3; d++) l = settle(l, { places, marks: places.map((p) => 2 - p) });
    const [how, about] = review(l, me), theirs = tablesOf(l, 2)[0].find((x) => x.id === about.about).place;
    if (places[0] === 1) assert.ok(LINES.RESULT.tie.map((t) => plain(t)).includes(how.text), how.text);
    assert.ok(LINES.WARNED[theirs === places[0] ? 'tied' : places[0] < theirs ? 'won' : 'lost'].some(([, t]) => plain(t, about.about) === about.text), about.text);
  }
});

test('con el podio ya en la mano no dice que todavía puede entrar', () => {
  let seen = 0;
  for (let seed = 1; seed <= 60; seed++) {
    let l = newLeague({ level: 'normal' }, null, seed, 'Ana');
    const rng = createRng(seed);
    while (dateOf(l) < DATES - 1) l = settle(l, { places: rng() < .7 ? [1, 2, 3] : [2, 1, 3], marks: [1, 0, -1] });
    const mine = standings(l).find((r) => r.id === ME), text = [...review(l, who), ...brief(l, who)].map((x) => x.text).join(' ');
    if (mine.place <= 3) { seen++; assert.doesNotMatch(text, /puedes (terminar|entrar) entre los tres|te puede subir|el podio está a tu alcance|un lugar en el podio/, text); }
  }
  assert.ok(seen > 10, `${seen}`);
});

test('en una conversación no cambia de traje ni repite la imagen en dos líneas seguidas', () => {
  for (const wear of Object.keys(LOOKS)) for (const mood of LOOKS[wear]) for (const file of looks([mood], wear)) assert.ok(existsSync(file), file);
  for (let seed = 1; seed <= 12; seed++) for (const { d, before, after } of tour(null, seed, LUCK[seed % 6]).dates) for (const lines of [before, after]) {
    const faces = looks(lines.map((x) => x.mood), stopsOf(null)[d].wear), dressed = faces.map((x) => /tessa-(abrigo|lluvia|calor|gala|viaje|tejido)-/.exec(x)?.[1] ?? 'normal');
    faces.forEach((x, i) => assert.notEqual(x, faces[i - 1]));
    assert.equal(new Set(dressed).size, 1);
  }
});

test('lo que cuenta es cierto, corto y completo, vaya como vaya el tour', () => {
  for (let seed = 1; seed <= 60; seed++) for (const name of ['Ana', '']) {
    const { dates, end, l } = tour(seed % 2 ? null : tour(null, seed + 500, .5, name), seed, LUCK[seed % 6], name);
    for (const { d, before, travel, after, at } of dates) {
      const lines = [...before, ...after, ...(travel ? [travel] : [])], table = standings(at), mine = table.find((r) => r.id === ME), prior = standings(at, d), then = prior.find((r) => r.id === ME);
      assert.ok(before.length >= 4 && before.length <= 7, `${before.length} líneas`);
      for (const { text, mood } of lines) { assert.ok(!/[{}]|undefined|null|NaN/.test(text), text); assert.ok(text.length <= 175, `${text.length}: ${text}`); assert.ok(MOODS.includes(mood), mood); assert.match(text, /[.!?…»]$/, text); }
      const about = before.filter((x) => x.about), heard = before.map((x) => x.text).join(' '), told = after.map((x) => x.text).join(' ');
      assert.deepEqual(about.map((x) => x.about).sort(), rivalsOf(at, d).sort());
      for (const x of about) assert.ok(x.text.includes(who.nameOf(x.about)), x.text);
      assert.ok(heard.includes(stopsOf(at)[d].name) || name === '' || d > 0, heard);
      assert.doesNotMatch(heard, /al revés|invertid|escala sucia/i, heard);
      if (/vas (primero|en la punta)|en la punta y es la última|nadie arriba de ti|Desde la punta/i.test(heard)) assert.equal(then.place, 1, heard);
      if (/que va primero|va en la punta! Ganarle|quien manda en la tabla/.test(heard)) assert.ok(rivalsOf(at, d).includes(prior[0].id), heard);
      const place = mine.form.at(-1);
      if (d < DATES - 1) { assert.doesNotMatch(after[0].text, place === 1 ? /segundo|sin puntos|un punto/i : /¡ganaste|tres puntos|mesa ganada/i, `${place}º: ${after[0].text}`); }
      if (/sigues en la punta|la punta es tuya|quedas en la punta/i.test(told)) assert.equal(mine.place, 1, told);
      if (/ya nadie te alcanza|ya no te alcanzan/.test(told)) assert.ok(mine.points - table[1].points > 3 * (DATES - d - 1), told);
      const feared = tablesOf(at, d)[0].find((x) => x.id === after[1]?.about);
      if (feared) assert.equal(LINES.WARNED[place < feared.place ? 'won' : 'lost'].some(([, t]) => t.replaceAll('{quien}', who.nameOf(feared.id)).replaceAll('{tu}', name) === after[1].text), true, after[1].text);
    }
    assert.ok(end.length >= 3 && end.length <= 5);
    for (const { text } of end) assert.ok(!/[{}]|undefined|null/.test(text), text);
    if (/tour es tuyo|Ganaste el tour|copa es nuestra|Arriba de todos|Ganamos el mundo/i.test(end[0].text)) assert.equal(standings(l)[0].id, ME);
  }
});

test('con el mismo tour dice siempre lo mismo, así que cerrar y volver no lo cambia', () => {
  const { l } = tour(null, 7, .5), back = JSON.parse(JSON.stringify({ ...l, dates: l.dates.slice(0, 6) }));
  assert.deepEqual(brief(back, who), brief({ ...l, dates: l.dates.slice(0, 6) }, who));
  assert.deepEqual(brief(l, who, 5), brief(l, who, 5));
});

test('jugando seis tours seguidos, casi nada se repite de uno al siguiente, y nada dentro del mismo', () => {
  for (const win of LUCK) {
    let last = null, before = [];
    for (let n = 1; n <= 6; n++) {
      const now = tour(last, n * 17, win), { l, all } = now;
      assert.equal(new Set(all).size, all.length, `se repitió en el mismo tour: ${all.filter((x, i) => all.indexOf(x) !== i)}`);
      const fresh = newLeague({ level: 'normal' }, l, 1, 'Ana').heard.length - l.heard.length;
      const again = all.filter((x) => before.includes(x)).length / all.length;
      if (n === 2) assert.ok(again < .02, `${(100 * again).toFixed(1)} % igual al tour anterior (ganando ${win})`);
      assert.ok(again < .12, `${(100 * again).toFixed(1)} % igual al tour anterior en el ${n}.º (ganando ${win})`);
      if (process.env.VER) console.log(`ganando ${win}, tour ${n}: ${all.length} líneas, ${(100 * again).toFixed(1)} % iguales al anterior, ${fresh} frases nunca oídas`);
      last = now; before = all;
    }
  }
});

test('la memoria prefiere lo nunca dicho, después lo más antiguo, y no crece sin límite', () => {
  const rng = createRng(1), a = new Memory(['uno', 'dos'].map(keyOf));
  assert.equal(a.pick(['uno', 'dos', 'tres'], rng), 'tres');
  assert.equal(a.pick(['uno', 'dos', 'tres'], rng), 'uno');
  assert.equal(a.pick(['uno', 'dos', 'tres'], rng), 'dos');
  assert.deepEqual(Memory.join(['a', keyOf('uno')], ['uno', 'dos']), ['a', keyOf('uno'), keyOf('dos')]);
  assert.ok(Memory.join(Array.from({ length: 5000 }, (_, i) => String(i)), ['x']).length <= 1200);
  const texts = Object.values(LINES).flatMap(function flat(x) { return typeof x === 'string' ? [x] : x.t ? [x.t] : x && typeof x === 'object' ? Object.values(x).flatMap(flat) : []; }).filter((x) => x.length > 12);
  assert.equal(new Set(texts.map(keyOf)).size, new Set(texts).size, 'dos frases con la misma clave');
});

test('en voz alta exclama a lo más dos veces por conversación, y siempre al llegar', () => {
  for (let seed = 1; seed <= 6; seed++) {
    let l = newLeague({ level: 'normal' }, null, seed);
    while (!isOver(l)) {
      const before = brief(l, who).map((x) => x.cue), d = dateOf(l), { wear, name } = stopsOf(l)[d], change = brief(l, who).some((x) => x.mood === 'traje');
      assert.equal(before[0], d ? 'llega' : 'soy');
      assert.equal(before.filter(Boolean).length, 2);
      if (change) assert.ok(before.includes({ abrigo: 'frio', calor: 'calor', lluvia: 'lluvia', gala: 'traje' }[wear]), `${name}: ${before}`);
      l = settle(l, { places: [1 + (d + seed) % 3, ...[1, 2, 3].filter((x) => x !== 1 + (d + seed) % 3)], marks: [1, 0, 0] });
      const after = review(l, who).map((x) => x.cue).filter(Boolean);
      assert.deepEqual(after, [['gana', 'segundo', 'tercero'][(d + seed) % 3]]);
      for (const c of [...before, ...after].filter(Boolean)) assert.ok(TESSA[c], c);
    }
  }
});

test('en el mapa, cada ciudad cae en tierra o en su orilla', () => {
  const rings = LAND.match(/M[^M]*/g).map((ring) => {
    const out = [];
    let x = 0, y = 0;
    for (const [, c, args] of ring.matchAll(/([Ml])([^Mlz]*)/g)) (args.match(/-?\d+/g) ?? []).forEach((n, i, all) => { if (i % 2) return; [x, y] = c === 'M' && !i ? [+n, +all[1]] : [x + +n, y + +all[i + 1]]; out.push([x, y]); });
    return out;
  });
  for (const ring of rings) assert.ok(ring.every(([x]) => x > -1900 && x < 1950), 'ningún continente queda una vuelta más allá');
  const inside = (px, py) => rings.some((r) => r.reduce((odd, [x1, y1], i) => { const [x2, y2] = r[(i + 1) % r.length]; return (y1 > py) !== (y2 > py) && px < (x2 - x1) * (py - y1) / (y2 - y1) + x1 ? !odd : odd; }, false));
  for (const { name, at: [lon, lat] } of CITIES) assert.ok([-8, 0, 8].some((a) => [-8, 0, 8].some((b) => inside(lon * 10 + a, -lat * 10 + b))), name);
});

test('una buena noticia nunca sale con cara de alarma, lleve el traje que lleve', () => {
  for (const wear of Object.keys(LOOKS)) for (const mood of ['sorpresa', 'gana', 'aplauso', 'pulgar']) for (const src of looks([mood, mood], wear)) assert.doesNotMatch(src, /alerta|nervios|reves/, `${wear} ${mood}`);
});
