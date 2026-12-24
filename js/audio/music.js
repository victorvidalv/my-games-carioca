// Toca los temas: programa cada compás un poco antes de que suene, contra el reloj de audio.
import { barEvents } from './themes.js';
import { NoteBank, isSampled } from './instruments.js';
import { noiseBuffer } from './mixer.js';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Volumen y lugar de cada instrumento (-1 izquierda, 1 derecha), como un grupo sentado en la sala.
// Los valores salen de medir cada parte con tests/escuchar.js; solo = refuerzo cuando lleva la melodía.
const SEATS = {
  guitar: { gain: 1.8, solo: 1.7, pan: -.28 }, piano: { gain: 1.08, pan: -.1 }, rhodes: { gain: .8, pan: .26 }, vibes: { gain: .98, pan: .18 },
  bass: { gain: .76, pan: 0 }, flute: { gain: .55, pan: .06 }, accordion: { gain: 1.8, pan: .1 },
  shaker: { gain: 1, pan: .42 }, rim: { gain: 1, pan: -.4 }, brush: { gain: 1, pan: .3 },
};
// Los que soplan se sintetizan en vivo, porque sostienen la nota.
const BLOWN = {
  flute: { wave: 'sine', partials: [[1, 1], [2, .16], [3, .06]], attack: .07, release: .16, cut: 2600, vibrato: .0045, breath: .02 },
  accordion: { wave: 'sawtooth', partials: [[.9985, .3], [1.0015, .3]], attack: .08, release: .14, cut: 1500, vibrato: .002, breath: 0 },
};

function seat(ctx, out, name) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = SEATS[name].pan;
  pan.connect(out);
  return pan;
}

function pluck(ctx, out, bank, name, t, seconds, midi, gain) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = bank.get(name, midi);
  f.type = 'lowpass';
  f.frequency.value = 1500 + gain * 9000; // más suave, más opaco: como al tocar despacio
  const off = t + Math.max(.18, seconds);
  g.gain.setValueAtTime(gain * SEATS[name].gain, t);
  g.gain.setTargetAtTime(0, off, name === 'bass' ? .05 : .11);
  s.connect(f).connect(g).connect(seat(ctx, out, name));
  s.start(t); s.stop(off + .7);
}

function blow(ctx, out, name, t, seconds, midi, gain) {
  const v = BLOWN[name], f = ctx.createBiquadFilter(), g = ctx.createGain(), end = t + seconds, level = gain * SEATS[name].gain;
  f.type = 'lowpass'; f.frequency.value = v.cut;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + v.attack);
  g.gain.setTargetAtTime(level * .78, t + v.attack, .3);
  g.gain.setTargetAtTime(0, Math.max(t + v.attack, end - .04), v.release / 3);
  f.connect(g).connect(seat(ctx, out, name));
  const stop = end + v.release * 2;
  let wobble = null;
  if (seconds > .5) {
    const l = ctx.createOscillator();
    wobble = ctx.createGain();
    l.frequency.value = 4.8;
    wobble.gain.setValueAtTime(0, t + .2);
    wobble.gain.linearRampToValueAtTime(hz(midi) * v.vibrato, t + .8);
    l.connect(wobble); l.start(t); l.stop(stop);
  }
  for (const [k, amount] of v.partials) {
    const o = ctx.createOscillator(), p = ctx.createGain();
    o.type = v.wave; o.frequency.value = hz(midi) * k; p.gain.value = amount;
    wobble?.connect(o.frequency);
    o.connect(p).connect(f); o.start(t); o.stop(stop);
  }
  if (v.breath) {
    const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), p = ctx.createGain();
    n.buffer = noiseBuffer(ctx); n.loop = true;
    b.type = 'bandpass'; b.frequency.value = hz(midi) * 2; b.Q.value = 1.2; p.gain.value = v.breath;
    n.connect(b).connect(p).connect(f); n.start(t, Math.random() * .8); n.stop(stop);
  }
}

// Percusión suave: ruido filtrado con su propia forma.
const DRUMS = {
  shaker: { type: 'bandpass', freq: 7200, q: .9, attack: .022, fall: .05, level: 4 },
  brush: { type: 'bandpass', freq: 4200, q: .5, attack: .03, fall: .13, level: 2.8 },
  rim: { type: 'bandpass', freq: 1750, q: 7, attack: .001, fall: .035, level: 8 },
};
function drum(ctx, out, name, t, gain) {
  const d = DRUMS[name], s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), top = gain * d.level;
  s.buffer = noiseBuffer(ctx);
  f.type = d.type; f.frequency.value = d.freq; f.Q.value = d.q;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(top, t + d.attack);
  g.gain.exponentialRampToValueAtTime(.0001, t + d.attack + d.fall);
  s.connect(f).connect(g).connect(seat(ctx, out, name));
  s.start(t, Math.random() * .7, d.attack + d.fall + .02);
}

/** Programa un compás completo en t; devuelve su duración en segundos. */
export function scheduleBar(ctx, out, theme, index, t, bank, events = barEvents(theme, index)) {
  const beat = 60 / theme.bpm;
  for (const e of events) {
    // Nadie toca como un reloj: unos milisegundos y algo de fuerza de diferencia.
    const at = t + e.at * beat + Math.random() * (e.voice === 'bass' ? .005 : .012), gain = e.gain * (.9 + Math.random() * .2) * (e.lead && SEATS[e.voice].solo || 1), seconds = e.beats * beat;
    if (DRUMS[e.voice]) drum(ctx, out, e.voice, at, gain);
    else if (isSampled(e.voice)) pluck(ctx, out, bank, e.voice, at, seconds, e.midi, gain);
    else blow(ctx, out, e.voice, at, seconds, e.midi, gain);
  }
  return theme.beats * beat;
}

const AHEAD = 1.8; // segundos programados por adelantado

export class Player {
  constructor(ctx, out) { this.ctx = ctx; this.out = out; }

  play(theme) {
    if (this.theme === theme) return;
    this.stop();
    if (!theme) return;
    this.theme = theme;
    // Cada tema tiene su propia salida: al cambiar, la anterior se apaga con suavidad.
    this.bus = this.ctx.createGain();
    this.bus.connect(this.out);
    this.bank = new NoteBank(this.ctx);
    this.bar = 0;
    this.at = this.ctx.currentTime + .25;
    const tick = () => {
      if (this.ctx.state !== 'running') return;
      // Un compás por vuelta: calcular las notas nuevas nunca frena una animación.
      if (this.at < this.ctx.currentTime) this.at = this.ctx.currentTime + .1; // la pestaña estuvo dormida
      if (this.at < this.ctx.currentTime + AHEAD) this.at += scheduleBar(this.ctx, this.bus, this.theme, this.bar++, this.at, this.bank);
    };
    tick();
    this.timer = setInterval(tick, 250);
  }

  stop() {
    clearInterval(this.timer);
    const { bus } = this;
    if (bus) {
      bus.gain.setTargetAtTime(0, this.ctx.currentTime, .12);
      setTimeout(() => bus.disconnect(), 900);
    }
    this.theme = this.bus = this.bank = null;
  }
}
