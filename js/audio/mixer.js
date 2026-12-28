// Salida de audio: tres canales (efectos, música y voz) con su reverberación.
export function createMixer(ctx) {
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 5;
  out.connect(ctx.destination);

  // Una sala corta para las cartas y la voz. La música ya viene grabada en la suya.
  const room = ctx.createConvolver(), length = Math.floor(ctx.sampleRate * 1.1);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4;
  }
  room.buffer = impulse;
  room.connect(out);

  const channel = (wet) => {
    const g = ctx.createGain(), send = ctx.createGain();
    g.connect(out);
    if (wet) { send.gain.value = wet; g.connect(send).connect(room); }
    return g;
  };
  // La música pasa por `duck`, que la baja mientras habla la voz.
  const music = channel(0), duck = ctx.createGain();
  duck.connect(music);
  // Los sonidos de ambiente también bajan mientras habla la voz.
  const fx = channel(.1), scene = ctx.createGain();
  scene.connect(fx);
  // La voz de quien habla de lejos: sin los graves ni los agudos, como en un teléfono, pero clara.
  const voice = channel(.05), far = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), gain = ctx.createGain();
  far.type = 'highpass'; far.frequency.value = 420;
  high.type = 'lowpass'; high.frequency.value = 3400;
  gain.gain.value = 1.35; // lo que se pierde al filtrar
  far.connect(high).connect(gain).connect(voice);
  return { fx, music, duck, scene, voice, far };
}

const noises = new WeakMap();
/** Un segundo de ruido blanco, reutilizado por todos los sonidos de papel. */
export function noiseBuffer(ctx) {
  if (!noises.has(ctx)) {
    const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(ctx, b);
  }
  return noises.get(ctx);
}
