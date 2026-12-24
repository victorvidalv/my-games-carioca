// Salida de audio: tres canales (efectos, música y voz) con su reverberación.
export function createMixer(ctx) {
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -14;
  out.ratio.value = 5;
  out.connect(ctx.destination);

  // Dos ambientes: una sala corta para las cartas y la voz, y una más larga y cálida para la música.
  const space = (seconds, warmth) => {
    const room = ctx.createConvolver(), length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = impulse.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < length; i++) d[i] = (low += (Math.random() * 2 - 1 - low) * warmth) * (1 - i / length) ** 4;
    }
    room.buffer = impulse;
    room.connect(out);
    return room;
  };
  const near = space(1.1, 1), hall = space(2.4, .3);

  const channel = (wet, room) => {
    const g = ctx.createGain(), send = ctx.createGain();
    send.gain.value = wet;
    g.connect(out);
    g.connect(send).connect(room);
    return g;
  };
  // La música pasa por `duck`, que la baja mientras habla la voz.
  const music = channel(.3, hall), duck = ctx.createGain();
  duck.connect(music);
  return { fx: channel(.1, near), music, duck, voice: channel(.05, near) };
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
