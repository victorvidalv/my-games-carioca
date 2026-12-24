// Puerta de entrada del audio. El navegador sólo permite sonar después del primer toque.
import { createMixer } from './mixer.js';
import { FX } from './fx.js';
import { Player } from './music.js';
import { THEMES } from './themes.js';

let ctx = null, mix = null, player = null;
let prefs = { sound: true, music: 'off', volume: .5, voice: true };

function apply() {
  if (!ctx) return;
  mix.music.gain.setTargetAtTime(prefs.volume ** 1.6, ctx.currentTime, .05);
  player.play(THEMES.find((t) => t.id === prefs.music) ?? null);
}

export function setAudio({ sound, music, volume, voice }) {
  prefs = { sound, music, volume, voice };
  if (!voice) hushVoice();
  apply();
}

export function play(name, options) {
  if (!prefs.sound || ctx?.state !== 'running') return;
  FX[name](ctx, mix.fx, ctx.currentTime + .005, options);
}

// ── Voz ──────────────────────────────────────────────────────────────────

let speech = 0, speaking = null; // turno de palabra: lo último que se pide reemplaza a lo anterior
const LATE_MS = 1500; // si el audio tarda más que esto, ya no viene al caso

export async function playVoice(file) {
  if (!prefs.voice) return false;
  hushVoice();
  const mine = speech, asked = performance.now();
  try {
    const data = await (await fetch(file)).arrayBuffer();
    if (!ctx || mine !== speech) return false;
    const buffer = await ctx.decodeAudioData(data);
    if (mine !== speech || ctx.state !== 'running' || performance.now() - asked > LATE_MS) return false;
    const node = ctx.createBufferSource(), t = ctx.currentTime;
    node.buffer = buffer;
    node.connect(mix.voice);
    mix.duck.gain.setTargetAtTime(.3, t, .08);
    node.onended = () => { if (speaking === node) endVoice(); };
    speaking = node;
    node.start(t + .1);
    return true;
  } catch { return false; /* sin el audio, el letrero ya dice lo mismo */ }
}

function endVoice() {
  speaking = null;
  mix.duck.gain.setTargetAtTime(1, ctx.currentTime, .3);
}

export function hushVoice() {
  speech++;
  if (!speaking) return;
  const node = speaking;
  endVoice();
  node.stop();
}

function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      mix = createMixer(ctx);
      player = new Player(ctx, mix.duck);
      apply();
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  } catch { /* sin audio disponible: el juego sigue igual */ }
}
if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(ev, unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
}
