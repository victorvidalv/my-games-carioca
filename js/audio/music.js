// Toca los temas: programa cada compás un poco antes de que suene, contra el reloj de audio.
import { barEvents } from './themes.js';
import { noiseBuffer } from './mixer.js';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Timbres: parciales [múltiplo, volumen], forma de onda, ataque y caída en segundos.
const VOICES = {
  piano: { wave: 'triangle', partials: [[1, 1], [2, .28], [3, .1]], attack: .004, decay: 1.1, cut: 3200 },
  comp: { wave: 'triangle', partials: [[1, 1], [2, .2]], attack: .005, decay: .7, cut: 1800 },
  bass: { wave: 'triangle', partials: [[1, 1], [2, .3]], attack: .008, decay: .9, cut: 620 },
  flute: { wave: 'sine', partials: [[1, 1], [2, .14], [3, .05]], attack: .05, hold: true, cut: 3000, vibrato: true },
  vibes: { wave: 'sine', partials: [[1, 1], [4, .16]], attack: .003, decay: 1.9, cut: 5000 },
  musicbox: { wave: 'sine', partials: [[1, 1], [3, .22], [5.4, .07]], attack: .002, decay: 1.4, cut: 7000 },
  accordion: { wave: 'sawtooth', partials: [[1, .45], [1.006, .4]], attack: .035, hold: true, cut: 1900 },
};

function note(ctx, out, voice, t, seconds, midi, gain) {
  const v = VOICES[voice], f = ctx.createBiquadFilter(), g = ctx.createGain();
  const end = v.hold ? t + seconds + .08 : t + Math.max(.12, Math.min(v.decay, seconds * 1.6));
  f.type = 'lowpass';
  f.frequency.value = v.cut;
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + v.attack);
  if (v.hold) g.gain.setTargetAtTime(gain * .75, t + v.attack, .15), g.gain.setTargetAtTime(.0001, Math.max(t + v.attack, end - .1), .03);
  else g.gain.exponentialRampToValueAtTime(.0001, end);
  f.connect(g).connect(out);
  for (const [k, level] of v.partials) {
    const o = ctx.createOscillator(), p = ctx.createGain();
    o.type = v.wave;
    o.frequency.value = hz(midi) * k;
    p.gain.value = level;
    o.connect(p).connect(f);
    if (v.vibrato && seconds > .6) {
      const l = ctx.createOscillator(), d = ctx.createGain();
      l.frequency.value = 5; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(hz(midi) * k * .006, t + .5);
      l.connect(d).connect(o.frequency); l.start(t); l.stop(end + .05);
    }
    o.start(t); o.stop(end + .05);
  }
}

function brush(ctx, out, t, gain) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuffer(ctx);
  f.type = 'highpass'; f.frequency.value = 6000;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * .8, .1);
}

/** Programa un compás completo en t; devuelve su duración en segundos. */
export function scheduleBar(ctx, out, theme, index, t) {
  const beat = 60 / theme.bpm;
  for (const e of barEvents(theme, index)) {
    const at = t + e.at * beat;
    if (e.voice === 'brush') brush(ctx, out, at, e.gain);
    else note(ctx, out, e.voice === 'lead' ? theme.lead : e.voice, at, e.beats * beat, e.midi, e.gain * (.92 + Math.random() * .16));
  }
  return theme.beats * beat;
}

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
    this.bar = 0;
    this.at = this.ctx.currentTime + .15;
    const tick = () => {
      if (this.ctx.state !== 'running') return;
      if (this.at < this.ctx.currentTime) this.at = this.ctx.currentTime + .1; // la pestaña estuvo dormida
      while (this.at < this.ctx.currentTime + 1.6) this.at += scheduleBar(this.ctx, this.bus, this.theme, this.bar++, this.at);
    };
    tick();
    this.timer = setInterval(tick, 400);
  }

  stop() {
    clearInterval(this.timer);
    const { bus } = this;
    if (bus) {
      bus.gain.setTargetAtTime(0, this.ctx.currentTime, .12);
      setTimeout(() => bus.disconnect(), 900);
    }
    this.theme = this.bus = null;
  }
}
