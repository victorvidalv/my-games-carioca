// Puerta de entrada del audio. El navegador sólo permite sonar después del primer toque.
import { createMixer } from './mixer.js';
import { FX } from './fx.js';
import { Player } from './music.js';
import { getTheme, neighbour } from './songs.js';
import { savedSongs, songData } from './library.js';

let ctx = null, mix = null, player = null;
let prefs = { music: null, paused: true, queue: 'estilo', volume: .5 };
const listeners = new Set();

function apply() {
  if (!ctx) return;
  mix.music.gain.setTargetAtTime(prefs.volume ** 1.6, ctx.currentTime, .05);
  if (prefs.paused) player.pause();
  else player.play(getTheme(prefs.music));
}

/** queue: qué suena al terminar un tema: 'tema' (el mismo), 'estilo' o 'todos'. */
export function setAudio({ music, paused, queue, volume }) {
  prefs = { music, paused, queue, volume };
  apply();
}

/** Avisa cuando la música cambia sola de tema: fn(id). Devuelve cómo dejar de escuchar. */
export function onSong(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Por dónde va el tema elegido, en segundos. */
export const songTime = () => ({ at: player?.theme?.id === prefs.music ? player.position : 0, total: getTheme(prefs.music).seconds });
export function seekSong(seconds) {
  if (!ctx) return;
  if (prefs.paused) player.cue(getTheme(prefs.music), seconds);
  else player.play(getTheme(prefs.music), seconds);
}

function change(id) {
  prefs.music = id;
  apply();
  listeners.forEach((fn) => fn(id));
}
/** Sin internet y con un tema que todavía no se guarda: sigue con el próximo que sí esté. */
async function skipMissing() {
  const saved = await savedSongs(), from = prefs.music;
  for (let id = neighbour(from, 'todos', 1); id !== from; id = neighbour(id, 'todos', 1)) if (saved.includes(id)) return change(id);
}

export function play(name, options) {
  if (ctx?.state !== 'running') return;
  FX[name](ctx, mix.fx, ctx.currentTime + .005, options);
}

// ── Voz ──────────────────────────────────────────────────────────────────

let speech = 0, speaking = null; // turno de palabra: lo último que se pide reemplaza a lo anterior
const LATE_MS = 1500; // si el audio tarda más que esto, ya no viene al caso

export async function playVoice(file) {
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
      player = new Player(ctx, mix.duck, {
        load: songData,
        loop: () => prefs.queue === 'tema',
        onEnd: () => change(neighbour(prefs.music, prefs.queue, 1)),
        onMissing: skipMissing,
      });
      apply();
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  } catch { /* sin audio disponible: el juego sigue igual */ }
}
if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(ev, unlock, { capture: true });
  addEventListener('online', apply); // si la música esperaba conexión, parte sola
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
}
