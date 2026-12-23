// Puerta de entrada del audio. El navegador sólo permite sonar después del primer toque.
import { createMixer } from './mixer.js';
import { FX } from './fx.js';
import { Player } from './music.js';
import { THEMES } from './themes.js';

let ctx = null, mix = null, player = null;
let prefs = { sound: true, music: 'off', volume: .5 };

function apply() {
  if (!ctx) return;
  mix.music.gain.setTargetAtTime(prefs.volume ** 1.6, ctx.currentTime, .05);
  player.play(THEMES.find((t) => t.id === prefs.music) ?? null);
}

export function setAudio({ sound, music, volume }) {
  prefs = { sound, music, volume };
  apply();
}

export function play(name, options) {
  if (!prefs.sound || ctx?.state !== 'running') return;
  FX[name](ctx, mix.fx, ctx.currentTime + .005, options);
}

function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      mix = createMixer(ctx);
      player = new Player(ctx, mix.music);
      apply();
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  } catch { /* sin audio disponible: el juego sigue igual */ }
}
if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(ev, unlock, { capture: true });
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
}
