// Efectos de cartas con golpes grabados y roces sintetizados. Una carta suena a dos cosas: roce (slide) y golpe (tap).
// Cada llamada varía un poco para que nunca suene repetida.
import { noiseBuffer } from './mixer.js';

const vary = (v, amount = .14) => v * (1 + (Math.random() * 2 - 1) * amount);

function paper(ctx, out, t, { from, to, q, gain, attack, length }) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuffer(ctx);
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(vary(from), t);
  f.frequency.exponentialRampToValueAtTime(vary(to), t + length);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vary(gain), t + attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + length);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * .7, length + .02);
}
/** Roce de una carta sobre otra o sobre el paño. */
const slide = (ctx, out, t, gain = .5, length = .11) =>
  paper(ctx, out, t, { from: 1700, to: 4200, q: .8, gain, attack: length * .35, length });

// Cuatro golpes de 120 ms. Hasta que se carguen, se usa el golpe sintetizado.
let cards = null, take = 0;
export async function loadCards(ctx) {
  try {
    const response = await fetch(new URL('./cartas.wav', import.meta.url));
    if (response.ok) cards = await ctx.decodeAudioData(await response.arrayBuffer());
  } catch { /* El juego también funciona sin la muestra. */ }
}

function card(ctx, out, t, gain, rate = 1) {
  if (!cards) return tap(ctx, out, t, gain, 160 * rate);
  const src = ctx.createBufferSource(), volume = ctx.createGain();
  src.buffer = cards;
  src.playbackRate.value = vary(rate, .06);
  volume.gain.value = gain;
  src.connect(volume).connect(out);
  src.start(t, take * .12, .12);
  take = (take + 1) % 4;
}

/** Golpe seco de cartón: chasquido agudo más un cuerpo grave y corto (la mesa). */
function tap(ctx, out, t, gain = .6, body = 150) {
  paper(ctx, out, t, { from: 3600, to: 1500, q: .6, gain, attack: .002, length: .04 });
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(vary(body), t);
  o.frequency.exponentialRampToValueAtTime(body * .45, t + .07);
  g.gain.setValueAtTime(gain * .55, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + .08);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + .09);
}

function bell(ctx, out, t, freq, gain = .12, length = .5) {
  for (const [k, v] of [[1, 1], [2, .35], [4.01, .12]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq * k;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(gain * v, t + .006);
    g.gain.exponentialRampToValueAtTime(.0001, t + length / k ** .4);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + length + .02);
  }
}

/** Dos mitades del mazo entrelazándose, y el puente que las junta. */
function riffle(c, o, t) {
  for (let i = 0; i < 24; i++) {
    const x = i / 24;
    tap(c, o, t + (x * .34) + Math.random() * .006, .1 + .16 * Math.sin(x * Math.PI), 240);
  }
  slide(c, o, t + .38, .4, .16);
  tap(c, o, t + .53, .5, 130);
}

export const FX = {
  menu: (c, o, t) => tap(c, o, t, .28, 310),
  choose: (c, o, t) => { tap(c, o, t, .23, 360); bell(c, o, t, 740, .045, .18); },
  lift: (c, o, t) => { slide(c, o, t, .33, .08); card(c, o, t, .14, 1.35); },
  release: (c, o, t) => card(c, o, t, .2, .93),
  /** La carta entra a un lugar donde se puede soltar: apenas un roce. */
  enter: (c, o, t) => tap(c, o, t, .12, 260),
  draw: (c, o, t) => { slide(c, o, t, .55, .13); card(c, o, t + .12, .26, 1.18); },
  flip: (c, o, t) => { slide(c, o, t, .4, .1); card(c, o, t + .11, .37, 1.1); },
  place: (c, o, t) => { slide(c, o, t, .22, .05); card(c, o, t + .03, .33, 1.05); },
  // El descarte termina con un golpe más grave que el robo.
  discard: (c, o, t) => {
    slide(c, o, t, .36, .11);
    card(c, o, t + .095, .49, .88);
    tap(c, o, t + .1, .12, 205);
  },
  sort: (c, o, t) => { for (let i = 0; i < 9; i++) slide(c, o, t + i * .026, .24, .05); tap(c, o, t + .26, .3, 180); },
  shuffle: riffle,
  /** Repartir: `count` cartas, al mismo ritmo que la animación. */
  deal: (c, o, t, { count = 12, start = 0, step = .045 } = {}) => {
    // Un golpe por carta. En repartos rápidos se comparte el roce entre dos.
    for (let i = 0; i < count; i++) {
      const at = t + start + i * step;
      if (step >= .06 || i % 2 === 0) slide(c, o, at, .27, Math.max(.06, Math.min(.1, step * 2)));
      card(c, o, at + .26, i % 4 ? .19 : .24, i % 2 ? 1.08 : 1.16);
    }
  },
  /** Bajarse: las cartas caen una tras otra y un acorde cálido cierra. */
  meld: (c, o, t, { count = 6 } = {}) => {
    const n = Math.min(count, 13);
    slide(c, o, t, .42, .16);
    for (let i = 0; i < n; i++) card(c, o, t + .08 + i * .045, .31, .94 + i * .016);
    [392, 493.88, 587.33].forEach((f, i) => bell(c, o, t + .1 + n * .045 + i * .05, f, .055, .62));
  },
  add: (c, o, t) => { slide(c, o, t, .3, .07); card(c, o, t + .07, .45, .98); bell(c, o, t + .08, 587.33, .05, .35); },
  turn: (c, o, t) => bell(c, o, t, 698.46, .06, .45),
  error: (c, o, t) => { tap(c, o, t, .4, 95); tap(c, o, t + .09, .3, 85); },
  win: (c, o, t) => [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(c, o, t + i * .1, f, .11, .8)),
  /** La ruleta: cada clavo que pasa, y la casilla en que se queda. */
  peg: (c, o, t, { hard = 1 } = {}) => { tap(c, o, t, .1 + .16 * hard, 420 - 90 * hard); },
  landed: (c, o, t) => { tap(c, o, t, .4, 190); [587.33, 739.99, 880, 1174.66].forEach((f, i) => bell(c, o, t + .05 + i * .07, f, .085, .9)); },
  /** Contar cartas al cerrar la ronda: cada una suena un poco más arriba. */
  count: (c, o, t, { step = 0 } = {}) => { tap(c, o, t, .3, 170); bell(c, o, t, 440 * 2 ** (Math.min(step, 12) / 12), .03, .16); },
  settle: (c, o, t) => { slide(c, o, t, .3, .1); [523.25, 783.99].forEach((f, i) => bell(c, o, t + .1 + i * .09, f, .06, .6)); },
  finale: (c, o, t) => {
    [392, 523.25, 659.25, 783.99, 659.25, 783.99, 1046.5].forEach((f, i) => bell(c, o, t + i * .12, f, .1, .7));
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f) => bell(c, o, t + .98, f, .075, 2.2));
  },
  lose: (c, o, t) => [440, 392, 329.63].forEach((f, i) => bell(c, o, t + i * .16, f, .08, .7)),
};
