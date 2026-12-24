// Renderiza temas y efectos sin parlantes y mide nivel. En la consola del navegador:
//   await (await import('/tests/escuchar.js')).measure()
import { createMixer } from '../js/audio/mixer.js';
import { FX } from '../js/audio/fx.js';
import { THEMES, barEvents } from '../js/audio/themes.js';
import { scheduleBar } from '../js/audio/music.js';
import { NoteBank } from '../js/audio/instruments.js';

async function level(seconds, draw) {
  const ctx = new OfflineAudioContext(2, 44100 * seconds, 44100);
  draw(ctx, createMixer(ctx));
  const d = (await ctx.startRendering()).getChannelData(0);
  let peak = 0, sum = 0, last = 0;
  d.forEach((v, i) => { const a = Math.abs(v); peak = Math.max(peak, a); sum += v * v; if (a > .003) last = i; });
  return `pico ${peak.toFixed(2)} rms ${Math.sqrt(sum / d.length).toFixed(3)} dura ${(last / 44100).toFixed(2)}s`;
}
export async function measure() {
  const out = {};
  for (const t of THEMES) out[t.id] = await level(16, (ctx, mix) => { mix.music.gain.value = .5 ** 1.6; const bank = new NoteBank(ctx); let at = .05; for (let i = 0; at < 15; i++) at += scheduleBar(ctx, mix.music, t, i, at, bank); });
  for (const name of Object.keys(FX)) out['fx ' + name] = await level(3, (ctx, mix) => FX[name](ctx, mix.fx, .02));
  return out;
}

/** Mezcla de cada tema por separado (melodía, acordes, bajo, percusión), en decibeles, y sus saltos de nivel. */
export async function balance(seconds = 18) {
  const parts = { todo: () => true, melodia: (e) => e.lead, acordes: (e) => e.midi && !e.lead && e.voice !== 'bass', bajo: (e) => e.voice === 'bass', ritmo: (e) => !e.midi };
  const db = (x) => +(20 * Math.log10(x + 1e-9)).toFixed(1);
  return Object.fromEntries(await Promise.all(THEMES.flatMap((t) => [0, 32].map(async (from) => {
    const row = {};
    for (const [name, keep] of Object.entries(parts)) {
      const ctx = new OfflineAudioContext(2, 44100 * seconds, 44100), mix = createMixer(ctx), bank = new NoteBank(ctx);
      mix.music.gain.value = .5 ** 1.6;
      let at = .05;
      for (let i = from; at < seconds; i++) at += scheduleBar(ctx, mix.music, t, i, at, bank, barEvents(t, i).filter(keep));
      const buffer = await ctx.startRendering(), d = buffer.getChannelData(0), r = buffer.getChannelData(1);
      let sum = 0, peak = 0;
      for (let i = 0; i < d.length; i++) { sum += (d[i] ** 2 + r[i] ** 2) / 2; peak = Math.max(peak, Math.abs(d[i]), Math.abs(r[i])); }
      row[name] = db(Math.sqrt(sum / d.length));
      if (name === 'todo') row.pico = +peak.toFixed(2);
    }
    return [`${t.id} ${from ? t.reply : t.lead}/${t.comp}`, row];
  }))));
}
