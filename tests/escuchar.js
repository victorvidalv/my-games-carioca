// Renderiza efectos y temas sin parlantes y mide nivel. En la consola del navegador:
//   await (await import('/tests/escuchar.js')).measure()
import { createMixer } from '../js/audio/mixer.js';
import { FX } from '../js/audio/fx.js';
import { THEMES } from '../js/audio/songs.js';
import { songData } from '../js/audio/library.js';

async function level(seconds, draw) {
  const ctx = new OfflineAudioContext(2, 44100 * seconds, 44100);
  await draw(ctx, createMixer(ctx));
  const d = (await ctx.startRendering()).getChannelData(0);
  let peak = 0, sum = 0, last = 0;
  d.forEach((v, i) => { const a = Math.abs(v); peak = Math.max(peak, a); sum += v * v; if (a > .003) last = i; });
  return `pico ${peak.toFixed(2)} rms ${(20 * Math.log10(Math.sqrt(sum / d.length))).toFixed(1)} dB dura ${(last / 44100).toFixed(2)}s`;
}
export async function measure() {
  const out = {};
  for (const t of THEMES) out[t.id] = await level(Math.ceil(t.seconds), async (ctx, mix) => {
    mix.music.gain.value = .5 ** 1.6; // volumen inicial
    const node = ctx.createBufferSource();
    node.buffer = await ctx.decodeAudioData(await songData(t));
    node.connect(mix.music);
    node.start();
  });
  for (const name of Object.keys(FX)) out['fx ' + name] = await level(3, (ctx, mix) => FX[name](ctx, mix.fx, .02));
  return out;
}
