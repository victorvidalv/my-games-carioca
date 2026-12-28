// Puerta de entrada del audio. El navegador sólo permite sonar después del primer toque.
import { createMixer } from './mixer.js';
import { FX, loadCards } from './fx.js';
import { Player } from './music.js';
import { getTheme } from './songs.js';
import { forward } from './playlist.js';
import { savedSongs, songData } from './library.js';

let ctx = null, mix = null, player = null;
let prefs = { music: null, at: 0, paused: true, queue: 'todos', round: null, open: null, volume: .5 };
const listeners = new Set();
const RETRY_MS = 10000;
const SCENE_GAIN = .5;
const lower = (gain, t, time) => { for (const x of [mix.duck, mix.scene]) x.gain.setTargetAtTime(gain, t, time); };

function apply() {
  if (!ctx) return;
  mix.music.gain.setTargetAtTime(prefs.volume ** 1.6, ctx.currentTime, .05);
  if (prefs.paused) player.pause();
  else player.play(getTheme(prefs.music));
}

/** at: desde qué segundo parte el primer tema. queue, round y open: qué suena al terminar cada uno (playlist.js). */
export function setAudio({ music, at, paused, queue, round, open, volume }) {
  prefs = { music, at, paused, queue, round, open, volume };
  apply();
}

