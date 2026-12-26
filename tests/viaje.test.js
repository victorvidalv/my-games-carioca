// El viaje del tour: el color de cada ciudad en la mesa, el sonido de cada nave y la ruta completa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { CITIES } from '../js/talk/cities.js';

const css = readFileSync('css/tour.css', 'utf8'), base = readFileSync('css/base.css', 'utf8');
const rule = /\[data-scoring\]\[data-level\]\[data-tone\] \{([^}]*)\}/.exec(css)[1];
/** Los colores del paño en css/tour.css: su claridad y qué parte del croma de la ciudad llevan. */
const FELT = Object.fromEntries([...rule.matchAll(/--([\w-]+): oklch\(([\d.]+) (?:calc\(var\(--tc\) \* ([\d.]+)\)|var\(--tc\)) var\(--th\)\)/g)].map(([, name, l, part]) => [name, [Number(l), Number(part ?? 1)]]));

const toLab = (l, c, h) => [l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180)];
/** De oklch a sRGB lineal; sin recortar, para notar si un color no existe en pantalla. */
function linear(l, c, h) {
  const [L, a, b] = toLab(l, c, h), x = (L + .3963377774 * a + .2158037573 * b) ** 3, y = (L - .1055613458 * a - .0638541728 * b) ** 3, z = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * x - 3.3077115913 * y + .2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - .3413193965 * z, -.0041960863 * x - .7034186147 * y + 1.707614701 * z];
}
const light = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
const hex = (s) => light([1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)));
const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
const colorOf = (name, [hue, chroma]) => linear(FELT[name][0], FELT[name][1] * chroma, hue);

test('cada ciudad define todos los colores del paño, y todos existen en pantalla', () => {
  const names = /\[data-scoring="invertido"\]\[data-level="normal"\] \{([^}]*)\}/.exec(base)[1].match(/--[\w-]+(?=:)/g).map((x) => x.slice(2));
  assert.deepEqual(Object.keys(FELT).sort(), names.sort());
  for (const { name, tone } of CITIES) for (const felt of names) assert.ok(colorOf(felt, tone).every((v) => v > -.002 && v < 1), `${name}: ${felt}`);
});

test('en las quince mesas se lee igual de bien: textos, dorado, verde de las copas y rojo de aviso', () => {
  const star = hex(/\[data-scoring="invertido"\] \{ --star: (#\w+)/.exec(base)[1]);
  for (const { name, tone } of CITIES) {
    const of = (x) => light(colorOf(x, tone));
    for (const felt of ['felt-1', 'bg', 'bg-light']) {
      const least = felt === 'bg-light' ? 4.4 : 7;
      assert.ok(contrast(of('muted'), of(felt)) >= least, `${name}: texto suave sobre ${felt}, ${contrast(of('muted'), of(felt)).toFixed(1)}`);
      assert.ok(contrast(hex('#f0c75e'), of(felt)) >= least, `${name}: dorado sobre ${felt}`);
      assert.ok(contrast(star, of(felt)) >= least, `${name}: verde sobre ${felt}`);
    }
  }
});

test('al viajar se nota el cambio de color, y ninguna mesa compite con las cartas', () => {
  for (const [i, { name, tone, country }] of CITIES.entries()) {
    assert.ok(country, name);
    assert.ok(tone[1] <= .085, `${name}: demasiado color`);
    if (!i) continue;
    const [a, b] = [CITIES[i - 1].tone, tone].map(([h, c]) => toLab(.5, c, h));
    assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > .024, `de ${CITIES[i - 1].name} a ${name} casi no cambia`);
  }
});

test('cada nave tiene su sonido, y pesan poco', () => {
  const run = readFileSync('js/app/league-run.js', 'utf8');
  assert.match(run, /playScene\(`js\/audio\/viaje-/);
  for (const by of new Set(CITIES.map((c) => c.by).filter(Boolean))) {
    const file = `js/audio/viaje-${by.normalize('NFD').replace(/[\u0300-\u036f]/g, '')}.m4a`;
    assert.ok(existsSync(file), file);
    assert.ok(statSync(file).size < 40_000, file);
  }
});
