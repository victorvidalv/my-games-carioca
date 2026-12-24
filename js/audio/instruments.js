// Instrumentos de la música. Cada nota se calcula una vez como onda y queda guardada:
// suena más real que un oscilador y gasta menos al tocarla.
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function rngOf(seed) {
  let s = seed * 7919 + 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
}

/** Cuerda pulsada (Karplus-Strong): ruido corto que da vueltas y se va apagando, como una cuerda real. */
function string(d, sr, f, { ring, soft, pluck, seed }) {
  const period = sr / f - .5, n = Math.floor(period), frac = period - n;
  const pass = (1 - frac) / (1 + frac), loss = .001 ** (1 / (f * ring));
  const line = new Float32Array(n), noise = rngOf(seed);
  let low = 0;
  for (let i = 0; i < n; i++) line[i] = low += (noise() - low) * soft; // dedo, no uñeta: sin agudos ásperos
  const raw = line.slice(), at = Math.max(1, Math.floor(n * pluck));
  for (let i = 0; i < n; i++) line[i] = raw[i] - raw[(i + at) % n] * .9; // punto donde se pulsa
  let prev = 0, inA = 0, outA = 0;
  for (let i = 0, p = 0; i < d.length; i++) {
    const x = line[p], avg = (x + prev) * .5 * loss;
    prev = x;
    outA = pass * avg + inA - pass * outA; // afinación exacta entre muestras
    inA = avg;
    line[p] = outA;
    d[i] = x;
    if (++p === n) p = 0;
  }
}

/** Suma de parciales [múltiplo, volumen, caída en s]. */
function partials(d, sr, f, list) {
  for (const [k, level, fall] of list) {
    if (f * k > sr * .45) continue;
    const w = 2 * Math.PI * f * k / sr, c = 2 * Math.cos(w), drop = .001 ** (1 / (fall * sr));
    let a = 0, b = Math.sin(-w), env = level;
    for (let i = 0; i < d.length; i++) { d[i] += a * env; const next = c * a - b; b = a; a = next; env *= drop; }
  }
}

const RECIPES = {
  guitar: { seconds: 2.6, attack: .002, draw: (d, sr, f, midi) => string(d, sr, f, { ring: 2.9 - (midi - 45) * .035, soft: .34, pluck: .23, seed: midi }) },
  bass: { seconds: 2.2, attack: .006, draw: (d, sr, f, midi) => { string(d, sr, f, { ring: 2.4, soft: .1, pluck: .3, seed: midi }); level(d, .6); partials(d, sr, f, [[1, .55, 1.9], [2, .16, 1.1]]); } },
  piano: { seconds: 3, attack: .003, draw: (d, sr, f, midi) => {
    const list = [], fall = 4.6 - (midi - 48) * .045;
    for (let n = 1; n <= 9; n++) for (const cents of [-.7, .8]) list.push([n * Math.sqrt(1 + 4e-4 * n * n) * 2 ** (cents / 1200), n ** -1.75 * (n === 7 ? .3 : 1), fall / (1 + .34 * (n - 1))]);
    partials(d, sr, f, list);
  } },
  rhodes: { seconds: 2.8, attack: .004, draw: (d, sr, f, midi) => {
    const w = 2 * Math.PI * f / sr, body = .001 ** (1 / (3.4 * sr)), bite = .001 ** (1 / (.9 * sr));
    let env = 1, mod = 1.15 - (midi - 55) * .012;
    for (let i = 0; i < d.length; i++) { d[i] = env * Math.sin(w * i + mod * Math.sin(w * i)) * (1 + .12 * Math.sin(29 * i / sr)); env *= body; mod *= bite; }
    partials(d, sr, f, [[7.03, .05, .25]]);
  } },
  vibes: { seconds: 3, attack: .002, draw: (d, sr, f) => {
    partials(d, sr, f, [[1, 1, 4], [3.98, .13, 1], [9.9, .02, .3]]);
    for (let i = 0; i < d.length; i++) d[i] *= .86 + .14 * Math.cos(28 * i / sr);
  } },
};
export const isSampled = (name) => name in RECIPES;

function level(d, peak) {
  let top = 0;
  for (const v of d) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < d.length; i++) d[i] *= peak / top;
}

export function renderNote(name, midi, sr) {
  const { seconds, attack, draw } = RECIPES[name];
  const d = new Float32Array(Math.floor(seconds * sr)), rise = attack * sr, tail = .25 * sr;
  draw(d, sr, hz(midi), midi);
  level(d, 1);
  for (let i = 0; i < rise; i++) d[i] *= i / rise;
  for (let i = 1; i <= tail; i++) d[d.length - i] *= i / tail;
  return d;
}

/** Notas ya calculadas de un tema. Se descarta al cambiar de tema para no juntar memoria. */
export class NoteBank {
  constructor(ctx) { this.ctx = ctx; this.notes = new Map(); }
  get(name, midi) {
    const key = `${name}${midi}`;
    if (!this.notes.has(key)) {
      const d = renderNote(name, midi, this.ctx.sampleRate), buffer = this.ctx.createBuffer(1, d.length, this.ctx.sampleRate);
      buffer.copyToChannel(d, 0);
      this.notes.set(key, buffer);
    }
    return this.notes.get(key);
  }
}
