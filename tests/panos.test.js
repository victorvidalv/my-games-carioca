// Los paños: uno por modo, que no cambia con el nivel ni con la ciudad del tour, y en los que todo se lee bien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BACKS } from '../js/ui/deck.js';
import { SCORING } from '../js/engine/scoring.js';

const MODES = [...Object.keys(SCORING), 'calle', 'solitario'];
const base = readFileSync('css/base.css', 'utf8'), multi = readFileSync('css/multi.css', 'utf8'), solo = readFileSync('css/solitario.css', 'utf8'), app = readFileSync('js/app/dress.js', 'utf8');
const colors = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+): (#\w{6})\b/g)].map((m) => [m[1], m[2]]));
const ruleOf = (css, mode) => css.match(new RegExp(`^\\[data-scoring="${mode}"\\] \\{([^}]*)\\}`, 'm'))[1];
const root = Object.assign({}, ...[...base.matchAll(/^:root \{([^}]*)\}/gm)].map((m) => colors(m[1])));
const FELT = ['felt-0', 'felt-1', 'felt-2', 'felt-3', 'bg', 'felt-5', 'bg-light', 'felt-7', 'felt-8', 'accent', 'muted', 'tint'];
const own = Object.fromEntries(MODES.map((mode) => [mode, mode === 'clasica' ? root : colors(ruleOf({ calle: multi, solitario: solo }[mode] ?? base, mode))]));

const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
const light = (hex) => { const [r, g, b] = linear(hex); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
/** Qué tan distintos se ven dos colores (distancia en oklab). */
function apart(a, b) {
  const lab = (hex) => {
    const [r, g, bl] = linear(hex), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * bl), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * bl), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * bl);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
  };
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(...x.map((v, i) => v - y[i]));
}

test('cada modo define su paño entero, y la barra del sistema usa el mismo', () => {
  for (const mode of MODES) {
    for (const name of FELT) assert.ok(own[mode][name], `${mode}: falta ${name}`);
    assert.ok(app.includes(`${mode}: '${own[mode].bg}'`), mode);
  }
});

test('el paño depende sólo del modo: ni el nivel ni la ciudad lo cambian', () => {
  for (const file of readdirSync('css')) assert.doesNotMatch(readFileSync(`css/${file}`, 'utf8'), /data-(level|tone)/, file);
});

test('los seis paños y sus reversos se distinguen entre sí', () => {
  for (const [i, a] of MODES.entries()) for (const b of MODES.slice(i + 1)) {
    assert.ok(apart(own[a]['felt-7'], own[b]['felt-7']) > .065, `${a} y ${b}: ${apart(own[a]['felt-7'], own[b]['felt-7']).toFixed(3)}`);
    assert.ok(apart(BACKS[a], BACKS[b]) > .065, `reversos de ${a} y ${b}`);
  }
});

test('en los seis se leen los textos, el dorado de lo que se puede tocar, el rojo de aviso y la estrella del modo', () => {
  for (const mode of MODES) for (const felt of ['felt-1', 'bg', 'bg-light']) for (const [name, ink] of Object.entries({ texto: root.text, 'texto suave': own[mode].muted, dorado: root.gold, aviso: root.alert, estrella: own[mode].star })) {
    const c = contrast(ink, own[mode][felt]);
    assert.ok(c >= (felt === 'bg-light' ? 4.5 : 6.5), `${mode}: ${name} sobre ${felt}, ${c.toFixed(1)}`);
  }
});