/** Avisa cuando la música cambia sola de tema: fn(lo que cambia en los ajustes). Devuelve cómo dejar de escuchar. */
export function onSong(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Por dónde va el tema elegido, en segundos. */
export const songTime = () => ({ at: !player ? prefs.at : player.theme?.id === prefs.music ? player.position : 0, total: getTheme(prefs.music).seconds });
export function seekSong(seconds) {
  if (!ctx) return;
  if (prefs.paused) player.cue(getTheme(prefs.music), seconds);
  else player.play(getTheme(prefs.music), seconds);
}

function change(patch) {
  Object.assign(prefs, patch);
  apply();
  listeners.forEach((fn) => fn(patch));
}
/** Sin internet y con un tema que todavía no se guarda: sigue con el próximo que sí esté. Si no hay ninguno, repite el que terminó o insiste. */
async function skipMissing(ended = false) {
  const from = prefs.music, saved = await savedSongs();
  if (prefs.music !== from || prefs.paused) return; // mientras tanto se eligió otro
  const patch = forward(prefs, { can: (id) => saved.includes(id) });
  if (patch) change(patch);
  else if (ended && saved.includes(from)) player.play(getTheme(from), 0);
  else setTimeout(apply, RETRY_MS);
}
const offline = () => navigator.onLine === false;
let kept = null; // los temas guardados, mirados al quedar sin internet
let plan = null; // lo que viene se decide una vez: el tema que se prepara tiene que ser el que después suena
/** Lo que cambia al pasar al siguiente. Sin internet, sólo entre los guardados: null si no hay otro. */
function upNext() {
  const { music, queue, round } = prefs, only = offline() ? kept : null;
  if (plan?.music !== music || plan.queue !== queue || plan.round !== round || plan.only !== only) {
    plan = { music, queue, round, only, patch: forward(prefs, only ? { can: (id) => only.includes(id) } : {}) };
  }
  return plan.patch;
}
/** El que sigue se descarga mientras suena el actual, para que no haya que esperarlo. */
async function fetchNext() {
  if (prefs.queue === 'tema') return;
  try {
    if (offline()) kept = await savedSongs();
    else await songData(getTheme(upNext().music));
  } catch { /* se verá cuando le toque */ }
}

export function play(name, options) {
  if (!ctx || document.hidden || (ctx.state !== 'running' && name !== 'menu' && name !== 'choose')) return;
  const t = ctx.currentTime + .005;
  if (name !== 'shuffle' && name !== 'deal') return FX[name](ctx, mix.fx, t, options);
  // Al saltar la apertura se apagan también las cartas ya programadas.
  const bus = ctx.createGain();
  bus.connect(mix.fx);
  FX[name](ctx, bus, t, options);
  return () => bus.gain.setTargetAtTime(0, ctx.currentTime, .008);
}

/** Un sonido de ambiente grabado, como el tren del viaje: bajo, y más bajo si alguien habla. Devuelve cómo apagarlo. */
export function playScene(file) {
  let off = false, stop = () => {};
  (async () => {
    try {
      const data = await (await fetch(file)).arrayBuffer();
      if (!ctx || off || document.hidden) return;
      const buffer = await ctx.decodeAudioData(data);
      if (off || ctx.state !== 'running') return;
      const node = ctx.createBufferSource(), g = ctx.createGain();
      node.buffer = buffer;
      g.gain.value = SCENE_GAIN;
      node.connect(g).connect(mix.scene);
      node.start();
      stop = () => { g.gain.setTargetAtTime(0, ctx.currentTime, .09); node.stop(ctx.currentTime + .6); };
    } catch { /* el viaje se ve igual */ }
  })();
  return () => { if (off) return; off = true; stop(); };
}

// ── Voz ──────────────────────────────────────────────────────────────────

let speech = 0, speaking = null, asked = 0; // turno de palabra: lo último que se pide reemplaza a lo anterior
const LATE_MS = 1500; // si el audio tarda más que esto, ya no viene al caso

/** Devuelve cuánto va a durar, en ms, o 0 si no sonó. far: quien habla está lejos, y se oye como por teléfono. */
export async function playVoice(file, { far = false } = {}) {
  hushVoice();
  const mine = speech;
  asked = performance.now();
  try {
    const data = await (await fetch(file)).arrayBuffer();
    if (!ctx || mine !== speech) return 0;
    const buffer = await ctx.decodeAudioData(data);
    if (mine !== speech || ctx.state !== 'running' || performance.now() - asked > LATE_MS) return 0;
    const node = ctx.createBufferSource(), t = ctx.currentTime;
    node.buffer = buffer;
    node.connect(far ? mix.far : mix.voice);
    lower(.3, t, .08);
    node.onended = () => { if (speaking === node) endVoice(); };
    speaking = node;
    node.start(t + .1);
    return (buffer.duration + .1) * 1000;
  } catch { return 0; /* sin el audio, el letrero ya dice lo mismo */ }
}

function endVoice() {
  speaking = null;
  lower(1, ctx.currentTime, .3);
}

/** Alguien está hablando, o está por hacerlo. */
export const voiceBusy = () => speaking !== null || (asked > 0 && performance.now() - asked < LATE_MS);

export function hushVoice() {
  speech++;
  asked = 0;
  if (!speaking) return;
  const node = speaking;
  endVoice();
  node.stop();
}

/** Retoma el sonido si el sistema lo cortó. Cuando no lo permite todavía, vuelve a intentarse con el próximo toque. */
function wake() {
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
}
/** Al volver a la app. A veces Safari dice que suena, pero con el reloj detenido: hay que pararlo y echarlo a andar. */
function comeBack() {
  wake();
  const from = ctx.currentTime;
  setTimeout(async () => {
    if (document.hidden || ctx.state !== 'running' || ctx.currentTime > from) return;
    try { await ctx.suspend(); await ctx.resume(); } catch { /* con el próximo toque */ }
  }, 700);
}

function unlock() {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      mix = createMixer(ctx);
      loadCards(ctx);
      player = new Player(ctx, mix.duck, {
        load: songData,
        loop: () => prefs.queue === 'tema',
        onStart: fetchNext,
        next: () => getTheme(upNext()?.music),
        onEnd: () => (offline() && !(kept && upNext()) ? skipMissing(true) : change(upNext())),
        onMissing: skipMissing,
      });
      player.cue(getTheme(prefs.music), prefs.at); // sigue donde quedó la última vez
      ctx.addEventListener('statechange', () => { if (ctx.state !== 'running') wake(); }); // Siri, una alarma, los audífonos
      apply();
    }
    wake();
  } catch { /* sin audio disponible: el juego sigue igual */ }
}
if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'pointerup', 'keydown']) document.addEventListener(ev, unlock, { capture: true });
  addEventListener('online', apply); // si la música esperaba conexión, parte sola
  addEventListener('offline', fetchNext);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : comeBack(); });
}
